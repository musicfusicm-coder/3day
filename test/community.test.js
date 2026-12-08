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
  sql.exec(readFileSync("drizzle/0001_upload_leases.sql", "utf8"));
  sql.exec(readFileSync("drizzle/0002_moderation.sql", "utf8"));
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
        const results = ops.map((op) => op.run());
        sql.exec("COMMIT");
        return results;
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
    put(k, value) {
      legacy.set(k, value);
      return { etag: "binary" };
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
  return { call, sql, DB, BUCKET };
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

test("community ID validation precedes lookup and keeps empty top-level parent valid", async () => {
  const { call } = fixture(),
    id = crypto.randomUUID();
  const post = (body) => call("community/hinge", "buyer", body);
  for (const body of [
    { act: "edit", id: id + "a", text: "t" },
    { act: "remove", id: [] },
    { act: "report", id: "x".repeat(36) },
    { act: "confirm", user: "z".repeat(64) },
    { act: "post", text: "t", name: "u", parent: id + "x" },
    { act: "post", text: "t", name: "u", parent: 42 },
  ])
    assert.equal((await post(body)).status, 400);
  assert.equal(
    (await post({ act: "post", name: "u", text: "t", parent: "" })).status,
    200,
  );
  assert.equal(
    (await post({ act: "post", name: "u", text: "t", parent: id })).status,
    404,
  );
});
test("contacts share a rolling account limit across models", async () => {
  const models = Array.from({ length: 11 }, () => item(crypto.randomUUID()));
  const { call } = fixture(
    new Map(
      models.map((m) => [
        "catalog/" + m.id,
        JSON.stringify({ ...m, email: "seller@example.test" }),
      ]),
    ),
  );
  const contact = (m, user) =>
    call("models/" + m.id + "/contact", user, {}, "POST");
  for (const m of models.slice(0, 10))
    assert.equal((await contact(m, "buyer")).status, 200);
  const full = await contact(models[10], "buyer");
  assert.equal(full.status, 429);
  assert.ok(Number(full.headers.get("retry-after")) > 0);
  assert.equal((await full.json()).email, undefined);
  assert.equal((await contact(models[10], "other")).status, 200);
});
test("expired leases and stranded legacy quota slots recover; committing a listing consumes its slot atomically", async () => {
  const { indexedStore } = await import("../indexed-store.js");
  const id = crypto.randomUUID(),
    next = crypto.randomUUID(),
    profile = hash("owner"),
    legacy = new Map(),
    { DB, BUCKET, sql } = fixture(legacy);
  const store = indexedStore(DB, BUCKET, new Set(), (v) => v);
  await store.put("quota/" + profile, JSON.stringify([crypto.randomUUID()]));
  assert.equal(await store.reserveUpload(profile, id, 1), true);
  assert.equal(await store.reserveUpload(profile, next, 1), false);
  legacy.set("files/" + id, "incomplete");
  sql.prepare("UPDATE upload_leases SET expires=0").run();
  assert.equal(await store.reserveUpload(profile, next, 1), true);
  assert.equal(legacy.has("files/" + id), false);
  assert.equal(await store.finishUpload(item(id)), false);
  assert.equal(await store.finishUpload(item(next)), true);
  assert.equal(
    sql.prepare("SELECT count(*) AS n FROM upload_leases").get().n,
    0,
  );
  assert.equal(
    await store.reserveUpload(profile, crypto.randomUUID(), 1),
    false,
  );
});
test("completed migration is cached per binding; a new binding checks its own state", async () => {
  const { migrateMetadata } = await import("../indexed-store.js");
  let checks = 0;
  const binding = () => ({
    prepare() {
      checks++;
      return { first: () => ({ cursor: "done" }) };
    },
  });
  const db = binding();
  await migrateMetadata(db, {});
  await migrateMetadata(db, {});
  await migrateMetadata(binding(), {});
  assert.equal(checks, 2);
});

test("official account filter uses the configured profile for both detail and search", async () => {
  const official = item(crypto.randomUUID(), "alice"),
    other = {
      ...item(crypto.randomUUID(), "bob"),
      author: "3Day",
      official: true,
    };
  const { DB, BUCKET } = fixture(
    new Map(
      [official, other].map((row) => [
        "catalog/" + row.id,
        JSON.stringify(row),
      ]),
    ),
  );
  const origin = "https://3day.example";
  const read = async (suffix) =>
    (
      await market(new Request(origin + "/api/models" + suffix), {
        DB,
        BUCKET,
        SITE_ORIGIN: origin,
        OFFICIAL_PROFILE_ID: official.profile,
      })
    ).json();
  assert.deepEqual(
    (await read("?group=official")).models.map((m) => m.id),
    [official.id],
  );
  assert.deepEqual(
    (await read("?group=community")).models.map((m) => m.id),
    [other.id],
  );
  assert.equal((await read("/" + official.id)).official, true);
  assert.equal((await read("/" + other.id)).official, false);
});

test("migration skips corrupt JSON, logs its key and keeps valid records", async (t) => {
  const models = [item(crypto.randomUUID()), item(crypto.randomUUID())];
  const legacy = new Map([
    ["catalog/invalid", "{"],
    ["bios/bad", "null"],
    ...models.map((m) => ["catalog/" + m.id, JSON.stringify(m)]),
  ]);
  const warn = t.mock.method(console, "warn", () => {});
  const { call, sql } = fixture(legacy),
    res = await call("models");
  assert.equal(res.status, 200);
  assert.deepEqual(
    new Set((await res.json()).models.map((m) => m.id)),
    new Set(models.map((m) => m.id)),
  );
  assert.deepEqual(
    new Set(warn.mock.calls.map((c) => c.arguments[1])),
    new Set(["catalog/invalid", "bios/bad"]),
  );
  assert.equal(
    sql.prepare("SELECT cursor FROM migration").get().cursor,
    "done",
  );
  assert.equal(legacy.get("catalog/invalid"), "{");
});
test("a temporary R2 read failure leaves the migration cursor retryable", async (t) => {
  const { migrateMetadata } = await import("../indexed-store.js");
  const m = item(crypto.randomUUID()),
    { DB, BUCKET, sql } = fixture(
      new Map([["catalog/" + m.id, JSON.stringify(m)]]),
    );
  const failure = t.mock.method(BUCKET, "get", () => {
    throw Error("unavailable");
  });
  await assert.rejects(migrateMetadata(DB, BUCKET), /unavailable/);
  assert.equal(sql.prepare("SELECT cursor FROM migration").get(), undefined);
  failure.mock.restore();
  assert.equal(await migrateMetadata(DB, BUCKET), true);
});
test("a failed file cleanup unlists first and only the owner can resume it", async (t) => {
  const m = item(crypto.randomUUID()),
    legacy = new Map([
      ["catalog/" + m.id, JSON.stringify(m)],
      ["files/" + m.id, "mesh"],
      ["covers/" + m.id, "img"],
    ]);
  const { call, BUCKET, sql } = fixture(legacy),
    path = "models/" + m.id;
  const remove = BUCKET.delete.bind(BUCKET);
  t.mock.method(console, "error", () => {});
  const failure = t.mock.method(BUCKET, "delete", (keys) => {
    if ([].concat(keys).includes("files/" + m.id)) throw Error("unavailable");
    return remove(keys);
  });
  assert.equal((await call(path, "owner", null, "DELETE")).status, 503);
  assert.equal((await call(path)).status, 404);
  assert.equal((await call(path + "/cover")).status, 404);
  assert.deepEqual((await (await call("models")).json()).models, []);
  assert.equal((await call(path, "other", null, "DELETE")).status, 403);
  assert.ok(legacy.has("files/" + m.id));
  failure.mock.restore();
  assert.equal((await call(path, "owner", null, "DELETE")).status, 200);
  assert.equal(legacy.size, 0);
  assert.equal(sql.prepare("SELECT count(*) AS n FROM records").get().n, 0);
});
test("all client demos support community reads from their catalog id", async () => {
  const { demoCatalog } = await import("../public/demo-models.js");
  const { call } = fixture();
  for (const m of demoCatalog("en"))
    assert.equal((await call("community/" + m.id)).status, 200, m.id);
});

test("server-rendered user model and portfolio share public fields with the API", async () => {
  const { detailPage } = await import("../worker/detail-pages.js");
  const { JSDOM } = await import("jsdom");
  const id = crypto.randomUUID(),
    m = {
      ...item(id),
      title: "Ring <&>",
      author: "A & B",
      email: "private@example.test",
    };
  const { DB, BUCKET } = fixture(
    new Map([
      ["catalog/" + id, JSON.stringify(m)],
      ["bios/" + m.profile, JSON.stringify({ bio: "Designer <CAD>" })],
    ]),
  );
  const get = async (path) =>
    new JSDOM(
      await (
        await detailPage(
          new Request("https://3day.test" + path),
          { DB, BUCKET },
          {
            en: "<html><head><!--detail-head--></head><body><!--detail-intro--></body></html>",
          },
        )
      ).text(),
    ).window.document;
  const model = await get("/model/" + id + "?lang=en"),
    profile = await get("/u/" + m.profile + "?lang=en");
  assert.equal(model.querySelector("h1").textContent, m.title);
  assert.equal(
    model.querySelector('meta[property="og:title"]').content,
    m.title + " · 3Day",
  );
  assert.equal(
    profile.querySelector("meta[name=description]").content,
    "Designer <CAD>",
  );
  assert.equal(profile.querySelector("a").textContent, m.title);
  assert.ok(!model.documentElement.outerHTML.includes(m.email));
});

test("moderation requires the configured identity and hides models from public reads until restored", async () => {
  const { moderation } = await import("../worker/moderation.js");
  const id = crypto.randomUUID(),
    origin = "https://3day.example";
  const { call, DB, BUCKET } = fixture(
    new Map([["catalog/" + id, JSON.stringify(item(id))]]),
  );
  const admin = (user, body, query = "") =>
    moderation(
      new Request(origin + "/api/admin" + query, {
        method: body ? "POST" : "GET",
        headers: { Origin: origin, "oai-authenticated-user-id": user },
        body: body && JSON.stringify(body),
      }),
      { DB, BUCKET, SITE_ORIGIN: origin, ADMIN_PROFILE_ID: hash("moderator") },
    );
  assert.equal((await admin("stranger")).status, 403);
  assert.equal(
    (await call("models/" + id + "/report", "reader", {})).status,
    200,
  );
  const [report] = (await (await admin("moderator")).json()).items;
  assert.equal(report.title, "Model 0");
  assert.equal(
    (await admin("moderator", { key: report.key, action: "hide" })).status,
    200,
  );
  for (const path of ["", "/file", "/cover"])
    assert.equal((await call("models/" + id + path)).status, 404);
  assert.equal(
    (await (await call("models?ids=" + id)).json()).models.length,
    0,
  );
  const [hidden] = (
    await (await admin("moderator", undefined, "?section=hidden")).json()
  ).items;
  assert.equal(
    (await admin("moderator", { key: hidden.key, action: "restore" })).status,
    200,
  );
  assert.equal((await call("models/" + id)).status, 200);
});

test("catalog and discussion paginate a dataset of 1000 models and 10000 comments", async () => {
  const { sql, call } = fixture(),
    id = crypto.randomUUID();
  const insert = sql.prepare(
    "INSERT INTO records(key,value,etag,kind,model,created) VALUES(?,?,'1',?,?,?)",
  );
  sql.exec("BEGIN");
  for (let n = 0; n < 1000; n++) {
    const m = item(n === 0 ? id : crypto.randomUUID(), "owner", n);
    insert.run("catalog/" + m.id, JSON.stringify(m), "catalog", m.id, m.date);
  }
  for (let n = 0; n < 10000; n++) {
    const comment = {
      id: crypto.randomUUID(),
      user: hash("reader"),
      text: "Test",
      time: new Date(1700000000000 + n).toISOString(),
    };
    insert.run(
      "community/" + id + "/comments/" + comment.id,
      JSON.stringify(comment),
      "comments",
      id,
      comment.time,
    );
  }
  sql.exec("COMMIT");
  const page = await (await call("models")).json();
  assert.equal(page.models.length, 32);
  assert.ok(page.next);
  const discussion = await (await call("community/" + id)).json();
  assert.ok(discussion.comments.length && discussion.comments.length < 10000);
});

test("admin resources enforce the allowlist, block authors and retain history after purge", async () => {
  const { moderation } = await import("../worker/moderation.js");
  const id = crypto.randomUUID(),
    origin = "https://3day.example";
  const { call, DB, BUCKET } = fixture(
    new Map([["catalog/" + id, JSON.stringify(item(id))]]),
  );
  const admin = (path, body, user = "second") =>
    moderation(
      new Request(origin + "/api/admin/" + path, {
        method: body ? "POST" : "GET",
        headers: { Origin: origin, "oai-authenticated-user-id": user },
        body: body && JSON.stringify(body),
      }),
      {
        DB,
        BUCKET,
        SITE_ORIGIN: origin,
        ADMIN_PROFILE_IDS: [hash("first"), hash("second")].join(","),
      },
    );
  assert.equal((await admin("authors", null, "stranger")).status, 403);
  assert.equal(
    (await (await admin("authors")).json()).items[0].key,
    hash("owner"),
  );
  assert.equal(
    (await admin("authors", { key: hash("owner"), action: "block" })).status,
    200,
  );
  assert.equal(
    (await call("community/" + id, "owner", { act: "comment", text: "hey" }))
      .status,
    403,
  );
  await admin("authors", { key: hash("owner"), action: "unblock" });
  const key = (await (await admin("models")).json()).items[0].key;
  assert.equal((await admin("models", { key, action: "delete" })).status, 400);
  await admin("models", { key, action: "hide" });
  assert.equal(
    (await admin("hidden", { key: "hidden/" + key, action: "delete" })).status,
    200,
  );
  assert.equal((await call("models/" + id)).status, 404);
  assert.deepEqual(
    new Set((await (await admin("history")).json()).items.map((x) => x.action)),
    new Set(["block", "unblock", "hide", "delete"]),
  );
});
