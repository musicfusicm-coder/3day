import { ingressRequest, writeGuard } from "./ingress.js";
import { moderation } from "./moderation.js";
import { market } from "../market-worker.js";
import { detailPage } from "./detail-pages.js";
import shells from "../.sites-runtime/pages/detail-shells.json";
export default {
  async fetch(request, env, context) {
    const runtime = {
      ...env,
      SITE_ORIGIN: env.SITE_ORIGIN || process.env.SITE_ORIGIN,
    };
    request = ingressRequest(request, runtime);
    const response =
      (await writeGuard(request, runtime)) ||
      (await moderation(request, runtime)) ||
      (await detailPage(request, runtime, shells)) ||
      (await market(request, runtime)) ||
      (await staticResponse(request, env));
    const path = new URL(request.url).pathname;
    if (
      response.status >= 500 ||
      response.status === 429 ||
      path.startsWith("/api/admin/")
    ) {
      console.log(
        JSON.stringify({
          event: "worker_response",
          requestId: crypto.randomUUID(),
          scope: path.startsWith("/api/admin/") ? "admin" : "other",
          method: request.method,
          status: response.status,
        }),
      );
    }
    const metric =
      response.status >= 500
        ? "5xx"
        : response.status === 201 && path === "/api/models"
          ? "publish"
          : response.ok &&
              /^\/api\/models\/[a-f0-9-]+\/(file|contact)$/.test(path)
            ? path.split("/").pop()
            : null;
    if (metric && env.DB && context?.waitUntil) {
      const day = new Date().toISOString().slice(0, 10);
      context.waitUntil(
        env.DB.prepare(
          "INSERT INTO records(key,kind,value,created,etag) VALUES(?,'metrics','1',?,'1') ON CONFLICT(key) DO UPDATE SET value=CAST(CAST(value AS INTEGER)+1 AS TEXT)",
        )
          .bind("metrics/" + day + "/" + metric, day)
          .run()
          .catch(() => console.warn("3Day metric unavailable")),
      );
    }
    return response;
  },
};

async function staticResponse(request, env) {
  const result = await env.ASSETS.fetch(request);
  if (
    result.status !== 404 ||
    !request.headers.get("Accept")?.includes("text/html")
  )
    return result;
  const lang = new URL(request.url).pathname.split("/")[1];
  const messages = new Map([
    ["en", ["en", "Page not found", "Back to catalog"]],
    ["hy", ["hy", "Էջը չի գտնվել", "Վերադառնալ կատալոգ"]],
  ]);
  const [code, title, back] = messages.get(lang) || [
    "ru",
    "Страница не найдена",
    "В каталог",
  ];
  return new Response(
    request.method === "HEAD"
      ? null
      : `<!doctype html><html lang="${code}"><meta charset="utf-8"><title>404 · 3Day</title><main style="max-width:48rem;margin:12vh auto;font:20px system-ui"><p>3Day · 404</p><h1>${title}</h1><a href="/${code}/market/">${back}</a></main></html>`,
    {
      status: 404,
      headers: {
        "Content-Type": "text/html;charset=utf-8",
        "X-Robots-Tag": "noindex",
      },
    },
  );
}
