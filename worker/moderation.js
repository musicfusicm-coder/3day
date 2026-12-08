import { json, adminProfile, readJsonObject } from "./http.js";
import { migrateMetadata } from "../indexed-store.js";
export async function moderation(request, env) {
  const url = new URL(request.url);
  const page = ["/admin", "/admin/"].includes(url.pathname);
  if (!page && !/^\/api\/admin(?:\/|$)/.test(url.pathname)) return null;
  const actor = await adminProfile(request, env);
  if (!actor) return json({ error: "forbidden" }, 403);
  if (page) {
    return new Response(
      '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Модерация · 3Day</title><main style="max-width:65rem;margin:3rem auto;font:18px system-ui"><a href="/ru/market/">3Day</a><h1>Модерация</h1><label>Раздел <select id="section"><option value="reports">Жалобы</option><option value="models">Модели</option><option value="authors">Авторы</option><option value="hidden">Скрытые публикации</option><option value="metrics">Статистика за 30 дней</option><option value="history">История решений</option></select></label><p role="status" id="status"></p><section id="items"></section><button id="more" hidden>Ещё</button></main><script type="module" src="/moderation.js"></script></html>',
      {
        headers: {
          "Content-Type": "text/html;charset=utf-8",
          "Cache-Control": "no-store",
        },
      },
    );
  }
  if (!env.DB || !(await migrateMetadata(env.DB, env.BUCKET)))
    return json({ error: "indexing" }, 503);
  const db = env.DB;
  const section =
    url.pathname.split("/")[3] || url.searchParams.get("section") || "reports";
  if (
    !["reports", "models", "authors", "history", "hidden", "metrics"].includes(
      section,
    )
  )
    return json({}, 404);
  const after = url.searchParams.get("after") || "";
  const list = (rows) =>
    json({
      items: rows.slice(0, 50),
      next: rows.length > 50 ? rows[49].key : null,
    });
  if (request.method === "GET") {
    if (section === "metrics") {
      const { results } = await db
        .prepare(
          "SELECT key,value FROM records WHERE kind='metrics' AND created>=date('now','-29 days') ORDER BY key DESC",
        )
        .all();
      return json({
        items: results.map((row) => ({
          key: row.key,
          title: row.key.split("/").slice(1).join(" · "),
          comment: row.value,
        })),
        next: null,
      });
    }
    if (section === "history") {
      return list(
        (
          await db
            .prepare(
              "SELECT id AS key,actor AS moderator,action,target AS model,date FROM moderation_log WHERE id<? ORDER BY id DESC LIMIT 51",
            )
            .bind(after || "z")
            .all()
        ).results,
      );
    }
    if (section === "models")
      return list(
        (
          await db
            .prepare(
              "SELECT key,model,kind,json_extract(value,'$.title') AS title FROM records WHERE kind='catalog' AND hidden=0 AND key>? ORDER BY key LIMIT 51",
            )
            .bind(after)
            .all()
        ).results,
      );
    if (section === "authors")
      return list(
        (
          await db
            .prepare(
              "SELECT actor AS key,MAX(name) AS title,EXISTS(SELECT 1 FROM blocked_authors b WHERE b.actor=a.actor) AS blocked FROM (SELECT actor,json_extract(value,'$.author') AS name FROM records WHERE kind IN ('catalog','hidden-catalog') UNION ALL SELECT actor,NULL FROM blocked_authors) a WHERE actor>? GROUP BY actor ORDER BY actor LIMIT 51",
            )
            .bind(after)
            .all()
        ).results,
      );
    const kinds =
      section === "hidden"
        ? ["hidden-catalog", "hidden-comments"]
        : ["reports", "model-reports"];
    const { results } = await db
      .prepare(
        "SELECT r.key,r.kind,r.model,json_extract(m.value,'$.title') AS title,json_extract(c.value,'$.text') AS comment FROM records r LEFT JOIN records m ON m.key='catalog/'||r.model OR m.key='hidden/catalog/'||r.model LEFT JOIN records c ON c.key='community/'||r.model||'/comments/'||json_extract(r.value,'$.comment') OR (r.kind='hidden-comments' AND c.key=r.key) WHERE (r.kind IN (?,?) OR (r.kind='erasing' AND ?='hidden')) AND r.key>? ORDER BY r.key LIMIT 51",
      )
      .bind(...kinds, section, url.searchParams.get("after") || "")
      .all();
    return json({
      items: results.slice(0, 50),
      next: results.length > 50 ? results[49].key : null,
    });
  }
  if (request.method !== "POST") return json({ error: "method" }, 405);
  if (request.headers.get("Origin") !== url.origin)
    return json({ error: "origin" }, 403);
  const { data, response } = await readJsonObject(request);
  if (response) return response;
  const key = data.key,
    action = data.action;
  if (typeof key !== "string") return json({}, 400);
  if (section === "authors") {
    if (!/^[0-9a-f]{64}$/.test(key) || !["block", "unblock"].includes(action))
      return json({}, 400);
    const change =
      action === "block"
        ? db.prepare(
            "INSERT OR IGNORE INTO blocked_authors(actor) SELECT actor FROM records WHERE actor=? AND kind IN ('catalog','hidden-catalog') LIMIT 1",
          )
        : db.prepare("DELETE FROM blocked_authors WHERE actor=?");
    await db.batch([change.bind(key), conditionalLog(action, key)]);
    return json({ ok: true });
  }
  function conditionalLog(action, target) {
    const date = new Date().toISOString();
    return db
      .prepare(
        "INSERT INTO moderation_log(id,actor,action,target,date) SELECT ?,?,?,?,? WHERE changes()>0",
      )
      .bind(date + "/" + crypto.randomUUID(), actor, action, target, date);
  }
  const record = await db
    .prepare("SELECT kind,model,value,hidden FROM records WHERE key=?")
    .bind(key)
    .first();
  if (!record) return json({}, 404);
  const report = ["reports", "model-reports"].includes(record.kind);
  const hidden = record.hidden === 1;
  if (action === "delete" && section === "hidden" && hidden) {
    if (record.kind === "hidden-comments") {
      await db.batch([
        db.prepare("DELETE FROM records WHERE key=? AND hidden=1").bind(key),
        conditionalLog(action, key),
      ]);
      return json({ ok: true });
    }
    if (!["hidden-catalog", "erasing"].includes(record.kind))
      return json({}, 400);
    const lock = await db
      .prepare(
        "UPDATE records SET kind='erasing' WHERE key=? AND hidden=1 AND kind IN ('hidden-catalog','erasing')",
      )
      .bind(key)
      .run();
    if (!lock.meta.changes) return json({}, 409);
    const id = record.model;
    await env.BUCKET.delete(["files/" + id, "covers/" + id, "catalog/" + id]);
    await db.batch([
      db.prepare("DELETE FROM records WHERE model=?").bind(id),
      conditionalLog(action, key),
    ]);
    return json({ ok: true });
  }
  if (action === "dismiss" && section === "reports" && report) {
    await db.batch([
      db.prepare("DELETE FROM records WHERE key=?").bind(key),
      conditionalLog(action, key),
    ]);
    return json({ ok: true });
  }
  const restore = action === "restore";
  if (!(
    (restore &&
      ["hidden-catalog", "hidden-comments"].includes(record.kind) &&
      (section === "hidden" || url.pathname === "/api/admin")) ||
    (action === "hide" &&
      ((report && section === "reports") ||
        (section === "models" && record.kind === "catalog")))
  ))
    return json({}, 400);
  const kind = restore
    ? record.kind.slice(7)
    : record.kind === "reports"
      ? "comments"
      : "catalog";
  const target = restore
    ? key.slice(7)
    : report
      ? kind === "comments"
        ? "community/" +
          record.model +
          "/comments/" +
          JSON.parse(record.value).comment
        : "catalog/" + record.model
      : key;
  const ops = [
    db
      .prepare(
        "UPDATE records SET key=?,kind=?,hidden=?,etag=? WHERE key=? AND kind=?",
      )
      .bind(
        restore ? target : "hidden/" + target,
        restore ? kind : "hidden-" + kind,
        restore ? 0 : 1,
        crypto.randomUUID(),
        restore ? key : target,
        restore ? record.kind : kind,
      ),
    conditionalLog(action, target),
  ];
  if (report) ops.push(db.prepare("DELETE FROM records WHERE key=?").bind(key));
  const [result] = await db.batch(ops);
  return json({ ok: !!result.meta.changes }, result.meta.changes ? 200 : 409);
}
