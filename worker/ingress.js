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
