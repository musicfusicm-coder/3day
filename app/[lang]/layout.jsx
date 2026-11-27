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
      <body>{children}</body>
    </html>
  );
}
