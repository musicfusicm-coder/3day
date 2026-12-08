import "../style.css";
import { metadata as siteMetadata, descriptions } from "../../config/site.mjs";
export async function generateMetadata({ params }) {
  const { lang } = await params;
  return { ...siteMetadata, description: descriptions[lang] };
}
export default async function Layout({ children, params }) {
  const { lang } = await params;
  return (
    <html lang={lang}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
