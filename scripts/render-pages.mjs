import { demoCatalog, modelCover } from "../public/demo-models.js";
import { createQuickView } from "../public/market-preview.js";
import { words } from "../public/studio-assets/messages.js";
import fs from "node:fs/promises";
import { JSDOM } from "jsdom";
import { locales, pick, localeURL } from "../public/i18n.js";
import { siteOrigin, alternates } from "../config/site.mjs";
import { communityUI } from "../public/community-ui.js";
const read = (path) => fs.readFile(path, "utf8");
function replaceRequired(source, pattern, replacement, context) {
  if (!source.match(pattern))
    throw Error(
      "Cannot prerender " + context + ": expected source pattern was missing",
    );
  return source.replace(pattern, replacement);
}
const detailShells = {};
for (const lang of locales) {
  const dir = ".sites-runtime/pages/" + lang;
  await fs.mkdir(dir, { recursive: true });
  for (const section of ["market", "jobs", "studio"]) {
    const dom = new JSDOM(await read("templates/" + section + ".html"), {
      url: siteOrigin + "/" + lang + "/" + section + "/",
      runScripts: "outside-only",
    });
    const w = dom.window,
      d = w.document;
    Object.assign(w, {
      activeLocale: () => lang,
      locales,
      localeURL,
      pick,
      communityUI,
      demoCatalog,
      modelCover,
      createQuickView,
    });
    if (section === "jobs") {
      w.eval(
        replaceRequired(
          d.querySelector("script").textContent,
          /import[^;]+;/,
          "",
          "jobs imports",
        ),
      );
    } else if (section === "market") {
      const original = new Set(d.querySelectorAll("*"));
      const source = await read("public/market-ui.js");
      w.eval(
        replaceRequired(
          replaceRequired(source, /^import[^;]+;/gm, "", "market imports"),
          /openLanding\(\);\s*$/,
          "draw();",
          "market entry",
        ),
      );
      for (const el of d.querySelectorAll("body *"))
        if (!original.has(el) && original.has(el.parentElement))
          el.dataset.prerender = "";
    } else {
      for (const el of d.querySelectorAll("[data-i]"))
        el.textContent = pick(words[el.dataset.i], lang);
      d.title = pick(words.studio, lang) + " · 3Day";
    }
    d.documentElement.lang = lang;
    for (const sel of d.querySelectorAll('select[aria-label="Language"]')) {
      sel.setAttribute("aria-label", pick(["Язык", "Language", "Լեզու"], lang));
      for (const opt of sel.options)
        opt.toggleAttribute("selected", opt.value === lang);
    }
    const desc =
      d.querySelector('meta[name="description"]') ||
      d.head.appendChild(d.createElement("meta"));
    desc.name = "description";
    desc.content = (
      d.querySelector("#sub,.hero p,.footnote")?.textContent || d.title
    ).trim();
    const routes = alternates(lang, section + "/");
    const canonical = d.createElement("link");
    canonical.rel = "canonical";
    canonical.href = siteOrigin + routes.canonical;
    d.head.append(canonical);
    for (const [language, path] of Object.entries(routes.languages)) {
      const link = d.createElement("link");
      link.rel = "alternate";
      link.hreflang = language;
      link.href = siteOrigin + path;
      d.head.append(link);
    }
    for (const [property, content] of Object.entries({
      "og:title": d.title,
      "og:description": desc.content,
      "og:image":
        siteOrigin +
        (section === "studio" ? "/img/wireframe.webp" : "/img/hero.webp"),
      "og:url": canonical.href,
    })) {
      const tag = d.createElement("meta");
      tag.setAttribute("property", property);
      tag.content = content;
      d.head.append(tag);
    }
    await fs.writeFile(dir + "/" + section + ".html", dom.serialize());
    if (section === "market") {
      d.querySelectorAll(
        "[data-prerender],title,meta[property^=og],meta[name=description],link[rel=canonical],link[hreflang]",
      ).forEach((el) => el.remove());
      d.querySelector("#catalog").hidden = true;
      d.head.append(d.createComment("detail-head"));
      d.querySelector("main").prepend(d.createComment("detail-intro"));
      detailShells[lang] = dom.serialize();
    }
    dom.window.close();
  }
}

await fs.writeFile(
  ".sites-runtime/pages/detail-shells.json",
  JSON.stringify(detailShells),
);
