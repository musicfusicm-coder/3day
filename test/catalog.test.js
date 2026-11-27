import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { market, updateQuota } from "../market-worker.js";
const origin = "https://davit-3d-atelier.tiledstone16.chatgpt.site";
function memoryBucket() {
  const entries = new Map();
  let version = 0;
  return {
    async get(k) {
      const row = entries.get(k);
      return row && { etag: row.etag, json: async () => JSON.parse(row.value) };
    },
    async put(k, v, { onlyIf } = {}) {
      const old = entries.get(k);
      if (
        (onlyIf instanceof Headers && old) ||
        (onlyIf?.etagMatches && old?.etag !== onlyIf.etagMatches)
      )
        return null;
      const row = { value: v, etag: String(++version) };
      entries.set(k, row);
      return row;
    },
    async delete(keys) {
      for (const k of [].concat(keys)) entries.delete(k);
    },
    async list({ prefix }) {
      return {
        objects: [...entries.keys()]
          .filter((k) => k.startsWith(prefix))
          .map((key) => ({ key })),
      };
    },
  };
}
test("simultaneous reservations respect quota; deleting frees space", async () => {
  const b = memoryBucket();
  const added = await Promise.all(
    ["a", "b", "c"].map((id) => updateQuota(b, "user", id, true, 2)),
  );
  assert.equal(added.filter(Boolean).length, 2);
  await updateQuota(b, "user", "a", false, 2);
  assert.ok(await updateQuota(b, "user", "d", true, 2));
});
test("private contacts and ownership on legacy listings", async () => {
  const BUCKET = memoryBucket(),
    id = crypto.randomUUID(),
    profile = Buffer.from(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode("owner")),
    ).toString("hex");
  await BUCKET.put(
    "catalog/" + id,
    JSON.stringify({
      id,
      mode: "paid",
      email: "a@example.com",
      profile,
      title: "Model",
    }),
  );
  const call = (suffix, method = "GET", user = "", body, host = origin) =>
    market(
      new Request(host + "/api/models" + suffix, {
        method,
        headers: { origin: host, "oai-authenticated-user-id": user },
        body: body && JSON.stringify(body),
      }),
      { BUCKET },
    );
  assert.equal((await (await call("")).json()).models[0].email, undefined);
  assert.equal((await (await call("/" + id)).json()).email, undefined);
  assert.equal((await call("/" + id + "/contact", "POST")).status, 401);
  assert.equal((await call("/" + id, "DELETE", "other")).status, 403);
  assert.equal(
    (await call("/" + id, "DELETE", "owner", null, "https://elsewhere.invalid"))
      .status,
    401,
  );
  assert.equal(
    (await call("/" + id, "PATCH", "other", { title: "bad" })).status,
    403,
  );
  assert.equal(
    (await call("/" + id, "PATCH", "owner", { title: "updated" })).status,
    200,
  );
  assert.equal(
    (await call("/" + id + "/report", "POST", "reader")).status,
    200,
  );
  assert.equal((await call("/" + id, "DELETE", "owner")).status, 200);
  assert.equal((await call("/" + id)).status, 404);
});
test("catalog hero and search each have one rendering owner", async () => {
  const html = await readFile("public/market.html", "utf8");
  const js = await readFile("public/market-ui.js", "utf8");
  assert.doesNotMatch(
    html,
    /<section[^>]+class="hero"|id="openForm"|type="search"/,
  );
  assert.equal((js.match(/shell\.prepend\(hero\)/g) || []).length, 1);
});
