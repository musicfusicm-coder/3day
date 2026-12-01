import { locales } from "../public/i18n.js";
if (process.env.NODE_ENV === "production" && !process.env.SITE_ORIGIN)
  throw new Error("Set SITE_ORIGIN before building 3Day");
export const siteOrigin = new URL(
  process.env.SITE_ORIGIN || "http://localhost:3000",
).origin;
export const metadata = {
  icons: { icon: "/favicon.svg" },
  openGraph: {
    siteName: "3Day",
    images: [{ url: "/img/hero.webp", alt: "3Day · 3D Studio" }],
  },
  metadataBase: new URL(siteOrigin),
  title: "3Day — 3D Studio",
  description: "Портфолио 3D-дизайнеров, каталог моделей и вакансии в Армении.",
};

export const descriptions = {
  ru: metadata.description,
  en: "Explore 3D designers’ portfolios, browse 3D models and find jobs in Armenia.",
  hy: "Բացահայտեք 3D դիզայներների պորտֆոլիոները, դիտեք 3D մոդելները և գտեք աշխատանք Հայաստանում։",
};
export function alternates(lang, path = "") {
  const url = (l) => "/" + l + "/" + path;
  return {
    canonical: url(lang),
    languages: {
      ...Object.fromEntries(locales.map((l) => [l, url(l)])),
      "x-default": url("ru"),
    },
  };
}
