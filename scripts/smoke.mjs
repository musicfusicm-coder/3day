import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  const page = await browser.newPage();
  await page.route("**/*", (route) =>
    new URL(route.request().url()).origin === "http://127.0.0.1:4173"
      ? route.continue()
      : route.abort(),
  );
  for (const lang of ["ru", "en", "hy"]) {
    for (const section of ["market", "jobs", "studio"]) {
      const url = "http://127.0.0.1:4173/" + lang + "/" + section + "/";
      const response = await page.goto(url, { waitUntil: "domcontentloaded" });
      assert.equal(response.status(), 200, url);
      assert.equal(await page.locator("html").getAttribute("lang"), lang, url);
      await page
        .locator("h1")
        .first()
        .waitFor({ state: "visible", timeout: 5000 });
      assert.ok((await page.title()).trim(), url);
      console.log("OK", url);
    }
  }
} finally {
  await browser.close();
}
