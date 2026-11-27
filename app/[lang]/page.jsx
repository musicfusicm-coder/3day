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
    alternates: {
      canonical: "/" + lang + "/",
      languages: Object.fromEntries(locales.map((l) => [l, "/" + l + "/"])),
    },
  };
}
export default async function Home({ params }) {
  return <Atelier lang={(await params).lang} />;
}
