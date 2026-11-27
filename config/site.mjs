export const siteOrigin =
  process.env.SITE_ORIGIN ||
  "https://davit-3d-atelier.tiledstone16.chatgpt.site";
export const metadata = {
  icons: { icon: "/favicon.svg" },
  metadataBase: new URL(siteOrigin),
  title: "3Day — 3D Studio",
  description: "Портфолио 3D-дизайнеров, каталог моделей и вакансии в Армении.",
};
