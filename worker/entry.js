import { market } from "../market-worker.js";
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (
      request.method === "GET" &&
      (url.pathname.startsWith("/u/") || url.pathname.startsWith("/model/"))
    ) {
      url.pathname = "/market.html";
      return env.ASSETS.fetch(new Request(url, request));
    }
    return (
      (await market(request, {
        ...env,
        SITE_ORIGIN: env.SITE_ORIGIN || process.env.SITE_ORIGIN,
      })) || env.ASSETS.fetch(request)
    );
  },
};
