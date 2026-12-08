import test from "node:test";
import assert from "node:assert/strict";
import { market } from "../market-worker.js";
import { profileId, readJsonObject } from "../worker/http.js";

const origin = "https://3day.example";
const id = "12345678-1234-4234-8234-123456789abc";
async function fixture() {
  const profile = await profileId("owner");
  const records = new Map([["catalog/" + id, { profile, title: "Old" }]]);
  let writes = 0;
  const BUCKET = {
    async get(key) {
      return records.has(key)
        ? { json: async () => records.get(key), etag: "1" }
        : null;
    },
    async put(key, value) {
      writes++;
      records.set(key, JSON.parse(value));
      return { etag: "2" };
    },
  };
  const routes = [
    ["/api/models/" + id, "PATCH"],
    ["/api/community/bio?profile=" + profile, "POST"],
    ["/api/community/fluted-band", "POST"],
  ];
  const call = ([path, method], body) =>
    market(
      new Request(origin + path, {
        method,
        headers: { origin, "oai-authenticated-user-id": "owner" },
        body,
        duplex: "half",
      }),
      { BUCKET, SITE_ORIGIN: origin },
    );
  return { routes, call, writes: () => writes };
}

test("JSON mutation routes reject malformed and non-object bodies without writes", async () => {
  const f = await fixture();
  for (const route of f.routes) {
    for (const body of ["{", "null", "[]", "42", '"text"', ""]) {
      const response = await f.call(route, body);
      assert.equal(response.status, 400, route[0] + " " + body);
      assert.deepEqual(await response.json(), { error: "fields" });
    }
  }
  assert.equal(f.writes(), 0);
});

test("JSON mutation routes cancel oversized streams before reading the tail", async () => {
  const f = await fixture();
  for (const route of f.routes) {
    let pulls = 0;
    let cancelled = false;
    const body = new ReadableStream(
      {
        pull(controller) {
          pulls++;
          controller.enqueue(new Uint8Array(13001));
        },
        cancel() {
          cancelled = true;
        },
      },
      { highWaterMark: 0 },
    );
    const response = await f.call(route, body);
    assert.equal(response.status, 413);
    assert.deepEqual(await response.json(), { error: "size" });
    assert.equal(pulls, 2);
    assert.equal(cancelled, true);
  }
  assert.equal(f.writes(), 0);
});

test("valid model edits and multilingual bios still succeed", async () => {
  const f = await fixture();
  assert.equal(
    (
      await f.call(
        f.routes[0],
        JSON.stringify({ title: "New", description: "Mesh" }),
      )
    ).status,
    200,
  );
  assert.equal(
    (await f.call(f.routes[1], JSON.stringify({ bio: "Հայերեն Русский" })))
      .status,
    200,
  );
  assert.equal(f.writes(), 2);
});

test("bounded parser preserves split UTF-8 and the existing character limit", async () => {
  const bytes = new TextEncoder().encode(JSON.stringify({ text: "Հայերեն" }));
  let index = 0;
  const body = new ReadableStream({
    pull(controller) {
      if (index === bytes.length) controller.close();
      else controller.enqueue(bytes.slice(index, ++index));
    },
  });
  const parsed = await readJsonObject(
    new Request(origin, { method: "POST", body, duplex: "half" }),
  );
  assert.deepEqual(parsed.data, { text: "Հայերեն" });
  for (const [length, status] of [
    [6500, undefined],
    [6501, 413],
  ]) {
    const raw = JSON.stringify({ text: "x".repeat(length - 11) });
    assert.equal(raw.length, length);
    const result = await readJsonObject(
      new Request(origin, { method: "POST", body: raw }),
    );
    assert.equal(result.response?.status, status);
  }
});
