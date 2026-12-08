import { activeLocale, pick, locales } from "../public/i18n.js";
import { demoModels, localizeDemo, modelCover } from "../public/demo-models.js";
import { migrateMetadata } from "../indexed-store.js";

const profileId = /^[a-f0-9]{64}$/;
const modelId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const entities = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
const escape = (value) =>
  String(value).replace(/[&<>"']/g, (char) => entities[char]);
const portfolio = ["Портфолио", "Portfolio", "Պորտֆոլիո"];
const models = ["3D-модели", "3D models", "3D մոդելներ"];
const languageURL = (origin, path, lang) =>
  origin + path + (lang === "ru" ? "" : "?lang=" + lang);

async function details(kind, id, env, lang) {
  if (kind === "model" && demoModels.has(id))
    return { model: localizeDemo(demoModels.get(id), lang) };
  if (kind === "u" && id === "davit")
    return { model: localizeDemo(demoModels.values().next().value, lang) };
  if (!(kind === "u" ? profileId : modelId).test(id)) return null;
  if (!env.DB) {
    const bucket = env.BUCKET || env.FILES;
    if (!bucket) throw Error("storage");
    // Legacy R2 has no creator index. Its profile shell is resolved by the client.
    if (kind === "u") return { unindexed: true };
    const record = await bucket.get("catalog/" + id);
    return record ? { model: await record.json() } : null;
  }
  if (!(await migrateMetadata(env.DB, env.BUCKET))) throw Error("indexing");
  const byKey = env.DB.prepare(
    "SELECT value FROM records WHERE hidden=0 AND key=?",
  );
  const query =
    kind === "model"
      ? byKey.bind("catalog/" + id)
      : env.DB.prepare(
          "SELECT value FROM records WHERE hidden=0 AND kind='catalog' AND actor=? ORDER BY created DESC,key DESC LIMIT 1",
        ).bind(id);
  const row = await query.first();
  if (!row) return null;
  const profile = kind === "u" && (await byKey.bind("bios/" + id).first());
  return {
    model: JSON.parse(row.value),
    bio: profile && JSON.parse(profile.value).bio,
  };
}

function errorPage(code, lang, method) {
  const message = pick(
    code === 404
      ? ["Страница не найдена", "Page not found", "Էջը չի գտնվել"]
      : [
          "Страница временно недоступна",
          "Page temporarily unavailable",
          "Էջը ժամանակավորապես անհասանելի է",
        ],
    lang,
  );
  const body = `<!doctype html><html lang="${lang}"><meta charset="utf-8"><title>${message} · 3Day</title><meta name="robots" content="noindex"><h1>${message}</h1><a href="/${lang}/market/">${pick(models, lang)}</a></html>`;
  return new Response(method === "HEAD" ? null : body, {
    status: code,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
      ...(code === 503 ? { "Retry-After": "5" } : {}),
    },
  });
}

export async function detailPage(request, env, shells) {
  if (!["GET", "HEAD"].includes(request.method)) return null;
  const url = new URL(request.url),
    lang = activeLocale(url);
  const legacy = url.pathname.match(/^\/(market|studio|jobs)\.html\/?$/);
  if (legacy) {
    url.pathname = "/" + lang + "/" + legacy[1] + "/";
    url.searchParams.delete("lang");
    return Response.redirect(url, 308);
  }
  if (!/^\/(model|u)(?:\/|$)/.test(url.pathname)) return null;
  const match = url.pathname.match(/^\/(model|u)\/([a-z0-9-]+)\/?$/);
  if (!match) return errorPage(404, lang, request.method);
  const [, kind, id] = match;
  let result;
  try {
    result = await details(kind, id, env, lang);
  } catch (error) {
    console.error("3Day detail lookup failed", error?.name);
    return errorPage(503, lang, request.method);
  }
  if (!result) return errorPage(404, lang, request.method);
  const { model, bio, unindexed } = result,
    origin = new URL(env.SITE_ORIGIN || url.origin).origin;
  const pagePath = "/" + kind + "/" + id,
    canonical = languageURL(origin, pagePath, lang);
  const name =
    kind === "model"
      ? model.title
      : [model?.author, pick(portfolio, lang)].filter(Boolean).join(" · ");
  const description =
    (kind === "model" ? model.description : bio) ||
    [model?.title, model?.author, pick(models, lang)]
      .filter(Boolean)
      .join(" · ");
  const title =
    kind === "u" && model?.author === "3Day"
      ? pick(portfolio, lang) + " · 3Day"
      : name + " · 3Day";
  const metadata = {
    "og:site_name": "3Day",
    "og:type": kind === "u" ? "profile" : "website",
    "og:url": canonical,
    "og:title": title,
    "og:description": description,
    ...(model ? { "og:image": origin + modelCover(model) } : {}),
  };
  const head = [
    `<title>${escape(title)}</title><meta name="description" content="${escape(description)}">`,
    `<link rel="canonical" href="${escape(canonical)}">`,
    ...[...locales, "x-default"].map(
      (l) =>
        `<link rel="alternate" hreflang="${l}" href="${escape(languageURL(origin, pagePath, l === "x-default" ? "ru" : l))}">`,
    ),
    ...Object.entries(metadata).map(
      ([k, v]) => `<meta property="${k}" content="${escape(v)}">`,
    ),
    unindexed ? '<meta name="robots" content="noindex">' : "",
  ].join("\n");
  let related = "";
  if (model) {
    const [path, label] =
      kind === "model"
        ? ["/u/" + encodeURIComponent(model.profile), model.author]
        : ["/model/" + encodeURIComponent(model.id), model.title];
    related = `<a href="${escape(languageURL(origin, path, lang))}">${escape(label)}</a>`;
  }
  const intro = `<article id="detailIntro" class="socialPage wrap"><h1>${escape(name)}</h1><p>${escape(description)}</p>${related}</article>`;
  const body =
    request.method === "HEAD"
      ? null
      : shells[lang]
          .replace("<!--detail-head-->", () => head)
          .replace("<!--detail-intro-->", () => intro);
  return new Response(body, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      ...(unindexed ? { "X-Robots-Tag": "noindex" } : {}),
    },
  });
}
