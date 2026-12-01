const binary = (key) => /^(files|covers)\//.test(key);
const columns = "key,value,etag,kind,model,actor,created,category,mode,search";
const placeholders = "?,?,?,?,?,?,?,?,?,?";
const indexedKinds = new Set(["catalog", "comments", "orders", "reviews"]);
const objectKinds = new Set([
  ...indexedKinds,
  "bios",
  "reports",
  "model-reports",
  "deleting",
]);
const arrayKinds = new Set(["quota", "contact-limit"]);
function values(key, value, parsed) {
  const [space, a, b, c] = key.split("/");
  const kind = space === "community" ? b : space;
  const obj = parsed ?? (indexedKinds.has(kind) ? JSON.parse(value) : {});
  const model = ["catalog", "community", "reports", "model-reports"].includes(
    space,
  )
    ? a
    : ["saves", "inbox"].includes(space)
      ? b
      : null;
  const actor =
    space === "catalog"
      ? obj.profile
      : space === "community"
        ? obj.user
        : space === "reports"
          ? c
          : space === "model-reports"
            ? b
            : a;
  return [
    key,
    value,
    crypto.randomUUID(),
    kind,
    model,
    actor || null,
    obj.date || obj.time || "",
    obj.category || null,
    obj.mode || null,
    space === "catalog"
      ? [obj.title, obj.author, obj.description, obj.format]
          .join(" ")
          .toLowerCase()
      : null,
  ];
}
export class StoreLimit extends Error {}
const migratedDatabases = new WeakSet();
export async function migrateMetadata(db, bucket) {
  if (migratedDatabases.has(db)) return true;
  const previous =
    (await db.prepare("SELECT cursor FROM migration WHERE name='r2'").first())
      ?.cursor || "";
  if (previous === "done") {
    migratedDatabases.add(db);
    return true;
  }
  const page = await bucket.list({
    limit: 24,
    ...(previous ? { cursor: previous } : {}),
  });
  const ops = await Promise.all(
    page.objects
      .filter((o) => !binary(o.key))
      .map(async (o) => {
        const file = await bucket.get(o.key);
        if (!file) return null;
        const value = await file.text();
        const [space, , collection] = o.key.split("/");
        const kind = space === "community" ? collection : space;
        let parsed;
        // Some legacy values (e.g. inbox timestamps) are intentionally plain text.
        if (objectKinds.has(kind) || arrayKinds.has(kind)) {
          try {
            parsed = JSON.parse(value);
          } catch (error) {
            if (!(error instanceof SyntaxError)) throw error;
          }
          const valid = arrayKinds.has(kind)
            ? Array.isArray(parsed)
            : parsed &&
              typeof parsed === "object" &&
              !Array.isArray(parsed) &&
              ["profile", "user", "date", "time", "category", "mode"].every(
                (field) =>
                  parsed[field] == null || typeof parsed[field] === "string",
              );
          if (!valid) {
            console.warn("3Day skipped invalid R2 metadata", o.key);
            return null;
          }
        }
        return db
          .prepare(
            "INSERT OR IGNORE INTO records (" +
              columns +
              ") SELECT " +
              placeholders +
              " WHERE NOT EXISTS (SELECT 1 FROM migration WHERE name='r2' AND cursor='done')",
          )
          .bind(...values(o.key, value, parsed));
      }),
  );
  const next = page.truncated ? page.cursor : "done";
  ops.push(
    db
      .prepare(
        "INSERT INTO migration(name,cursor) VALUES ('r2',?) ON CONFLICT(name) DO UPDATE SET cursor=excluded.cursor WHERE migration.cursor=?",
      )
      .bind(next, previous),
  );
  const result = await db.batch(ops.filter(Boolean));
  const done = !page.truncated && result.at(-1).meta.changes === 1;
  if (done) migratedDatabases.add(db);
  return done;
}
export function indexedStore(
  db,
  bucket,
  demos,
  publicModel,
  officialProfile = "",
) {
  const get = async (key) => {
    if (binary(key)) return bucket.get(key);
    const row = await db
      .prepare("SELECT value,etag FROM records WHERE key=? AND hidden=0")
      .bind(key)
      .first();
    return row ? { etag: row.etag, json: () => JSON.parse(row.value) } : null;
  };
  return {
    get,
    head: get,
    async reserveUpload(actor, id, limit) {
      // Any expired upload has lost the right to commit. Interrupted cleanup is retryable.
      const expired = await db
        .prepare(
          "SELECT id FROM upload_leases WHERE expires<=unixepoch() ORDER BY expires LIMIT 8",
        )
        .all();
      for (const pending of expired.results) {
        await bucket.delete(["files/" + pending.id, "covers/" + pending.id]);
        await db
          .prepare(
            "DELETE FROM upload_leases WHERE id=? AND expires<=unixepoch()",
          )
          .bind(pending.id)
          .run();
      }
      const result = await db
        .prepare(
          "INSERT INTO upload_leases(id,actor,expires) SELECT ?,?,unixepoch()+3600 WHERE (SELECT count(*) FROM records WHERE kind IN ('catalog','hidden-catalog') AND actor=?)+(SELECT count(*) FROM upload_leases WHERE actor=? AND expires>unixepoch())<?",
        )
        .bind(id, actor, actor, actor, limit)
        .run();
      return result.meta.changes === 1;
    },
    async finishUpload(info) {
      const key = "catalog/" + info.id;
      const insert = db
        .prepare(
          "INSERT INTO records (" +
            columns +
            ") SELECT " +
            placeholders +
            " FROM upload_leases WHERE id=? AND actor=? AND expires>unixepoch() AND actor NOT IN (SELECT actor FROM blocked_authors)",
        )
        .bind(...values(key, JSON.stringify(info)), info.id, info.profile);
      const remove = db
        .prepare(
          "DELETE FROM upload_leases WHERE id=? AND EXISTS(SELECT 1 FROM records WHERE key=?)",
        )
        .bind(info.id, key);
      const [write] = await db.batch([insert, remove]);
      return write.meta.changes === 1;
    },
    async cancelUpload(id) {
      await db.prepare("DELETE FROM upload_leases WHERE id=?").bind(id).run();
    },
    async put(key, value, options = {}) {
      if (binary(key)) return bucket.put(key, value, options);
      const data = values(key, value),
        [kind, model, actor] = data.slice(3);
      const cond = options.onlyIf;
      if (cond?.etagMatches) {
        const result = await db
          .prepare(
            "UPDATE records SET " +
              columns
                .split(",")
                .slice(1)
                .map((c) => c + "=?")
                .join(",") +
              " WHERE key=? AND etag=?",
          )
          .bind(...data.slice(1), key, cond.etagMatches)
          .run();
        return result.meta.changes ? { etag: data[2] } : null;
      }
      const filters = ["1"],
        args = [];
      if (model && kind !== "catalog" && !demos.has(model)) {
        filters.push("EXISTS (SELECT 1 FROM records WHERE key=?)");
        args.push("catalog/" + model);
      }
      const limit = {
        comments: 200,
        saves: 200,
        reports: 50,
        "model-reports": 50,
      }[kind];
      if (limit) {
        filters.push(
          "(EXISTS (SELECT 1 FROM records WHERE key=?) OR (SELECT COUNT(*) FROM records WHERE actor=? AND kind=?)<?)",
        );
        args.push(key, actor, kind, limit);
      }
      const update = cond
        ? "DO NOTHING"
        : "DO UPDATE SET " +
          columns
            .split(",")
            .slice(1)
            .map((c) => c + "=excluded." + c)
            .join(",");
      const result = await db
        .prepare(
          "INSERT INTO records (" +
            columns +
            ") SELECT " +
            placeholders +
            " WHERE " +
            filters.join(" AND ") +
            " ON CONFLICT(key) " +
            update,
        )
        .bind(...data, ...args)
        .run();
      if (!result.meta.changes && !cond) throw new StoreLimit();
      return result.meta.changes ? { etag: data[2] } : null;
    },
    async delete(keys) {
      for (const key of [].concat(keys)) {
        await bucket.delete(key);
        if (!binary(key))
          await db.prepare("DELETE FROM records WHERE key=?").bind(key).run();
      }
    },
    async purgeModel(id) {
      let last = "";
      for (;;) {
        const { results } = await db
          .prepare(
            "SELECT key FROM records WHERE model=? AND key>? ORDER BY key LIMIT 100",
          )
          .bind(id, last)
          .all();
        if (!results.length) break;
        await bucket.delete(results.map((r) => r.key));
        last = results.at(-1).key;
      }
      await db.prepare("DELETE FROM records WHERE model=?").bind(id).run();
    },
    async discussion(model, kind, cursor) {
      const [time, key] = (cursor || "").split("|");
      const extra = key ? " AND (created,key)<(?,?)" : "";
      const { results } = await db
        .prepare(
          "SELECT value,created,key FROM records WHERE model=? AND kind=?" +
            extra +
            " ORDER BY created DESC,key DESC LIMIT 31",
        )
        .bind(model, kind, ...(key ? [time, key] : []))
        .all();
      const end = results[29];
      return {
        items: results.slice(0, 30).map((row) => JSON.parse(row.value)),
        next: results.length === 31 ? end.created + "|" + end.key : null,
      };
    },
    async rating(model) {
      return db
        .prepare(
          "SELECT count(*) AS count,avg(json_extract(value,'$.stars')) AS average FROM records WHERE model=? AND kind='reviews'",
        )
        .bind(model)
        .first();
    },
    async rows(model, kind) {
      const { results } = await db
        .prepare(
          "SELECT value FROM records WHERE model=? AND kind=? ORDER BY created,key",
        )
        .bind(model, kind)
        .all();
      return results.map((r) => JSON.parse(r.value));
    },
    async list({ prefix, cursor = "", limit = 200 }) {
      const { results } = await db
        .prepare(
          "SELECT key FROM records WHERE key>=? AND key<? AND key>? ORDER BY key LIMIT ?",
        )
        .bind(prefix, prefix + "\uffff", cursor, limit + 1)
        .all();
      return {
        objects: results.slice(0, limit),
        truncated: results.length > limit,
        cursor: results[limit - 1]?.key,
      };
    },
    async catalog(q) {
      const filters = ["kind='catalog' AND hidden=0"],
        args = [];
      const group = q.get("group");
      if (group === "official" || group === "community") {
        filters.push(
          group === "official" ? "actor IN (?,?)" : "actor NOT IN (?,?)",
        );
        args.push("davit", officialProfile);
      }
      for (const [query, col] of [
        ["author", "actor"],
        ["category", "category"],
        ["mode", "mode"],
      ])
        if (q.get(query)) {
          filters.push(col + "=?");
          args.push(q.get(query));
        }
      if (q.get("q")) {
        filters.push("instr(search,?)>0");
        args.push(q.get("q").trim().toLowerCase());
      }
      if (q.has("ids")) {
        const ids = q.get("ids").split(",").slice(0, 32);
        filters.push("model IN (" + ids.map(() => "?").join(",") + ")");
        args.push(...ids);
      }
      if (q.get("cursor")) {
        const [d, k] = q.get("cursor").split("|");
        if (!k) return { models: [], next: null };
        filters.push("(created,key)<(?,?)");
        args.push(d, k);
      }
      const { results } = await db
        .prepare(
          "SELECT value,created,key FROM records WHERE " +
            filters.join(" AND ") +
            " ORDER BY created DESC,key DESC LIMIT 33",
        )
        .bind(...args)
        .all();
      return {
        models: results
          .slice(0, 32)
          .map((r) => publicModel(JSON.parse(r.value))),
        next:
          results.length === 33
            ? results[31].created + "|" + results[31].key
            : null,
      };
    },
  };
}
