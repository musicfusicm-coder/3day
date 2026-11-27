import Atelier from "../../../../components/Atelier";
import { locales, works, pick } from "../../../../components/data";
export const generateStaticParams = () =>
  locales.flatMap((lang) => works.map((w) => ({ lang, slug: w.id })));
export async function generateMetadata({ params }) {
  const { lang, slug } = await params;
  let w = works.find((x) => x.id === slug);
  return {
    title: pick(w.title, lang) + " | 3Day",
    alternates: {
      canonical: "/" + lang + "/work/" + slug + "/",
      languages: Object.fromEntries(
        locales.map((l) => [l, "/" + l + "/work/" + slug + "/"]),
      ),
    },
    openGraph: { images: ["/img/" + w.image + ".webp"] },
  };
}
export default async function Detail({ params }) {
  return <Atelier {...await params} mode="detail" />;
}
