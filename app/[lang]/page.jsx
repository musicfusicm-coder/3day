import { alternates } from "../../config/site.mjs";
import Atelier from "../../components/Atelier";
import { locales, pick } from "../../components/data";
export const generateStaticParams = () => locales.map((lang) => ({ lang }));
export async function generateMetadata({ params }) {
  const { lang } = await params;
  return {
    title: pick(
      [
        "3Day — Студия 3D-дизайна",
        "3Day — 3D design studio",
        "3Day — 3D դիզայնի ստուդիա",
      ],
      lang,
    ),
    alternates: alternates(lang, ""),
  };
}
export default async function Home({ params }) {
  return <Atelier lang={(await params).lang} />;
}
