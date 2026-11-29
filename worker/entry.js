import { market } from "../market-worker.js";
import { detailPage } from "./detail-pages.js";
import shells from "../.sites-runtime/pages/detail-shells.json";
export default {
  async fetch(request, env) {
    const runtime = {
      ...env,
      SITE_ORIGIN: env.SITE_ORIGIN || process.env.SITE_ORIGIN,
    };
    return (
      (await detailPage(request, runtime, shells)) ||
      (await market(request, runtime)) ||
      env.ASSETS.fetch(request)
    );
  },
};
