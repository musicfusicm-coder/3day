import { json, trustedUid, profileId, readJsonObject } from "./worker/http.js";
import { demoModels } from "./public/demo-models.js";
import { social } from "./worker/community.js";
import { publish, updateQuota } from "./worker/publication.js";
import { contactAllowance } from "./worker/contact.js";
export { updateQuota };
import { indexedStore, migrateMetadata, StoreLimit } from "./indexed-store.js";
function publicModel(row, officialProfile) {
  const result = { ...row };
  result.official =
    row.profile === "davit" ||
    (!!officialProfile && row.profile === officialProfile);
  delete result.email;
  return result;
}
async function manage(request, bucket, uid, id, action, officialProfile) {
  const key = "catalog/" + id,
    marker = "deleting/" + id,
    record =
      (await bucket.get(key)) ||
      (!action && request.method === "DELETE" && (await bucket.get(marker)));
  if (!record) return json({ error: "missing" }, 404);
  const row = await record.json();
  if (!action && request.method === "GET")
    return json(publicModel(row, officialProfile));
  if (!uid) return json({ error: "auth" }, 401);
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return json({ error: "origin" }, 403);
  const caller = await profileId(uid);
  if (
    action === "contact" &&
    request.method === "POST" &&
    row.mode === "paid"
  ) {
    const retryAfter = await contactAllowance(bucket, caller);
    if (retryAfter) {
      const response = json({ error: "contactLimit" }, 429);
      response.headers.set("Retry-After", String(retryAfter));
      return response;
    }
    return json({ email: row.email });
  }
  if (action === "report" && request.method === "POST") {
    await bucket.put(
      "model-reports/" + id + "/" + caller,
      JSON.stringify({ time: new Date().toISOString() }),
    );
    return json({ ok: true });
  }
  if (action) return json({ error: "method" }, 405);
  if (row.profile !== caller) return json({ error: "forbidden" }, 403);
  if (request.method === "PATCH") {
    const { data, response } = await readJsonObject(request);
    if (response) return response;
    const title = String(data.title || "").trim(),
      description = String(data.description || "").trim();
    if (!title || title.length > 100 || description.length > 800)
      return json({ error: "fields" }, 400);
    const updated = { ...row, title, description };
    return (await bucket.put(key, JSON.stringify(updated), {
      onlyIf: { etagMatches: record.etag },
    }))
      ? json(publicModel(updated, officialProfile))
      : json({ error: "conflict" }, 409);
  }
  if (request.method === "DELETE") {
    // A failed cleanup remains retryable by the owner after the model disappears.
    await bucket.put(marker, JSON.stringify({ profile: caller }));
    await bucket.delete(key);
    if (bucket.purgeModel) await bucket.purgeModel(id);
    if (!bucket.reserveUpload) await updateQuota(bucket, caller, id, false, 0);
    await bucket.delete(["files/" + id, "covers/" + id]);
    await bucket.delete(marker);
    return json({ ok: true });
  }
  return json({ error: "method" }, 405);
}

function storageFailure(e) {
  if (e instanceof StoreLimit) return json({ error: "quota" }, 429);
  console.error("3Day storage failed", e?.name);
  return json({ error: "storage" }, 503);
}
export async function market(request, env) {
  const url = new URL(request.url);
  if (!/^\/api\/(models|community)(\/|$)/.test(url.pathname)) return null;
  const officialProfile = env.OFFICIAL_PROFILE_ID || "";
  if (env.DB) {
    try {
      if (!(await migrateMetadata(env.DB, env.BUCKET)))
        return json({ error: "indexing" }, 503);
      const user = trustedUid(request, env);
      if (
        user &&
        request.method === "POST" &&
        (await env.DB.prepare("SELECT actor FROM blocked_authors WHERE actor=?")
          .bind(await profileId(user))
          .first())
      )
        return json({ error: "forbidden" }, 403);
      env = {
        ...env,
        BUCKET: indexedStore(
          env.DB,
          env.BUCKET,
          demoModels,
          (row) => publicModel(row, officialProfile),
          officialProfile,
        ),
      };
    } catch (e) {
      return storageFailure(e);
    }
  }
  if (url.pathname.startsWith("/api/community/")) {
    try {
      return (await social(request, env)) || json({ error: "missing" }, 404);
    } catch (e) {
      return storageFailure(e);
    }
  }
  if (!/^\/api\/models(?:\/|$)/.test(url.pathname)) return null;
  const bucket = env.BUCKET || env.FILES;
  if (!bucket) return json({ error: "storage" }, 503);
  const uid = trustedUid(request, env);
  try {
    if (url.pathname === "/api/models") {
      if (request.method === "POST")
        return await publish(
          request,
          bucket,
          uid,
          Number(env.MODEL_UPLOAD_LIMIT) || 20,
        );
      if (request.method !== "GET") return json({ error: "method" }, 405);
      if (bucket.catalog)
        return json({
          ...(await bucket.catalog(url.searchParams)),
          signedIn: !!uid,
        });
      const cursor = url.searchParams.get("cursor");
      const page = await bucket.list({
        prefix: "catalog/",
        limit: 32,
        ...(cursor ? { cursor } : {}),
      });
      const records = await Promise.all(
        page.objects.map(async (x) => (await bucket.get(x.key))?.json()),
      );
      return json({
        models: records
          .filter(Boolean)
          .map((row) => publicModel(row, officialProfile))
          .filter((row) =>
            url.searchParams.get("group") === "official"
              ? row.official
              : url.searchParams.get("group") === "community"
                ? !row.official
                : true,
          ),
        next: page.truncated ? page.cursor : null,
        signedIn: Boolean(uid),
      });
    }
    const item = url.pathname.match(
      /^\/api\/models\/([a-f\d-]{36})(?:\/(contact|report))?$/i,
    );
    if (item)
      return await manage(
        request,
        bucket,
        uid,
        item[1],
        item[2],
        officialProfile,
      );
    const match = url.pathname.match(
      /^\/api\/models\/([a-f\d-]{36})\/(file|cover)$/i,
    );
    if (!match || request.method !== "GET")
      return json({ error: "missing" }, 404);
    const [, id, type] = match;
    const record = await bucket.get("catalog/" + id);
    if (!record) return json({ error: "missing" }, 404);
    const info = await record.json();
    if (type === "file" && info.mode !== "free")
      return json({ error: "restricted" }, 403);
    const obj = await bucket.get(
      (type === "cover" ? "covers/" : "files/") + id,
    );
    if (!obj) return json({ error: "missing" }, 404);
    const headers = {
      "Content-Type":
        type === "cover"
          ? obj.httpMetadata?.contentType || "image/png"
          : "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control":
        type === "cover"
          ? "private, max-age=31536000, immutable"
          : "private, max-age=600",
    };
    if (type === "file")
      headers["Content-Disposition"] =
        'attachment; filename="model-' + id + "." + info.format + '"';
    return new Response(obj.body, { headers });
  } catch (e) {
    return storageFailure(e);
  }
}
