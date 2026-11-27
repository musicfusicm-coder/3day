if (process.env.NODE_ENV === "production" && !process.env.SITE_ORIGIN)
  throw new Error("Set SITE_ORIGIN before building 3Day");
export const siteOrigin = new URL(
  process.env.SITE_ORIGIN || "http://localhost:3000",
).origin;
export const metadata = {
  icons: { icon: "/favicon.svg" },
  metadataBase: new URL(siteOrigin),
  title: "3Day — 3D Studio",
  description: "Портфолио 3D-дизайнеров, каталог моделей и вакансии в Армении.",
};
