import test from "node:test";
import assert from "node:assert/strict";
import { publish } from "../worker/publication.js";
const origin = "https://example.test";
const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
async function upload(changes = {}, length = "auto") {
  const form = new FormData();
  for (const [k, v] of Object.entries({
    rights: "yes",
    license: "personal",
    title: "Ring",
    category: "jewelry",
    author: "Studio",
    mode: "paid",
    price: "250",
    email: "seller@example.test",
    checkout: "https://shop.gumroad.com/l/ring",
    ...changes,
  })) {
    if (!["file", "cover"].includes(k)) form.set(k, v);
  }
  form.set("file", new Blob([changes.file || "v 0 0 0"]), "ring.obj");
  form.set("cover", new Blob([changes.cover || png]), "preview.png");
  const raw = new Response(form);
  const bytes = await raw.arrayBuffer();
  const headers = { origin, "Content-Type": raw.headers.get("Content-Type") };
  if (length !== null)
    headers["Content-Length"] =
      length === "auto" ? String(bytes.byteLength) : length;
  const bucket = {
    get: async () => null,
    put: async () => ({ etag: "ok" }),
    delete: async () => {},
    reserveUpload: async () => true,
    finishUpload: async () => true,
  };
  return publish(
    new Request(origin + "/api/models", {
      method: "POST",
      headers,
      body: bytes,
    }),
    bucket,
    "owner",
    20,
  );
}
test("publication validates cover signatures, checkout origin and reserved author identity", async () => {
  for (const [data, error] of [
    [{ rights: "" }, "rightsRequired"],
    [{ license: "unknown" }, "rightsRequired"],
    [{ cover: "no image" }, "cover"],
    [{ checkout: "https://example.test/pay" }, "checkoutInvalid"],
    [{ checkout: "https://gumroad.com.example.test/shop" }, "checkoutInvalid"],
    [{ author: "3Dаy" }, "reserved"],
  ]) {
    const r = await upload(data);
    assert.equal(r.status, 400);
    assert.equal((await r.json()).error, error);
  }
  assert.equal((await upload()).status, 201);
});
test("publication bounds multipart body, model and cover sizes", async () => {
  assert.equal((await upload({}, null)).status, 411);
  assert.equal((await upload({}, "NaN")).status, 400);
  assert.equal((await upload({}, "7")).status, 413);
  assert.equal((await upload({}, "100000000")).status, 413);
  assert.equal(
    (await upload({ cover: new Uint8Array(3 * 1024 * 1024 + 1) })).status,
    413,
  );
  assert.equal(
    (await upload({ file: new Uint8Array(32 * 1024 * 1024 + 1) })).status,
    413,
  );
});
