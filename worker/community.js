import { json, trustedUid, profileId } from "./http.js";
export const demoModels = new Set([
  "fluted-band",
  "faceted-band",
  "twist-vase",
  "enclosure",
  "sculpture",
  "hinge",
]);
export async function social(request, env) {
  const url = new URL(request.url),
    match = url.pathname.match(/^\/api\/community\/([a-z0-9-]{1,64})$/);
  if (!match) return null;
  const id = match[1],
    bucket = env.BUCKET;
  if (!bucket) return json({ error: "storage" }, 503);
  const uid = trustedUid(request, env);
  const person = uid ? await profileId(uid) : "";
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
  if (!b || typeof b !== "object" || Array.isArray(b))
    return json({ error: "fields" }, 400);
  const uuid = (value) =>
    typeof value === "string" &&
    value.length === 36 &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    );
  if (
    (["edit", "remove", "report"].includes(b.act) && !uuid(b.id)) ||
    (b.act === "post" &&
      b.parent !== undefined &&
      b.parent !== "" &&
      !uuid(b.parent)) ||
    (b.act === "confirm" &&
      !(
        typeof b.user === "string" &&
        b.user.length === 64 &&
        /^[a-f0-9]{64}$/.test(b.user)
      ))
  )
    return json({ error: "fields" }, 400);
  const str = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  const body = str(b.text, 1800),
    name = str(b.name, 64),
    time = new Date().toISOString();
  if (b.act === "save") {
    if (b.value === true) await bucket.put(savedKey, "1");
    else await bucket.delete(savedKey);
  } else if (b.act === "post") {
    if (!body || !name) return json({ error: "fields" }, 400);
    const parent = b.parent?.toLowerCase() || "";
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
    const key = prefix + "comments/" + b.id.toLowerCase(),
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
    if (!owner) return json({ error: "forbidden" }, 403);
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
