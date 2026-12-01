import { siteOrigin } from "../config/site.mjs";
import { works, locales } from "../components/data";
export const dynamic = "force-static";
export default function sitemap() {
  return locales.flatMap((lang) =>
    [
      "",
      "work/",
      "jobs/",
      "market/",
      "studio/",
      "rules/",
      ...works.map((work) => "work/" + work.id + "/"),
    ].map((path) => ({ url: siteOrigin + "/" + lang + "/" + path })),
  );
}
