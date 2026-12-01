import { json, profileId } from "./http.js";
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
export async function updateQuota(bucket, profile, id, add, limit) {
  const key = "quota/" + profile;
  for (let attempt = 0; attempt < 16; attempt++) {
    const old = await bucket.get(key);
    const now = Date.now();
    const previous = old ? await old.json() : [];
    let reservations = previous.filter(
      (slot) => (typeof slot === "string" ? slot : slot.id) !== id,
    );
    if (!add && previous.length === reservations.length) return true;
    if (add) {
      // Older arrays stored bare IDs, including interrupted publications. Reconcile
      // these once. Active leases can be checked without reading each model.
      const resolved = await Promise.all(
        reservations.map(async (slot) => {
          if (typeof slot !== "string" && (slot.complete || slot.expires > now))
            return slot;
          const previousId = typeof slot === "string" ? slot : slot.id;
          return (await bucket.get("catalog/" + previousId))
            ? { id: previousId, complete: true }
            : null;
        }),
      );
      reservations = resolved.filter(Boolean);
      if (reservations.length >= limit) return false;
      reservations.push({ id, expires: now + 3600000 });
    }
    const onlyIf = old
      ? { etagMatches: old.etag }
      : new Headers({ "If-None-Match": "*" });
    if (await bucket.put(key, JSON.stringify(reservations), { onlyIf }))
      return true;
  }
  throw Error("quota contention");
}
export async function publish(request, bucket, uid, limit) {
  if (!uid) return json({ error: "auth" }, 401);
  if (request.headers.get("Origin") !== new URL(request.url).origin)
    return json({ error: "origin" }, 403);
  if (
    !/^multipart\/form-data;/i.test(request.headers.get("Content-Type") || "")
  )
    return json({ error: "form" }, 415);
  const lengthHeader = request.headers.get("Content-Length");
  if (lengthHeader === null) return json({ error: "lengthRequired" }, 411);
  if (!/^\d+$/.test(lengthHeader)) return json({ error: "size" }, 400);
  const length = Number(lengthHeader);
  if (length > MAX_MODEL + MAX_COVER + 65536)
    return json({ error: "size" }, 413);
  if (!length || !request.body) return json({ error: "form" }, 400);
  let received = 0,
    form;
  try {
    const bounded = request.body.pipeThrough(
      new TransformStream({
        transform(chunk, controller) {
          received += chunk.byteLength;
          if (received > length)
            throw new RangeError("Upload exceeds Content-Length");
          controller.enqueue(chunk);
        },
      }),
    );
    form = await new Response(bounded, {
      headers: { "Content-Type": request.headers.get("Content-Type") },
    }).formData();
  } catch {
    return received > length
      ? json({ error: "size" }, 413)
      : json({ error: "form" }, 400);
  }
  if (received !== length) return json({ error: "size" }, 400);
  const file = form.get("file"),
    cover = form.get("cover");
  const title = textField(form, "title", 100),
    author = textField(form, "author", 64),
    description = String(form.get("description") || "").trim();
  if (description.length > 800) return json({ error: "fields" }, 400);
  const license = form.get("license");
  if (
    form.get("rights") !== "yes" ||
    !["personal", "commercial", "cc-by-4"].includes(license)
  )
    return json({ error: "rightsRequired" }, 400);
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
  const reserved = bucket.reserveUpload
    ? await bucket.reserveUpload(hash, id, limit)
    : await updateQuota(bucket, hash, id, true, limit);
  if (!reserved) return json({ error: "quota" }, 429);
  const info = {
    id,
    title,
    author,
    description,
    license,
    rightsAcceptedAt: new Date().toISOString(),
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
    if (bucket.finishUpload) {
      if (!(await bucket.finishUpload(info)))
        throw Error("Upload reservation expired");
    } else {
      if (!(await updateQuota(bucket, hash, id, true, limit)))
        throw Error("Quota unavailable");
      await bucket.put(keys[2], JSON.stringify(info));
    }

    return json(info, 201);
  } catch (e) {
    console.error("3Day publication failed", e?.name);
    // A database response can be lost after commit. Preserve a published model.
    if (await bucket.get(keys[2])) return json(info, 201);
    await bucket.delete(keys.slice(0, 2));
    if (bucket.cancelUpload) await bucket.cancelUpload(id);
    else await updateQuota(bucket, hash, id, false, limit);
    return json({ error: "storage" }, 503);
  }
}
