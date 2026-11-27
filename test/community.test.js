import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { market } from "../market-worker.js";
const hash = (user) => createHash("sha256").update(user).digest("hex");
function fixture(legacy = new Map()) {
  const sql = new DatabaseSync(":memory:");
  sql.exec(readFileSync("drizzle/0000_catalog.sql", "utf8"));
  const DB = {
    prepare(query) {
      const stmt = sql.prepare(query);
      const bind = (...params) => ({
        bind,
        first: () => stmt.get(...params),
        all: () => ({ results: stmt.all(...params) }),
        run: () => ({ meta: stmt.run(...params) }),
      });
      return bind();
    },
    batch(ops) {
      sql.exec("BEGIN");
      try {
        for (const op of ops) op.run();
        sql.exec("COMMIT");
      } catch (e) {
        sql.exec("ROLLBACK");
        throw e;
      }
    },
  };
  const BUCKET = {
    list({ limit, cursor = "" }) {
      const keys = [...legacy.keys()].sort().filter((k) => k > cursor);
      return {
        objects: keys.slice(0, limit).map((key) => ({ key })),
        truncated: keys.length > limit,
        cursor: keys[limit - 1],
      };
    },
    get(k) {
      return legacy.has(k) ? { text: () => legacy.get(k) } : null;
    },
    delete(keys) {
      for (const key of [].concat(keys)) legacy.delete(key);
    },
  };
  const origin = "https://3day.example";
  const call = (path, user, body, method = body ? "POST" : "GET") =>
    market(
      new Request(origin + "/api/" + path, {
        method,
        headers: {
          origin,
          ...(user ? { "oai-authenticated-user-id": user } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      }),
      { DB, BUCKET, SITE_ORIGIN: origin },
    );
  return { call, sql };
}
function item(id, author = "owner", i = 0) {
  return {
    id,
    profile: hash(author),
    title: "Model " + i,
    description: "Mesh",
    author,
    format: "obj",
    mode: "paid",
    category: "product",
    date: new Date(1700000000000 + i * 1000).toISOString(),
  };
}
test("community ownership, purchase confirmation, reviews, saves, bio and cascade on legacy models", async () => {
  const id = crypto.randomUUID(),
    key = "catalog/" + id,
    legacy = new Map([[key, JSON.stringify(item(id))]]),
    { call, sql } = fixture(legacy);
  const path = "community/" + id;
  const post = (user, act, data = {}) => call(path, user, { act, ...data });
  const page = async (user) => (await call(path, user)).json();
  assert.equal(
    (await post(null, "post", { name: "N", text: "t" })).status,
    401,
  );
  assert.equal(
    (await post("buyer", "post", { name: "N", text: "t" })).status,
    200,
  );
  const comment = (await page("buyer")).comments[0];
  assert.equal(comment.mine, true);
  assert.equal((await post("other", "remove", { id: comment.id })).status, 403);
  assert.equal(
    (await post("buyer", "edit", { id: comment.id, text: "updated" })).status,
    200,
  );
  assert.equal((await post("owner", "remove", { id: comment.id })).status, 200);
  assert.equal((await page()).comments.length, 0);
  await post("buyer", "post", { name: "B", text: "one more" });
  const c = (await page()).comments[0];
  await post("other", "report", { id: c.id });
  await call("models/" + id + "/report", "other", {}, "POST");
  await post("buyer", "save", { value: true });
  await post("buyer", "save", { value: true });
  assert.deepEqual((await (await call("community/me", "buyer")).json()).saved, [
    id,
  ]);
  assert.equal(
    (await post("buyer", "review", { name: "B", text: "ok", stars: 5 })).status,
    403,
  );
  assert.equal(
    (await post("buyer", "request", { reference: "order-7", name: "B" }))
      .status,
    200,
  );
  assert.equal(
    (await post("other", "confirm", { user: hash("buyer") })).status,
    403,
  );
  assert.equal(
    (await post("owner", "confirm", { user: hash("buyer") })).status,
    200,
  );
  assert.equal(
    (await post("buyer", "review", { name: "B", text: "ok", stars: 5 })).status,
    200,
  );
  assert.equal((await page()).rating.average, 5);
  const bio = "community/bio?profile=" + hash("buyer");
  assert.equal((await call(bio, "other", { bio: "x" })).status, 403);
  await call(bio, "buyer", { bio: "Artist" });
  assert.equal(
    (await call("models/" + id, "owner", null, "DELETE")).status,
    200,
  );
  assert.equal(
    sql.prepare("SELECT COUNT(*) AS n FROM records WHERE model=?").get(id).n,
    0,
  );
  assert.deepEqual(
    (await (await call("community/me", "buyer")).json()).saved,
    [],
  );
  assert.equal((await (await call(bio)).json()).bio, "Artist");
  assert.equal(legacy.size, 0);
});
test("global search, creator filters, date pagination, and resumable migration", async () => {
  const rows = Array.from({ length: 70 }, (_, i) =>
    item(crypto.randomUUID(), i % 2 ? "alice" : "bob", i),
  );
  const { call } = fixture(
    new Map(rows.map((row) => ["catalog/" + row.id, JSON.stringify(row)])),
  );
  let response;
  do {
    response = await call("models");
  } while (
    response.status === 503 &&
    (await response.clone().json()).error === "indexing"
  );
  const first = await response.json();
  assert.equal(first.models.length, 32);
  assert.equal(first.models[0].title, "Model 69");
  const second = await (
    await call("models?cursor=" + encodeURIComponent(first.next))
  ).json();
  assert.equal(second.models[0].title, "Model 37");
  const matches = await (
    await call("models?author=" + hash("bob") + "&q=model%202")
  ).json();
  assert.ok(matches.models.some((m) => m.title === "Model 2"));
  assert.ok(matches.models.every((m) => m.author === "bob"));
  assert.equal(
    (await (await call("models?ids=" + rows[0].id)).json()).models.length,
    1,
  );
});
test("comment pages and per-user cap", async () => {
  const { call } = fixture(),
    path = "community/hinge";
  for (let i = 0; i < 200; i++)
    assert.equal(
      (
        await call(path, "user", {
          act: "post",
          name: "U",
          text: "Comment " + i,
        })
      ).status,
      200,
    );
  assert.equal(
    (await call(path, "user", { act: "post", name: "U", text: "over quota" }))
      .status,
    429,
  );
  const first = await (await call(path)).json();
  const second = await (
    await call(path + "?comments=" + encodeURIComponent(first.nextComments))
  ).json();
  assert.equal(first.comments.length, 30);
  assert.equal(second.comments.length, 30);
  assert.ok(
    !first.comments.some((c) => second.comments.some((d) => d.id === c.id)),
  );
  const id = first.comments[0].id;
  assert.equal((await call(path, "user", { act: "remove", id })).status, 200);
  assert.equal(
    (await call(path, "user", { act: "post", name: "U", text: "again" }))
      .status,
    200,
  );
});
test("saved models and report ceilings allow repeated actions on existing records", async () => {
  const rows = Array.from({ length: 201 }, (_, i) =>
    item(crypto.randomUUID(), "owner", i),
  );
  const { call } = fixture(
    new Map(rows.map((m) => ["catalog/" + m.id, JSON.stringify(m)])),
  );
  let response;
  do {
    response = await call("models");
  } while (
    response.status === 503 &&
    (await response.clone().json()).error === "indexing"
  );
  for (const [i, m] of rows.entries()) {
    assert.equal(
      (await call("community/" + m.id, "buyer", { act: "save", value: true }))
        .status,
      i < 200 ? 200 : 429,
    );
    if (i < 51)
      assert.equal(
        (await call("models/" + m.id + "/report", "buyer", {})).status,
        i < 50 ? 200 : 429,
      );
  }
  assert.equal(
    (await call("models/" + rows[0].id + "/report", "buyer", {})).status,
    200,
  );
  assert.equal(
    (
      await call("community/" + rows[0].id, "buyer", {
        act: "save",
        value: true,
      })
    ).status,
    200,
  );
});
