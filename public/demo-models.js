import { pick } from "./i18n.js";
const models = [
  {
    id: "twist-vase",
    category: "product",
    title: ["Спиральная ваза", "Twist vase", "Պարուրաձև ծաղկաման"],
    description: [
      "Гранёная полая ваза с закрученным профилем.",
      "A hollow faceted vase with a twisted profile.",
      "Նիստավոր սնամեջ ծաղկաման՝ ոլորված պրոֆիլով։",
    ],
    mode: "free",
  },
  {
    id: "faceted-band",
    category: "jewelry",
    title: ["Гранёная шинка", "Faceted band", "Բազմանիստ մատանի"],
    description: [
      "Учебная сеточная модель с 16 гранями и фасками. Внутренний диаметр 17 мм. Единицы OBJ — миллиметры.",
      "Practice mesh with 16 facets and bevels. Inner diameter 17 mm. OBJ coordinates are in millimetres.",
      "16 նիստերով ուսումնական ցանցային մոդել։ Ներքին տրամագիծը՝ 17 մմ։ OBJ-ի միավորները՝ միլիմետրեր։",
    ],
    mode: "free",
  },
  {
    id: "fluted-band",
    category: "jewelry",
    title: ["Рифлёная шинка", "Fluted band", "Կողավոր մատանի"],
    description: [
      "Учебная сеточная модель с волнообразным рельефом. Внутренний диаметр 17 мм. Единицы OBJ — миллиметры.",
      "Practice mesh with a fluted surface. Inner diameter 17 mm. OBJ coordinates are in millimetres.",
      "Ուսումնական ցանցային մոդել՝ ալիքաձև մակերեսով։ Ներքին տրամագիծը՝ 17 մմ։ OBJ-ի միավորները՝ միլիմետրեր։",
    ],
    mode: "free",
  },
  {
    id: "enclosure",
    category: "product",
    title: [
      "Промышленный корпус",
      "Industrial enclosure",
      "Արդյունաբերական պատյան",
    ],
    mode: "show",
  },
  {
    id: "sculpture",
    category: "organic",
    title: ["Пластика формы", "Study in form", "Ձևի ուսումնասիրություն"],
    mode: "show",
  },
  {
    id: "hinge",
    category: "mechanical",
    title: ["Прецизионный шарнир", "Precision hinge", "Ճշգրիտ ծխնի"],
    mode: "show",
  },
];
export const demoModels = new Map(
  models.map((model) => [
    model.id,
    {
      ...model,
      profile: "davit",
      author: "3Day",
      official: true,
      builtIn: true,
      ...(model.mode === "free"
        ? { price: 0, format: "obj" }
        : { format: "", concept: true }),
    },
  ]),
);
export function localizeDemo(model, lang) {
  return {
    ...model,
    title: pick(model.title, lang),
    description: model.description ? pick(model.description, lang) : "",
  };
}
export const demoCatalog = (lang) =>
  Array.from(demoModels.values(), (model) => localizeDemo(model, lang));
export function modelCover(model) {
  if (model.concept) return "/img/" + model.id + ".webp";
  if (model.builtIn) return "/models/" + model.id + ".webp";
  return "/api/models/" + encodeURIComponent(model.id) + "/cover";
}
