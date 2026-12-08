import { readFile } from "node:fs/promises";
import { locales } from "../../../public/i18n.js";
const sections = ["jobs", "studio", "market"];
export const dynamic = "force-static";
export function generateStaticParams() {
  return locales.flatMap((lang) =>
    sections.map((section) => ({ lang, section })),
  );
}
export async function GET(request, { params }) {
  const { lang, section } = await params;
  if (!locales.includes(lang) || !sections.includes(section))
    return new Response(null, { status: 404 });
  const html = await readFile(
    process.cwd() + "/.sites-runtime/pages/" + lang + "/" + section + ".html",
    "utf8",
  );
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
