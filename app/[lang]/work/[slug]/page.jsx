import { notFound } from "next/navigation";
import { alternates } from "../../../../config/site.mjs";
import Atelier from "../../../../components/Atelier";
import { locales, works, pick } from "../../../../components/data";
export const dynamicParams = false;
function getWork(slug) {
  const work = works.find((item) => item.id === slug);
  if (!work) notFound();
  return work;
}
export const generateStaticParams = () =>
  locales.flatMap((lang) => works.map((w) => ({ lang, slug: w.id })));
export async function generateMetadata({ params }) {
  const { lang, slug } = await params;
  const w = getWork(slug);
  return {
    title: pick(w.title, lang) + " | 3Day",
    alternates: alternates(lang, "work/" + slug + "/"),
    description: pick(w.description, lang),
    openGraph: { images: ["/img/" + w.image + ".webp"] },
  };
}
export default async function Detail({ params }) {
  const { lang, slug } = await params;
  getWork(slug);
  return <Atelier lang={lang} slug={slug} mode="detail" />;
}
