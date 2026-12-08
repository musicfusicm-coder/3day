import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";
import { createQuickView } from "../public/market-preview.js";
const html = await readFile("templates/market.html", "utf8");
function setup() {
  const dom = new JSDOM(html, { url: "https://site.test/en/market/" }),
    w = dom.window,
    d = w.document;
  const dialog = d.getElementById("detail");
  dialog.showModal = () => {
    dialog.open = true;
  };
  dialog.close = () => {
    dialog.open = false;
    dialog.dispatchEvent(new w.Event("close"));
  };
  const card = d.createElement("a");
  card.href = "/model/a";
  card.dataset.model = "a";
  d.getElementById("grid").append(card);
  const component = createQuickView({
    document: d,
    T: (k) => k,
    cover: (m) => "/cover/" + m.id,
    file: (m) => "/file/" + m.id,
    price: (m) => (m.mode === "paid" ? "300 ֏" : "Free"),
    social: { modelURL: (id) => "/model/" + id, authorURL: (id) => "/u/" + id },
    showActions: (m, container) => container.append(d.createTextNode(m.mode)),
  });
  return { dom, w, d, dialog, card, component };
}
test("desktop preview preserves catalog state and restores focus after grid refresh", () => {
  const { dom, w, d, dialog, card, component } = setup();
  const model = {
    id: "a",
    title: "Faceted band",
    category: "jewelry",
    profile: "maker",
    author: "Designer",
    format: "obj",
    mode: "free",
    size: 2048,
  };
  Object.defineProperty(w, "scrollY", { value: 720, writable: true });
  w.scrollTo = ({ top }) => (w.scrollY = top);
  const search = d.createElement("input");
  search.value = "band";
  d.getElementById("catalog").prepend(search);
  assert.ok(component.open(model, card));
  assert.ok(dialog.open);
  assert.equal(d.getElementById("profile").getAttribute("href"), "/u/maker");
  assert.equal(d.getElementById("fullDetail").getAttribute("href"), "/model/a");
  assert.equal(d.getElementById("previewFormat").textContent, "OBJ");
  assert.equal(d.getElementById("viewerBar").hidden, false);
  const replacement = card.cloneNode(true);
  card.replaceWith(replacement);
  w.scrollY = 0;
  dialog.close();
  assert.equal(w.scrollY, 720);
  assert.equal(search.value, "band");
  assert.equal(d.activeElement, replacement);
  assert.equal(w.location.pathname, "/en/market/");
  dom.window.close();
});
test("paid files, showcase models and oversized OBJ show cover only", () => {
  const { dom, d, card, component, dialog } = setup();
  for (const [mode, format, size] of [
    ["paid", "obj", 512],
    ["show", "", 0],
    ["free", "obj", 9 * 1024 * 1024],
    ["free", "step", 1024],
  ]) {
    component.open(
      {
        id: "a",
        title: "Work",
        category: "product",
        author: "Studio",
        profile: "studio",
        mode,
        format,
        size,
      },
      card,
    );
    assert.ok(d.getElementById("viewerBar").hidden);
    assert.equal(d.getElementById("previewFormat").hidden, !format);
    dialog.close();
  }
  dom.window.close();
});
