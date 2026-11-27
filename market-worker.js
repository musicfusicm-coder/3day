import { indexedStore, migrateMetadata, StoreLimit } from "./indexed-store.js";
const FORMATS = [
  "obj",
  "stl",
  "glb",
  "3dm",
  "step",
  "stp",
  "ply",
  "fbx",
  "blend",
  "3mf",
];
const MAX_MODEL = 32 * 1024 * 1024;
const MAX_COVER = 3 * 1024 * 1024;
const json = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
const textField = (form, name, max) =>
  String(form.get(name) || "")
    .trim()
    .slice(0, max);
function imageType(bytes) {
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255)
    return "image/jpeg";
  if (bytes.slice(0, 8).join(",") === "137,80,78,71,13,10,26,10")
    return "image/png";
  return null;
}
function trustedUid(request, env) {
  // Sites supplies and sanitizes this header on its hosted ingress only.
  if (new URL(request.url).origin !== env.SITE_ORIGIN) return null;
  return request.headers.get("oai-authenticated-user-id");
}
async function profileId(uid) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(uid),
  );
  return Array.from(new Uint8Array(bytes), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
function publicModel(row) {
  const result = { ...row };
  delete result.email;
  return result;
}
export async function updateQuota(bucket, profile, id, add, limit) {
  const key = "quota/" + profile;
  for (let attempt = 0; attempt < 16; attempt++) {
    const old = await bucket.get(key);
    const ids = new Set(old ? await old.json() : []);
    if (ids.has(id) === add) return true;
    if (add && ids.size >= limit) return false;
    if (add) ids.add(id);
    else ids.delete(id);
    const onlyIf = old
      ? { etagMatches: old.etag }
      : new Headers({ "If-None-Match": "*" });
    if (await bucket.put(key, JSON.stringify([...ids]), { onlyIf }))
      return true;
  }
  throw Error("quota contention");
}
async function manage(request, bucket, uid, id, action) {
  const key = "catalog/" + id,
    record = await bucket.get(key);
  if (!record) return json({ error: "missing" }, 404);
  const row = await record.json();
  if (!action && request.method === "GET") return json(publicModel(row));
  if (!uid) return json({ error: "auth" }, 401);
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return json({ error: "origin" }, 403);
  const caller = await profileId(uid);
  if (action === "contact" && request.method === "POST" && row.mode === "paid")
    return json({ email: row.email });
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
    const data = await request.json(),
      title = String(data.title || "").trim(),
      description = String(data.description || "").trim();
    if (!title || title.length > 100 || description.length > 800)
      return json({ error: "fields" }, 400);
    const updated = { ...row, title, description };
    return (await bucket.put(key, JSON.stringify(updated), {
      onlyIf: { etagMatches: record.etag },
    }))
      ? json(publicModel(updated))
      : json({ error: "conflict" }, 409);
  }
  if (request.method === "DELETE") {
    await bucket.delete(["files/" + id, "covers/" + id]);
    await updateQuota(bucket, caller, id, false, 0);
    if (bucket.purgeModel) await bucket.purgeModel(id);
    else await bucket.delete(key);
    return json({ ok: true });
  }
  return json({ error: "method" }, 405);
}

async function publish(request, bucket, uid, limit) {
  if (!uid) return json({ error: "auth" }, 401);
  if (request.headers.get("Origin") !== new URL(request.url).origin)
    return json({ error: "origin" }, 403);
  if (
    !/^multipart\/form-data;/i.test(request.headers.get("Content-Type") || "")
  )
    return json({ error: "form" }, 415);
  if (
    Number(request.headers.get("Content-Length")) >
    MAX_MODEL + MAX_COVER + 65536
  )
    return json({ error: "size" }, 413);
  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ error: "form" }, 400);
  }
  const file = form.get("file"),
    cover = form.get("cover");
  const title = textField(form, "title", 100),
    author = textField(form, "author", 64),
    description = String(form.get("description") || "").trim();
  if (description.length > 800) return json({ error: "fields" }, 400);
  const mode = textField(form, "mode", 16),
    price = Number(form.get("price")),
    email = textField(form, "email", 200);
  let checkout = "";
  const external = textField(form, "checkout", 512);
  if (mode === "paid" && external) {
    try {
      const u = new URL(external);
      const providers = ["gumroad.com", "payhip.com", "lemonsqueezy.com"];
      if (
        u.protocol !== "https:" ||
        u.username ||
        u.password ||
        u.port ||
        !providers.some((p) => u.hostname === p || u.hostname.endsWith("." + p))
      )
        return json({ error: "checkoutInvalid" }, 400);
      checkout = u.href;
    } catch {
      return json({ error: "checkoutInvalid" }, 400);
    }
  }
  const category = textField(form, "category", 32),
    format = String(file?.name || "")
      .split(".")
      .pop()
      .toLowerCase();
  if (
    !title ||
    !author ||
    !["show", "free", "paid"].includes(mode) ||
    ![
      "product",
      "architecture",
      "interiors",
      "games",
      "characters",
      "mechanical",
      "jewelry",
      "organic",
      "printing",
      "other",
    ].includes(category) ||
    !FORMATS.includes(format) ||
    typeof file?.stream !== "function" ||
    !file.size
  )
    return json({ error: "fields" }, 400);
  if (
    mode === "paid" &&
    (!(price >= 1 && price <= 99999999 && Number.isInteger(price)) ||
      !/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(email))
  )
    return json({ error: "price" }, 400);
  if (file.size > MAX_MODEL || cover?.size > MAX_COVER)
    return json({ error: "size" }, 413);
  if (!cover?.size || typeof cover?.arrayBuffer !== "function")
    return json({ error: "cover" }, 400);
  const coverBytes = new Uint8Array(await cover.arrayBuffer()),
    coverType = imageType(coverBytes);
  if (!coverType) return json({ error: "cover" }, 400);
  const id = crypto.randomUUID(),
    keys = [`files/${id}`, `covers/${id}`, `catalog/${id}`];
  // A signed-in author's private identifier is hashed before attaching ownership metadata.
  if (
    author
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[аɑα]/g, "a")
      .replace(/[уγ]/g, "y")
      .replace(/ԁ/g, "d")
      .replace(/з/g, "3")
      .replace(/[^a-z0-9]/gi, "")
      .toLowerCase() === "3day"
  )
    return json({ error: "reserved" }, 400);
  const hash = await profileId(uid);
  if (!(await updateQuota(bucket, hash, id, true, limit)))
    return json({ error: "quota" }, 429);
  const info = {
    id,
    title,
    author,
    description,
    mode,
    category,
    format,
    checkout,
    price: mode === "paid" ? price : 0,
    email: mode === "paid" ? email : "",
    size: file.size,
    date: new Date().toISOString(),
    profile: hash,
  };
  try {
    await bucket.put(keys[0], file.stream(), {
      httpMetadata: { contentType: "application/octet-stream" },
    });
    await bucket.put(keys[1], coverBytes, {
      httpMetadata: { contentType: coverType },
    });
    await bucket.put(keys[2], JSON.stringify(info));
    return json(info, 201);
  } catch (e) {
    console.error("3Day publication failed", e?.name);
    await bucket.delete(keys);
    await updateQuota(bucket, hash, id, false, limit);
    return json({ error: "storage" }, 503);
  }
}
function storageFailure(e) {
  if (e instanceof StoreLimit) return json({ error: "quota" }, 429);
  console.error("3Day storage failed", e?.name);
  return json({ error: "storage" }, 503);
}
export async function market(request, env) {
  const url = new URL(request.url);
  if (!/^\/api\/(models|community)(\/|$)/.test(url.pathname)) return null;
  if (env.DB) {
    try {
      if (!(await migrateMetadata(env.DB, env.BUCKET)))
        return json({ error: "indexing" }, 503);
      env = {
        ...env,
        BUCKET: indexedStore(env.DB, env.BUCKET, demoModels, publicModel),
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
        models: records.filter(Boolean).map(publicModel),
        next: page.truncated ? page.cursor : null,
        signedIn: Boolean(uid),
      });
    }
    const item = url.pathname.match(
      /^\/api\/models\/([a-f\d-]{36})(?:\/(contact|report))?$/i,
    );
    if (item) return await manage(request, bucket, uid, item[1], item[2]);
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

const demoModels = new Set([
  "fluted-band",
  "faceted-band",
  "twist-vase",
  "enclosure",
  "sculpture",
  "hinge",
]);
async function social(request, env) {
  const url = new URL(request.url),
    match = url.pathname.match(/^\/api\/community\/([a-z0-9-]{1,64})$/);
  if (!match) return null;
  const id = match[1],
    bucket = env.BUCKET;
  if (!bucket) return json({ error: "storage" }, 503);
  const uid = trustedUid(request, env);
  const person = uid
    ? Array.from(
        new Uint8Array(
          await crypto.subtle.digest("SHA-256", new TextEncoder().encode(uid)),
        ),
        (n) => n.toString(16).padStart(2, "0"),
      ).join("")
    : "";
  if (id === "me") {
    if (!person) return json({ error: "auth" }, 401);
    if (request.method !== "GET") return json({ error: "method" }, 405);
    const keys = async (prefix) => {
      let cursor;
      const list = [];
      do {
        const r = await bucket.list({ prefix, cursor });
        list.push(...r.objects.map((o) => o.key));
        cursor = r.truncated ? r.cursor : undefined;
      } while (cursor);
      return list;
    };
    const saves = await keys("saves/" + person + "/"),
      inbox = await keys("inbox/" + person + "/");
    return json({
      saved: saves.map((k) => k.split("/").pop()),
      inbox: inbox.map((k) => k.split("/").pop()),
    });
  }
  if (id === "bio") {
    const profile = url.searchParams.get("profile");
    if (!/^(davit|[a-f0-9]{64})$/.test(profile || "")) return json({}, 400);
    const key = "bios/" + profile;
    if (request.method === "GET")
      return json({
        ...(await (await bucket.get(key))?.json()),
        mine: person === profile,
      });
    if (
      request.method !== "POST" ||
      !person ||
      person !== profile ||
      request.headers.get("origin") !== url.origin
    )
      return json({}, 403);
    const data = await request.json(),
      fields = {};
    for (const name of ["bio", "software", "contact"])
      fields[name] = String(data[name] || "")
        .trim()
        .slice(0, 400);
    if (fields.contact && !/^https:\/\/[^\s]+$/i.test(fields.contact))
      return json({}, 400);
    await bucket.put(key, JSON.stringify(fields));
    return json({ ok: true });
  }
  const model = demoModels.has(id)
    ? { profile: "davit", mode: "free" }
    : await (await bucket.get("catalog/" + id))?.json();
  if (!model) return json({ error: "missing" }, 404);
  const owner = !!person && model.profile === person,
    prefix = "community/" + id + "/",
    savedKey = "saves/" + person + "/" + id;
  const get = async (k) => (await bucket.get(k))?.json();
  async function rows(kind) {
    if (bucket.rows) return bucket.rows(id, kind);
    let cursor;
    const result = [];
    do {
      const page = await bucket.list({
        prefix: prefix + kind + "/",
        limit: 200,
        cursor,
      });
      result.push(...(await Promise.all(page.objects.map((o) => get(o.key)))));
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
    return result.filter(Boolean);
  }
  const orderKey = prefix + "orders/" + person,
    order = person ? await get(orderKey) : null;
  if (request.method === "GET") {
    const discussion = async (kind) =>
      bucket.discussion
        ? bucket.discussion(id, kind, url.searchParams.get(kind))
        : { items: await rows(kind), next: null };
    const [commentPage, reviewPage, orders, saved, rating] = await Promise.all([
      discussion("comments"),
      discussion("reviews"),
      owner ? rows("orders") : [],
      person ? bucket.head(savedKey) : null,
      bucket.rating ? bucket.rating(id) : null,
    ]);
    const comments = commentPage.items,
      reviews = reviewPage.items;
    return json({
      nextComments: commentPage.next,
      nextReviews: reviewPage.next,
      rating,
      signedIn: !!person,
      owner,
      saved: !!saved,
      order: order?.state || "",
      comments: comments
        .sort((a, b) => a.time.localeCompare(b.time))
        .map(({ user, ...c }) => ({
          ...c,
          mine: user === person,
          author: user === model.profile,
        })),
      reviews: reviews.map(({ user, ...r }) => ({
        ...r,
        mine: user === person,
      })),
      requests: orders
        .filter((o) => o.state === "pending")
        .map(({ user, name, reference }) => ({ user, name, reference })),
    });
  }
  if (request.method !== "POST") return json({ error: "method" }, 405);
  if (!uid) return json({ error: "auth" }, 401);
  if (request.headers.get("origin") !== url.origin)
    return json({ error: "origin" }, 403);
  const raw = await request.text();
  if (raw.length > 6500) return json({ error: "size" }, 413);
  let b;
  try {
    b = JSON.parse(raw);
  } catch {
    return json({ error: "fields" }, 400);
  }
  const str = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  const body = str(b.text, 1800),
    name = str(b.name, 64),
    time = new Date().toISOString();
  if (b.act === "save") {
    if (b.value === true) await bucket.put(savedKey, "1");
    else await bucket.delete(savedKey);
  } else if (b.act === "post") {
    if (!body || !name) return json({ error: "fields" }, 400);
    const parent = str(b.parent, 36);
    if (parent && !(await bucket.head(prefix + "comments/" + parent)))
      return json({ error: "missing" }, 404);
    const key = crypto.randomUUID();
    await bucket.put(
      prefix + "comments/" + key,
      JSON.stringify({
        id: key,
        user: person,
        name,
        text: body,
        parent,
        time,
        angle: validAngle(b.angle),
      }),
    );
    const replyTo = parent
      ? (await get(prefix + "comments/" + parent))?.user
      : null;
    for (const who of new Set([model.profile, replyTo]))
      if (who && who !== person)
        await bucket.put("inbox/" + who + "/" + id, time);
  } else if (["edit", "report", "remove"].includes(b.act)) {
    const key = prefix + "comments/" + str(b.id, 36),
      old = await get(key);
    if (!old) return json({ error: "missing" }, 404);
    if (b.act === "remove") {
      if (!owner && old.user !== person)
        return json({ error: "forbidden" }, 403);
      await bucket.delete(key);
    } else if (b.act === "edit") {
      if (old.user !== person || !body)
        return json({ error: "forbidden" }, 403);
      await bucket.put(
        key,
        JSON.stringify({ ...old, text: body, edited: time }),
      );
    } else
      await bucket.put(
        "reports/" + id + "/" + old.id + "/" + person,
        JSON.stringify({ time, model: id, comment: old.id }),
      );
  } else if (b.act === "request") {
    const reference = str(b.reference, 150);
    if (owner || model.mode !== "paid" || !reference || !name)
      return json({ error: "fields" }, 400);
    const res = await bucket.put(
      orderKey,
      JSON.stringify({ user: person, name, reference, state: "pending" }),
      { onlyIf: { etagDoesNotMatch: "*" } },
    );
    if (!res) return json({ error: "exists" }, 409);
    await bucket.put("inbox/" + model.profile + "/" + id, time);
  } else if (b.act === "confirm") {
    if (!owner || !/^\w{64}$/.test(b.user))
      return json({ error: "forbidden" }, 403);
    const key = prefix + "orders/" + b.user,
      record = await get(key);
    if (!record) return json({ error: "missing" }, 404);
    await bucket.put(key, JSON.stringify({ ...record, state: "confirmed" }));
    await bucket.put("inbox/" + b.user + "/" + id, time);
  } else if (b.act === "review") {
    if (owner || order?.state !== "confirmed")
      return json({ error: "forbidden" }, 403);
    if (
      !Number.isInteger(b.stars) ||
      b.stars < 1 ||
      b.stars > 5 ||
      !body ||
      !name
    )
      return json({ error: "fields" }, 400);
    await bucket.put(
      prefix + "reviews/" + person,
      JSON.stringify({ user: person, name, text: body, stars: b.stars, time }),
    );
  } else return json({ error: "action" }, 400);
  return json({ ok: true });
}
function validAngle(value) {
  return Array.isArray(value) &&
    value.length === 3 &&
    value.every((n) => Number.isFinite(n) && Math.abs(n) <= 1.001) &&
    Math.hypot(...value) > 0.9
    ? value
    : null;
}
