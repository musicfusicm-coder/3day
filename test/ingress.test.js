import test from "node:test";
import assert from "node:assert/strict";
import { ingressRequest, writeGuard } from "../worker/ingress.js";
import { profileId, adminProfile } from "../worker/http.js";
const origin = "https://example.test";
const env = { SITE_ORIGIN: origin, AUTH_TRUSTED_INGRESS: "sites" };
const make = (source = origin) =>
  new Request(origin + "/api/models", {
    method: "POST",
    headers: { origin: source, "oai-authenticated-user-id": "fixture" },
    body: "sample",
  });
test("unconfigured and mismatched ingress keep the upload anonymous and readable", async () => {
  for (const cfg of [
    { SITE_ORIGIN: origin },
    { ...env, SITE_ORIGIN: "https://other.test" },
  ]) {
    const req = ingressRequest(make(), cfg);
    assert.equal(req.headers.has("oai-authenticated-user-id"), false);
    assert.equal(await req.text(), "sample");
  }
});
test("Sites preserves existing profile IDs and admin membership", async () => {
  const req = ingressRequest(make(), env);
  const id = await profileId("fixture");
  assert.equal(await adminProfile(req, env), null);
  assert.equal(
    await adminProfile(req, { ...env, ADMIN_PROFILE_IDS: "other," + id }),
    id,
  );
});
test("write policy checks origin before optional per-profile quota", async () => {
  const keys = [];
  const config = {
    ...env,
    WRITE_LIMITER: {
      async limit({ key }) {
        keys.push(key);
        return { success: false };
      },
    },
  };
  assert.equal(
    (await writeGuard(make("https://other.test"), config)).status,
    403,
  );
  assert.equal(keys.length, 0);
  assert.equal(await writeGuard(make(), env), null);
  assert.equal((await writeGuard(make(), config)).status, 429);
  assert.deepEqual(keys, [await profileId("fixture")]);
  assert.equal(
    (
      await writeGuard(make(), {
        ...env,
        WRITE_LIMITER: {
          limit() {
            throw Error();
          },
        },
      })
    ).status,
    503,
  );
});
