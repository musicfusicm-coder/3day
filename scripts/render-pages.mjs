import fs from "node:fs/promises";
import { JSDOM } from "jsdom";
import { locales, pick, localeURL } from "../public/i18n.js";
import { siteOrigin } from "../config/site.mjs";
import { communityUI } from "../public/community-ui.js";
const read = (path) => fs.readFile(path, "utf8");
for (const lang of locales) {
  const dir = ".sites-runtime/pages/" + lang;
  await fs.mkdir(dir, { recursive: true });
  for (const section of ["market", "jobs", "studio"]) {
    const dom = new JSDOM(await read("public/" + section + ".html"), {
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
    });
    if (section === "jobs") {
      w.eval(d.querySelector("script").textContent.replace(/import[^;]+;/, ""));
    } else if (section === "market") {
      const original = new Set(d.querySelectorAll("*"));
      const source = await read("public/market-ui.js");
      w.eval(
        source
          .replace(/^import[^;]+;/gm, "")
          .replace(/openLanding\(\);\s*$/, "draw();"),
      );
      for (const el of d.querySelectorAll("body *"))
        if (!original.has(el) && original.has(el.parentElement))
          el.dataset.prerender = "";
    } else {
      const source = await read("public/studio-assets/studio.js");
      const words = w.eval(
        "(" + source.split("const words = ")[1].split("\n};")[0] + "})",
      );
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
    for (const l of [null, ...locales]) {
      const a = d.createElement("link");
      a.rel = l ? "alternate" : "canonical";
      if (l) a.hreflang = l;
      a.href = siteOrigin + "/" + (l || lang) + "/" + section + "/";
      d.head.append(a);
    }
    await fs.writeFile(dir + "/" + section + ".html", dom.serialize());
    dom.window.close();
  }
}
