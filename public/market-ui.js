import { communityUI } from "/community-ui.js";
const labels = {
  quota: [
    "Достигнут лимит публикаций",
    "Հրապարակումների սահմանաչափը սպառվել է",
    "Upload limit reached",
  ],
  reserved: [
    "Выберите другое имя автора",
    "Ընտրեք այլ հեղինակային անուն",
    "Choose another author name",
  ],
  product: ["Предметный дизайн", "Առարկայական դիզայն", "Product design"],
  architecture: ["Архитектура", "Ճարտարապետություն", "Architecture"],
  interiors: [
    "Интерьеры и мебель",
    "Ինտերիեր և կահույք",
    "Interiors and furniture",
  ],
  games: ["Игровые ассеты", "Խաղային ռեսուրսներ", "Game assets"],
  characters: ["Персонажи", "Կերպարներ", "Characters"],
  printing: ["3D-печать", "3D տպագրություն", "3D printing"],
  checkout: [
    "Ссылка для покупки · Gumroad, Payhip или Lemon Squeezy (по желанию)",
    "Գնման հղում · Gumroad, Payhip կամ Lemon Squeezy (ըստ ցանկության)",
    "Checkout link · Gumroad, Payhip or Lemon Squeezy (optional)",
  ],
  buy: ["Купить у автора", "Գնել հեղինակից", "Buy from creator"],
  checkoutInvalid: [
    "Введите ссылку HTTPS на товар в Gumroad, Payhip или Lemon Squeezy.",
    "Նշիր Gumroad, Payhip կամ Lemon Squeezy ապրանքի HTTPS հղումը։",
    "Enter an HTTPS product link on Gumroad, Payhip or Lemon Squeezy.",
  ],
  title: ["3D-модели", "3D մոդելներ", "3D models"],
  portfolio: ["Портфолио", "Պորտֆոլիո", "Portfolio"],
  tools: ["Мастерская", "Արհեստանոց", "Studio"],
  intro: [
    "Работы студии 3Day и независимых авторов. Выбирай модель, изучай геометрию или публикуй свой проект.",
    "3Day-ի և անկախ հեղինակների աշխատանքները։ Ընտրիր մոդել, ուսումնասիրիր կառուցվածքը կամ հրապարակիր քո նախագիծը։",
    "Explore models by 3Day and independent creators. Inspect a design or publish your own project.",
  ],
  publish: ["Опубликовать модель", "Հրապարակել մոդել", "Publish a model"],
  search: [
    "Найти модель или автора",
    "Որոնել մոդել կամ հեղինակ",
    "Search models or authors",
  ],
  cat: ["Категория", "Բաժին", "Category"],
  avail: ["Доступ", "Հասանելիություն", "Access"],
  cats: ["Все категории", "Բոլոր բաժինները", "All categories"],
  modes: ["Любой доступ", "Բոլոր տարբերակները", "All access types"],
  all: ["Все модели", "Բոլոր մոդելները", "All models"],
  community: ["Сообщество", "Համայնք", "Community"],
  jewelry: ["Украшения", "Զարդեր", "Jewelry"],
  mechanical: ["Механика", "Մեխանիկա", "Mechanical"],
  organic: ["Органика", "Օրգանական", "Organic"],
  other: ["Другое", "Այլ", "Other"],
  free: ["Бесплатно", "Անվճար", "Free"],
  show: ["Только просмотр", "Միայն դիտում", "Showcase"],
  paid: ["Продажа", "Վաճառք", "For sale"],
  more: ["Загрузить ещё", "Բեռնել ավելին", "Load more"],
  modelFile: [
    "Файл модели · OBJ, STL, GLB, 3DM, STEP, PLY, FBX, BLEND, 3MF · до 32 МБ",
    "Մոդելի ֆայլ · OBJ, STL, GLB, 3DM, STEP, PLY, FBX, BLEND, 3MF · մինչև 32 ՄԲ",
    "Model file · OBJ, STL, GLB, 3DM, STEP, PLY, FBX, BLEND, 3MF · up to 32 MB",
  ],
  photo: [
    "Обложка · JPG или PNG · до 3 МБ",
    "Շապիկ · JPG կամ PNG · մինչև 3 ՄԲ",
    "Cover · JPG or PNG · up to 3 MB",
  ],
  visibility: [
    "Обложку и имя автора увидят посетители каталога. Исходный файл доступен для скачивания только в бесплатном режиме.",
    "Կատալոգում երևում են շապիկը և հեղինակի անունը։ Սկզբնաղբյուր ֆայլը ներբեռնելի է միայն անվճար ռեժիմում։",
    "Visitors can see your cover and display name. Source files are downloadable for free listings only.",
  ],
  name: ["Название работы", "Անվանում", "Model title"],
  author: ["Имя автора", "Հեղինակի անուն", "Author name"],
  desc: [
    "Описание и размеры",
    "Նկարագրություն և չափսեր",
    "Description and dimensions",
  ],
  price: ["Цена в драмах (AMD)", "Գին դրամով (AMD)", "Price in AMD"],
  email: [
    "Публичный email для запросов",
    "Հանրային էլ․ հասցե հարցումների համար",
    "Public email for inquiries",
  ],
  paidNote: [
    "Покупку и передачу файла оформляет автор через свою страницу продажи или по email.",
    "Հեղինակը կազմակերպում է վճարումը և ֆայլի տրամադրումը վաճառքի իր էջով կամ էլ․ փոստով։",
    "The creator handles payment and file delivery through their checkout page or by email.",
  ],
  sign: ["Войти через ChatGPT", "Մուտք ChatGPT-ով", "Sign in with ChatGPT"],
  download: ["Скачать", "Ներբեռնել", "Download"],
  view: ["Открыть в 3D", "Բացել 3D դիտիչում", "Open in 3D"],
  ask: ["Связаться с продавцом", "Կապվել վաճառողի հետ", "Contact seller"],
  close: ["Закрыть", "Փակել", "Close"],
  found: ["Моделей", "Մոդելներ", "Models"],
  no: [
    "По заданным фильтрам моделей пока нет.",
    "Ընտրված որոնմամբ մոդելներ չկան։",
    "No models match these filters.",
  ],
  auth: [
    "Для публикации войди в аккаунт.",
    "Հրապարակելու համար մուտք գործիր։",
    "Sign in to publish.",
  ],
  loading: ["Загрузка…", "Բեռնում…", "Loading…"],
  storage: [
    "Каталог сообщества временно недоступен.",
    "Համայնքի կատալոգը ժամանակավորապես անհասանելի է։",
    "Community catalog temporarily unavailable.",
  ],
  retry: ["Повторить", "Կրկնել", "Retry"],
  fields: [
    "Проверь поля и формат файла.",
    "Ստուգիր դաշտերը և ֆայլի ձևաչափը։",
    "Check your fields and file format.",
  ],
  cover: [
    "Выбери обложку JPG или PNG.",
    "Ընտրիր JPG կամ PNG շապիկ։",
    "Choose a JPG or PNG cover.",
  ],
  size: [
    "Файл превышает указанный размер.",
    "Ֆայլը գերազանցում է նշված չափը։",
    "The file exceeds the indicated size.",
  ],
  clear: ["Сбросить автора", "Մաքրել հեղինակին", "Clear author"],
  facet: ["Гранёная шинка", "Բազմանիստ մատանի", "Faceted band"],
  flute: ["Рифлёная шинка", "Կողավոր մատանի", "Fluted band"],
  facetDesc: [
    "Учебная сеточная модель с 16 гранями и фасками. Внутренний диаметр 17 мм. Единицы OBJ — миллиметры.",
    "16 նիստերով ուսումնական ցանցային մոդել։ Ներքին տրամագիծը՝ 17 մմ։ OBJ-ի միավորները՝ միլիմետրեր։",
    "Practice mesh with 16 facets and bevels. Inner diameter 17 mm. OBJ coordinates are in millimetres.",
  ],
  fluteDesc: [
    "Учебная сеточная модель с волнообразным рельефом. Внутренний диаметр 17 мм. Единицы OBJ — миллиметры.",
    "Ուսումնական ցանցային մոդել՝ ալիքաձև մակերեսով։ Ներքին տրամագիծը՝ 17 մմ։ OBJ-ի միավորները՝ միլիմետրեր։",
    "Practice mesh with a fluted surface. Inner diameter 17 mm. OBJ coordinates are in millimetres.",
  ],
};
const locale = new URLSearchParams(location.search).get("lang") || "ru",
  lang = ["ru", "hy", "en"].includes(locale) ? locale : "ru",
  n = ["ru", "hy", "en"].indexOf(lang);
const T = (k) => labels[k]?.[n] || k,
  $ = (id) => document.getElementById(id),
  E = (tag, txt, cl) => {
    const e = document.createElement(tag);
    if (txt !== null && txt !== undefined) e.textContent = txt;
    if (cl) e.className = cl;
    return e;
  };
document.documentElement.lang = lang;
document.title = T("title") + " — 3Day";
document
  .querySelectorAll("[data-t]")
  .forEach((el) => (el.textContent = T(el.dataset.t)));
$("brand").href = "/" + lang + "/";
$("work").href = "/" + lang + "/work/";
$("studio").href = "/studio.html?lang=" + lang;
const language = $("language");
for (const l of ["ru", "hy", "en"])
  language.add(new Option(l.toUpperCase(), l));
language.value = lang;
language.onchange = () => {
  const url = new URL(location.href);
  url.searchParams.set("lang", language.value);
  location.href = url;
};
const form = $("form"),
  grid = $("grid"),
  status = $("status"),
  loadButton = $("load");
const categories = [
    "product",
    "architecture",
    "interiors",
    "games",
    "characters",
    "mechanical",
    "jewelry",
    "organic",
    "printing",
    "other",
  ],
  modes = ["show", "free", "paid"];
const options = (select, keys) =>
  keys.forEach((k) => select.add(new Option(T(k), k)));
document.querySelector('nav a[href="#catalog"]').href =
  "/market.html?lang=" + lang + "#catalog";
const shell = document.querySelector("main");
const hero = E("section", null, "hero"),
  wrap = E("div", null, "wrap");
wrap.append(E("h1", T("title")), E("p", T("intro")));
const openForm = E("button", T("publish"), "primary");
wrap.append(openForm);
hero.append(wrap);
shell.prepend(hero);
const listing = $("groups").parentElement;
listing.id = "catalog";
const filters = E("div", null, "toolbar"),
  search = E("input");
search.type = "search";
search.placeholder = T("search");
search.setAttribute("aria-label", T("search"));
const category = E("select"),
  mode = E("select");
options(category, ["cats", ...categories]);
options(mode, ["modes", ...modes]);
category.setAttribute("aria-label", T("cat"));
mode.setAttribute("aria-label", T("avail"));
filters.append(search, category, mode);
listing.prepend(filters);
options(form.elements.category, categories);
options(form.elements.mode, modes);
form.elements.mode.onchange = () => {
  const active = form.elements.mode.value === "paid";
  $("paidFields").hidden = !active;
  $("checkoutField").hidden = !active;
  form.elements.checkout.disabled = !active;
  $("paidNote").hidden = !active;
  form.elements.email.required = active;
  form.elements.price.required = active;
};
const samples = ["faceted-band", "fluted-band"].map((id, i) => ({
  id,
  title: T(i ? "flute" : "facet"),
  author: "3Day",
  description: T(i ? "fluteDesc" : "facetDesc"),
  mode: "free",
  price: 0,
  format: "obj",
  category: "jewelry",
  profile: "davit",
  builtIn: true,
}));
samples.unshift({
  id: "twist-vase",
  category: "product",
  title: ["Спиральная ваза", "Պարուրաձև ծաղկաման", "Twist vase"][n],
  description: [
    "Гранёная полая ваза с закрученным профилем.",
    "Նիստավոր սնամեջ ծաղկաման՝ ոլորված պրոֆիլով։",
    "A hollow faceted vase with a twisted profile.",
  ][n],
  author: "3Day",
  profile: "davit",
  mode: "free",
  format: "obj",
  builtIn: true,
});
for (const [id, category, title] of [
  [
    "enclosure",
    "product",
    ["Промышленный корпус", "Արդյունաբերական պատյան", "Industrial enclosure"],
  ],
  [
    "sculpture",
    "organic",
    ["Пластика формы", "Ձևի ուսումնասիրություն", "Study in form"],
  ],
  [
    "hinge",
    "mechanical",
    ["Прецизионный шарнир", "Ճշգրիտ ծխնի", "Precision hinge"],
  ],
])
  samples.push({
    id,
    category,
    title: title[n],
    author: "3Day",
    profile: "davit",
    mode: "show",
    description: "",
    format: "",
    builtIn: true,
    concept: true,
  });
let entries = [],
  group = "all",
  profile = "",
  cursor = null,
  failed = false,
  busy = false;
for (const g of ["all", "3Day", "community"]) {
  const b = E("button", T(g));
  b.onclick = () => {
    group = g;
    profile = "";
    draw();
  };
  b.dataset.group = g;
  $("groups").append(b);
}
const cover = (m) =>
  m.concept
    ? "/img/" + m.id + ".webp"
    : m.builtIn
      ? "/models/" + m.id + ".webp"
      : "/api/models/" + m.id + "/cover";
const file = (m) =>
  m.builtIn ? "/models/" + m.id + ".obj" : "/api/models/" + m.id + "/file";
const price = (m) =>
  m.mode === "paid" ? Number(m.price).toLocaleString(lang) + " ֏" : T(m.mode);
const social = communityUI({
  lang,
  T,
  E,
  cover,
  price,
  showActions,
  all: () => [...samples, ...entries],
});
const account = E("a", ["Мой кабинет", "Իմ էջը", "My account"][n]);
account.href = "/market.html?lang=" + lang + "&account=1";
document.querySelector("nav").append(account);
function show(m) {
  location.href = social.modelURL(m.id);
}
function showActions(m, actions) {
  if (m.mode === "free") {
    const a = E("a", T("download") + " " + m.format.toUpperCase(), "primary");
    a.href = file(m);
    a.download = m.title + "." + m.format;
    actions.append(a);
  }
  if (m.concept) {
    const page = E("a", T("portfolio"), "primary");
    page.href = "/" + lang + "/work/" + m.id + "/";
    actions.append(page);
  }
  if (m.builtIn && !m.concept) {
    const v = E("a", T("view"));
    v.href = "/studio.html?lang=" + lang + "&model=" + m.id;
    actions.append(v);
  }
  if (m.mode === "paid") {
    if (m.checkout) {
      const buy = E("a", T("buy"), "primary");
      buy.href = m.checkout;
      buy.target = "_blank";
      buy.rel = "noopener noreferrer";
      actions.append(buy);
    }
    const a = E("button", T("ask"), "primary");
    a.onclick = async () => {
      const res = await fetch("/api/models/" + m.id + "/contact", {
        method: "POST",
      });
      if (res.status === 401) {
        location.href =
          "/signin-with-chatgpt?return_to=" +
          encodeURIComponent(location.pathname + location.search);
        return;
      }
      if (!res.ok) {
        a.textContent = T("storage");
        return;
      }
      const data = await res.json();
      location.href =
        "mailto:" +
        encodeURIComponent(data.email) +
        "?subject=" +
        encodeURIComponent("3Day · " + m.title);
    };
    actions.append(a);
    actions.append(E("p", T("paidNote"), "info"));
  }
}
function draw() {
  grid.replaceChildren();
  document.querySelectorAll("[data-group]").forEach((b) => {
    b.classList.toggle("active", b.dataset.group === group);
    b.setAttribute("aria-pressed", String(b.dataset.group === group));
  });
  const term = search.value.trim().toLowerCase();
  const list = [...samples, ...entries].filter(
    (m) =>
      (!profile || profile === m.profile) &&
      (group === "all" || (group === "3Day" ? m.builtIn : !m.builtIn)) &&
      (category.value === "cats" || category.value === m.category) &&
      (mode.value === "modes" || mode.value === m.mode) &&
      [m.title, m.author, m.description, m.format]
        .join(" ")
        .toLowerCase()
        .includes(term),
  );
  status.textContent =
    T("found") +
    " · " +
    list.length +
    (busy ? " · " + T("loading") : "") +
    (failed ? " · " + T("storage") : "");
  $("clearAuthor").hidden = !profile;
  $("clearAuthor").textContent = T("clear");
  loadButton.hidden = !cursor && !failed;
  loadButton.disabled = busy;
  loadButton.textContent = T(failed ? "retry" : "more");
  if (!list.length) grid.append(E("p", T("no"), "empty"));
  for (const m of list) {
    const b = E("button", null, "card"),
      img = E("img");
    img.alt = m.title;
    img.loading = "lazy";
    img.src = cover(m);
    const aside = E("aside"),
      row = E("div", null, "row");
    row.append(E("b", m.title), E("span", price(m), "price"));
    aside.append(
      row,
      E("p", m.author + " · " + T(m.category), "dim"),
      E("small", m.format.toUpperCase()),
    );
    b.append(img, aside);
    b.onclick = () => show(m);
    grid.append(b);
  }
}
async function load() {
  if (busy) return;
  busy = true;
  failed = false;
  draw();
  try {
    const res = await fetch(
      "/api/models" + (cursor ? "?cursor=" + encodeURIComponent(cursor) : ""),
    );
    if (!res.ok) throw Error();
    const data = await res.json();
    entries = [
      ...new Map([...entries, ...data.models].map((m) => [m.id, m])).values(),
    ].sort((a, b) => b.date.localeCompare(a.date));
    cursor = data.next;
  } catch {
    failed = true;
  } finally {
    busy = false;
    draw();
  }
}
search.oninput = category.onchange = mode.onchange = draw;
$("clearAuthor").onclick = () => {
  profile = "";
  draw();
};
loadButton.onclick = load;
for (const close of document.querySelectorAll(".close")) {
  close.setAttribute("aria-label", T("close"));
  close.onclick = () => close.closest("dialog").close();
}
openForm.onclick = () => {
  $("result").textContent = "";
  $("uploader").showModal();
};
form.onsubmit = async (e) => {
  e.preventDefault();
  const data = new FormData(form);
  if (
    data.get("file").size > 32 * 1024 * 1024 ||
    data.get("cover").size > 3 * 1024 * 1024
  ) {
    $("result").textContent = T("size");
    return;
  }
  $("result").textContent = T("loading");
  $("submit").disabled = true;
  try {
    const res = await fetch("/api/models", { method: "POST", body: data });
    const r = await res.json();
    if (!res.ok) {
      $("result").textContent = T(
        r.error === "price" ? "fields" : labels[r.error] ? r.error : "storage",
      );
      if (res.status === 401) {
        $("sign").href =
          "/signin-with-chatgpt?return_to=" +
          encodeURIComponent(location.pathname + location.search);
        $("sign").hidden = false;
      }
      return;
    }
    entries.unshift(r);
    form.reset();
    form.elements.mode.onchange();
    $("uploader").close();
    category.value = "cats";
    mode.value = "modes";
    search.value = "";
    profile = "";
    group = "community";
    draw();
    show(r);
  } catch {
    $("result").textContent = T("storage");
  } finally {
    $("submit").disabled = false;
  }
};
async function openLanding() {
  const q = new URLSearchParams(location.search),
    id =
      q.get("model") ||
      (location.pathname.startsWith("/model/")
        ? location.pathname.split("/")[2]
        : null),
    author =
      q.get("author") ||
      (location.pathname.startsWith("/u/")
        ? location.pathname.split("/")[2]
        : null);
  if (q.has("publish")) openForm.click();
  if (!author && !id && !q.has("account")) {
    await load();
    return;
  }
  if (id) {
    const local = samples.find((m) => m.id === id);
    if (local) {
      await social.model(local);
      return;
    }
    try {
      const r = await fetch("/api/models/" + encodeURIComponent(id));
      if (r.ok) {
        await social.model(await r.json());
        return;
      }
      status.textContent = r.status === 404 ? T("no") : T("storage");
    } catch {
      status.textContent = T("storage");
    }
    return;
  }
  if (author) profile = author;
  await load();
  while (
    cursor &&
    !failed &&
    (q.has("account") ||
      author ||
      (id && ![...samples, ...entries].some((m) => m.id === id)))
  )
    await load();
  const model = id && [...samples, ...entries].find((m) => m.id === id);
  if (q.has("account")) await social.library();
  else if (author) await social.author(author);
  else if (model) await social.model(model);
  else status.textContent = T("no");
}
openLanding();
