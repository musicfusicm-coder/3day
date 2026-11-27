import { alternates } from "../../../config/site.mjs";
import Atelier from "../../../components/Atelier";
import { locales, pick } from "../../../components/data";
export const generateStaticParams = () => locales.map((lang) => ({ lang }));
export async function generateMetadata({ params }) {
  const { lang } = await params;
  return {
    title: pick(["Портфолио", "Portfolio", "Պորտֆոլիո"], lang) + " | 3Day",
    alternates: alternates(lang, "work/"),
  };
}
export default async function Work({ params }) {
  return <Atelier mode="work" lang={(await params).lang} />;
}
