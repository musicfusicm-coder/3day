import "../style.css";
import { metadata as siteMetadata } from "../../config/site.mjs";
export const metadata = siteMetadata;
export default async function Layout({ children, params }) {
  const { lang } = await params;
  return (
    <html lang={lang}>
      <body>{children}</body>
    </html>
  );
}
