export const json = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
export async function readJsonObject(request, maxBytes = 26000) {
  const reader = request.body?.getReader();
  if (!reader) return { response: json({ error: "fields" }, 400) };
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        // Do not wait for upstream cancellation before rejecting the request.
        void reader.cancel().catch(() => {});
        return { response: json({ error: "size" }, 413) };
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const raw = new TextDecoder().decode(bytes);
    if (raw.length > 6500) return { response: json({ error: "size" }, 413) };
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data))
      return { response: json({ error: "fields" }, 400) };
    return { data };
  } catch {
    return { response: json({ error: "fields" }, 400) };
  } finally {
    reader.releaseLock();
  }
}

export function trustedUid(request, env) {
  // Sites supplies and sanitizes this header on its hosted ingress only.
  if (new URL(request.url).origin !== env.SITE_ORIGIN) return null;
  return request.headers.get("oai-authenticated-user-id");
}
export async function profileId(uid) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(uid),
  );
  return Array.from(new Uint8Array(bytes), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}

export async function adminProfile(request, env) {
  const uid = trustedUid(request, env);
  if (!uid) return null;
  const actor = await profileId(uid);
  const allowed = [
    env.ADMIN_PROFILE_ID || "",
    ...(env.ADMIN_PROFILE_IDS || "").split(","),
  ];
  return allowed.some((id) => id.trim() === actor) ? actor : null;
}
