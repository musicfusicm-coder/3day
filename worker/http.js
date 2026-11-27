export const json = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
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
