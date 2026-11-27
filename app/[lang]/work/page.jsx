import Atelier from "../../../components/Atelier";
import { locales, pick } from "../../../components/data";
export const generateStaticParams = () => locales.map((lang) => ({ lang }));
export async function generateMetadata({ params }) {
  const { lang } = await params;
  return {
    title: pick(["Портфолио", "Portfolio", "Պորտֆոլիո"], lang) + " | 3Day",
    alternates: {
      canonical: "/" + lang + "/work/",
      languages: Object.fromEntries(
        locales.map((l) => [l, "/" + l + "/work/"]),
      ),
    },
  };
}
export default async function Work({ params }) {
  return <Atelier mode="work" lang={(await params).lang} />;
}
