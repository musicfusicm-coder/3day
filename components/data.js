export const locales = ["ru", "en", "hy"];
export const pick = (v, l) => v[locales.indexOf(l)] || v[0];
export const works = [
  {
    id: "hinge",
    title: ["Прецизионный шарнир", "Precision hinge", "Ճշգրիտ ծխնի"],
    category: "mechanical",
    image: "hinge",
    number: "01",
    description: [
      "Сборка шарнира показана в рендере, сетке и разобранном виде.",
      "Explore the hinge assembly in a render, wireframe and exploded view.",
      "Ծխնիի կառուցվածքը ներկայացված է ռենդերով, ցանցով և քանդված տեսքով։",
    ],
  },
  {
    id: "ring",
    title: ["Ажурное кольцо", "Openwork ring", "Ժանեկաձև մատանի"],
    category: "jewelry",
    image: "ring",
    number: "02",
    description: [
      "Ажурные ячейки образуют сквозной узор шинки.",
      "Open cells form a repeating pattern around the band.",
      "Օղակի միջանցիկ բջիջները կազմում են կրկնվող նախշ։",
    ],
  },
  {
    id: "enclosure",
    title: [
      "Промышленный корпус",
      "Industrial enclosure",
      "Արդյունաբերական պատյան",
    ],
    category: "product",
    image: "enclosure",
    number: "03",
    description: [
      "Концепт корпуса с продольными рёбрами на боковой панели.",
      "An enclosure study with parallel ribs along the side panel.",
      "Պատյանի կողային վահանակին երկայնական կողեր են։",
    ],
  },
  {
    id: "sculpture",
    title: ["Пластика формы", "Study in form", "Ձևի ուսումնասիրություն"],
    category: "organic",
    image: "sculpture",
    number: "04",
    description: [
      "Плавные складки образуют непрерывную поверхность скульптуры.",
      "Flowing folds define the continuous sculptural surface.",
      "Սահուն ծալքերը ձևավորում են քանդակի մակերեսը։",
    ],
  },
  {
    id: "band",
    title: ["Гранёный обод", "Faceted band", "Նիստավոր օղակ"],
    category: "jewelry",
    image: "band",
    number: "05",
    description: [
      "Ритм плоских граней по окружности обода.",
      "A sequence of flat faces wraps around the band.",
      "Օղակի շրջագծով կրկնվում են հարթ նիստերը։",
    ],
  },
  {
    id: "vessel",
    title: ["Спиральный сосуд", "Helical vessel", "Պարուրաձև անոթ"],
    category: "organic",
    image: "vessel",
    number: "06",
    description: [
      "Спиральные линии формируют силуэт сосуда.",
      "Spiral lines shape the silhouette of the vessel.",
      "Պարուրաձև գծերն ընդգծում են անոթի ուրվագիծը։",
    ],
  },
];
export const categories = {
  all: ["Все работы", "All projects", "Բոլոր նախագծերը"],
  mechanical: ["Механика", "Mechanical", "Մեխանիկա"],
  jewelry: ["Ювелирный CAD", "Jewelry CAD", "Ոսկերչական CAD"],
  product: ["Промдизайн", "Product design", "Արդյունաբերական դիզայն"],
  organic: ["Органика", "Organic", "Օրգանական ձևեր"],
};
export const langs = { ru: "Русский", hy: "Հայերեն", en: "English" };
