import test from "node:test";
import assert from "node:assert/strict";
import { readAPI } from "../public/api-read.js";
test("catalog reads stop after five indexing responses and preserve the final response", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return Response.json({ error: "indexing" }, { status: 503 });
  });
  const response = await readAPI("/api/models");
  assert.equal(calls, 5);
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error, "indexing");
});
test("unrelated errors are never retried", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return Response.json({ error: "storage" }, { status: 503 });
  });
  assert.equal((await readAPI("/api/models")).status, 503);
  assert.equal(calls, 1);
});
