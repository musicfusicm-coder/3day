import "../style.css";
import { metadata as siteMetadata } from "../../config/site.mjs";
export const metadata = siteMetadata;
export default function Layout({ children }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
