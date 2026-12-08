import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { detailPage } from "../worker/detail-pages.js";
const origin = "https://3day.test";
const shells = Object.fromEntries(
  ["ru", "en", "hy"].map((lang) => [
    lang,
    `<html lang="${lang}"><head><!--detail-head--></head><body><!--detail-intro--></body></html>`,
  ]),
);
const get = (path, env = {}, method = "GET") =>
  detailPage(new Request(origin + path, { method }), env, shells);
test("legacy HTML redirects retain language, filters and studio presets", async () => {
  for (const section of ["market", "jobs", "studio"]) {
    const r = await get(
      "/" + section + ".html?lang=hy&preset=hinge",
      {},
      "HEAD",
    );
    assert.equal(r.status, 308);
    assert.equal(
      r.headers.get("location"),
      origin + "/hy/" + section + "/?preset=hinge",
    );
  }
  assert.equal(
    (await get("/market.html?lang=other")).headers.get("location"),
    origin + "/ru/market/",
  );
});
test("model and portfolio metadata are localized and available without JavaScript", async () => {
  const d = new JSDOM(
    await (await get("/model/faceted-band?lang=hy&utm_source=share")).text(),
  ).window.document;
  assert.equal(d.querySelector("h1").textContent, "Բազմանիստ մատանի");
  assert.match(d.title, /Բազմանիստ մատանի/);
  assert.equal(
    d.querySelector("link[rel=canonical]").href,
    origin + "/model/faceted-band?lang=hy",
  );
  assert.equal(
    d.querySelector('meta[property="og:image"]').content,
    origin + "/models/faceted-band.webp",
  );
  assert.equal(
    d.querySelector('link[hreflang="x-default"]').href,
    origin + "/model/faceted-band",
  );
  assert.equal(d.querySelectorAll("link[hreflang]").length, 4);
  const p = new JSDOM(await (await get("/u/davit?lang=en")).text()).window
    .document;
  assert.match(p.title, /Portfolio/);
  assert.equal(p.querySelector('meta[property="og:type"]').content, "profile");
  const head = await get("/model/hinge", {}, "HEAD");
  assert.equal(head.status, 200);
  assert.equal(await head.text(), "");
});
test("missing and temporarily unavailable pages carry appropriate status and noindex", async (t) => {
  for (const path of [
    "/model/unknown",
    "/u/bad",
    "/model/" + crypto.randomUUID(),
  ]) {
    const response = await get(path, { BUCKET: { get: () => null } });
    assert.equal(response.status, 404);
    assert.equal(response.headers.get("X-Robots-Tag"), "noindex");
  }
  t.mock.method(console, "error", () => {});
  const failed = await get("/model/" + crypto.randomUUID(), {
    DB: {
      prepare() {
        throw Error("unavailable");
      },
    },
  });
  assert.equal(failed.status, 503);
  assert.equal(failed.headers.get("Retry-After"), "5");
});
