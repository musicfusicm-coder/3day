import { json, trustedUid, profileId } from "./http.js";
// Only the deployment boundary may establish an authenticated identity.
const identityHeader = "oai-authenticated-user-id";

export function ingressRequest(request, env) {
  // Enable only on a Sites ingress that strips client-supplied identity headers
  // and cannot be bypassed through another route to this Worker.
  if (
    env.AUTH_TRUSTED_INGRESS === "sites" &&
    new URL(request.url).origin === env.SITE_ORIGIN
  ) {
    return request;
  }
  if (!request.headers.has(identityHeader)) return request;
  const headers = new Headers(request.headers);
  headers.delete(identityHeader);
  return new Request(request, { headers });
}

export async function writeGuard(request, env) {
  const url = new URL(request.url);
  if (
    !url.pathname.startsWith("/api/") ||
    ["GET", "HEAD", "OPTIONS"].includes(request.method)
  )
    return null;
  if (
    url.origin !== env.SITE_ORIGIN ||
    request.headers.get("origin") !== url.origin
  )
    return json({ error: "origin" }, 403);
  if (!env.WRITE_LIMITER) return null;
  const uid = trustedUid(request, env);
  if (!uid) return null;
  try {
    const { success } = await env.WRITE_LIMITER.limit({
      key: await profileId(uid),
    });
    return success ? null : json({ error: "rate_limit" }, 429);
  } catch {
    return json({ error: "unavailable" }, 503);
  }
}
