import { json, profileId, trustedUid, readJsonObject } from "./http.js";
import { migrateMetadata } from "../indexed-store.js";
export async function moderation(request, env) {
  const url = new URL(request.url);
  if (!["/admin", "/admin/", "/api/admin"].includes(url.pathname)) return null;
  const uid = trustedUid(request, env);
  if (!uid || (await profileId(uid)) !== env.ADMIN_PROFILE_ID)
    return json({ error: "forbidden" }, 403);
  if (url.pathname !== "/api/admin") {
    return new Response(
      '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Модерация · 3Day</title><main style="max-width:65rem;margin:3rem auto;font:18px system-ui"><a href="/ru/market/">3Day</a><h1>Модерация</h1><label>Раздел <select id="section"><option value="reports">Жалобы</option><option value="hidden">Скрытые публикации</option><option value="metrics">Статистика за 30 дней</option><option value="history">История решений</option></select></label><p role="status" id="status"></p><section id="items"></section><button id="more" hidden>Ещё</button></main><script type="module" src="/moderation.js"></script></html>',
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
  if (request.method === "GET") {
    if (url.searchParams.get("section") === "metrics") {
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
    if (url.searchParams.get("section") === "history") {
      const page = await db
        .prepare(
          "SELECT key,model,value FROM records WHERE kind='moderation-log' AND key<? ORDER BY key DESC LIMIT 51",
        )
        .bind(url.searchParams.get("after") || "z")
        .all();
      return json({
        items: page.results
          .slice(0, 50)
          .map((r) => ({ ...JSON.parse(r.value), key: r.key, model: r.model })),
        next: page.results.length > 50 ? page.results[49].key : null,
      });
    }
    const kinds =
      url.searchParams.get("section") === "hidden"
        ? ["hidden-catalog", "hidden-comments"]
        : ["reports", "model-reports"];
    const { results } = await db
      .prepare(
        "SELECT r.key,r.kind,r.model,json_extract(m.value,'$.title') AS title,json_extract(c.value,'$.text') AS comment FROM records r LEFT JOIN records m ON m.key='catalog/'||r.model OR m.key='hidden/catalog/'||r.model LEFT JOIN records c ON c.key='community/'||r.model||'/comments/'||json_extract(r.value,'$.comment') OR (r.kind='hidden-comments' AND c.key=r.key) WHERE r.kind IN (?,?) AND r.key>? ORDER BY r.key LIMIT 51",
      )
      .bind(...kinds, url.searchParams.get("after") || "")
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
  if (
    typeof data.key !== "string" ||
    !["hide", "restore", "dismiss"].includes(data.action)
  )
    return json({ error: "fields" }, 400);
  const record = await db
    .prepare("SELECT kind,model,value FROM records WHERE key=?")
    .bind(data.key)
    .first();
  if (!record) return json({ error: "missing" }, 404);
  const report = ["reports", "model-reports"].includes(record.kind),
    restore = data.action === "restore";
  if (
    restore
      ? !["hidden-catalog", "hidden-comments"].includes(record.kind)
      : !report
  )
    return json({ error: "fields" }, 400);
  const operations = [];
  if (data.action !== "dismiss") {
    const kind = restore
      ? record.kind.slice(7)
      : record.kind === "reports"
        ? "comments"
        : "catalog";
    const target = restore
      ? data.key.slice(7)
      : kind === "comments"
        ? "community/" +
          record.model +
          "/comments/" +
          JSON.parse(record.value).comment
        : "catalog/" + record.model;
    operations.push(
      db
        .prepare(
          "UPDATE records SET key=?,kind=?,etag=? WHERE key=? AND kind=?",
        )
        .bind(
          restore ? target : "hidden/" + target,
          restore ? kind : "hidden-" + kind,
          crypto.randomUUID(),
          restore ? data.key : target,
          restore ? record.kind : kind,
        ),
    );
  }
  if (report)
    operations.push(
      db
        .prepare(
          "DELETE FROM records WHERE key=? AND kind IN ('reports','model-reports')",
        )
        .bind(data.key),
    );
  const date = new Date().toISOString();
  operations.push(
    db
      .prepare(
        "INSERT INTO records(key,kind,value,model,created,etag) VALUES(?, 'moderation-log',?,?,?,?)",
      )
      .bind(
        "moderation-log/" + date + "/" + crypto.randomUUID(),
        JSON.stringify({
          date,
          action: data.action,
          moderator: env.ADMIN_PROFILE_ID,
        }),
        record.model,
        date,
        crypto.randomUUID(),
      ),
  );
  await db.batch(operations);
  return json({ ok: true });
}
