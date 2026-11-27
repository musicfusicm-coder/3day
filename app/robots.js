import { siteOrigin } from "../config/site.mjs";
export const dynamic = "force-static";
export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: siteOrigin + "/sitemap.xml",
  };
}
