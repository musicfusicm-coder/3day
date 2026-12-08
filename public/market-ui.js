import { demoCatalog, modelCover } from "/demo-models.js";
import { createQuickView } from "/market-preview.js";
import { readAPI } from "/api-read.js";
import { activeLocale, locales, localeURL } from "/i18n.js";
import { communityUI } from "/community-ui.js";
const labels = {
  license: ["Лицензия", "License", "Լիցենզիա"],
  chooseLicense: ["Выберите лицензию", "Select a license", "Ընտրեք լիցենզիա"],
  personal: ["Личное использование", "Personal use", "Անձնական օգտագործում"],
  commercial: [
    "Коммерческое использование готовых изделий",
    "Commercial use of finished products",
    "Պատրաստի արտադրանքի առևտրային օգտագործում",
  ],
  rights: [
    "У меня есть права на публикацию и выдачу выбранной лицензии",
    "I have the rights to publish and grant this license",
    "Ես իրավունք ունեմ հրապարակելու և տրամադրելու ընտրված լիցենզիան",
  ],
  rules: ["Правила и лицензии", "Rules and licenses", "Կանոններ և լիցենզիաներ"],
  rightsRequired: [
    "Подтвердите права и выберите лицензию",
    "Confirm your rights and choose a license",
    "Հաստատեք իրավունքները և ընտրեք լիցենզիա",
  ],
  legacyLicense: [
    "Лицензию уточните у автора",
    "Ask the author about licensing",
    "Լիցենզիան ճշտեք հեղինակից",
  ],
  quickView: ["Быстрый просмотр", "Quick view", "Արագ դիտում"],
  fullDetail: ["На страницу модели", "View model details", "Բացել մոդելի էջը"],
  resetView: ["Сбросить ракурс", "Reset view", "Վերականգնել տեսքը"],
  wireView: ["Сетка", "Wireframe", "Ցանց"],
  backCover: ["Обложка", "Cover", "Շապիկ"],
  orbitHelp: [
    "Вращайте мышью. Колесо меняет масштаб.",
    "Drag to rotate. Scroll to zoom.",
    "Քաշեք՝ պտտելու համար։ Մկնիկի անիվով փոխեք մասշտաբը։",
  ],
  previewError: [
    "3D-просмотр недоступен. Можно посмотреть обложку.",
    "3D preview is unavailable. The cover is still available.",
    "3D դիտումը հասանելի չէ։ Կարող եք դիտել շապիկը։",
  ],
  official: [
    "Официальные аккаунты",
    "Official accounts",
    "Պաշտոնական հաշիվներ",
  ],
  contactLimit: [
    "Лимит контактов. Попробуйте позже.",
    "Contact limit reached. Try again later.",
    "Հարցումների սահմանաչափը սպառվել է։ Փորձեք ավելի ուշ։",
  ],
  quota: [
    "Достигнут лимит публикаций",
    "Upload limit reached",
    "Հրապարակումների սահմանաչափը սպառվել է",
  ],
  reserved: [
    "Выберите другое имя автора",
    "Choose another author name",
    "Ընտրեք այլ հեղինակային անուն",
  ],
  product: ["Предметный дизайн", "Product design", "Առարկայական դիզայն"],
  architecture: ["Архитектура", "Architecture", "Ճարտարապետություն"],
  interiors: [
    "Интерьеры и мебель",
    "Interiors and furniture",
    "Ինտերիեր և կահույք",
  ],
  games: ["Игровые ассеты", "Game assets", "Խաղային ռեսուրսներ"],
  characters: ["Персонажи", "Characters", "Կերպարներ"],
  printing: ["3D-печать", "3D printing", "3D տպագրություն"],
  checkout: [
    "Ссылка для покупки · Gumroad, Payhip или Lemon Squeezy (по желанию)",
    "Checkout link · Gumroad, Payhip or Lemon Squeezy (optional)",
    "Գնման հղում · Gumroad, Payhip կամ Lemon Squeezy (ըստ ցանկության)",
  ],
  buy: ["Купить у автора", "Buy from creator", "Գնել հեղինակից"],
  checkoutInvalid: [
    "Введите ссылку HTTPS на товар в Gumroad, Payhip или Lemon Squeezy.",
    "Enter an HTTPS product link on Gumroad, Payhip or Lemon Squeezy.",
    "Նշիր Gumroad, Payhip կամ Lemon Squeezy ապրանքի HTTPS հղումը։",
  ],
  title: ["3D-модели", "3D models", "3D մոդելներ"],
  portfolio: ["Портфолио", "Portfolio", "Պորտֆոլիո"],
  tools: ["Мастерская", "Studio", "Արհեստանոց"],
  intro: [
    "Работы студии 3Day и независимых авторов. Выбирай модель, изучай геометрию или публикуй свой проект.",
    "Explore models by 3Day and independent creators. Inspect a design or publish your own project.",
    "3Day-ի և անկախ հեղինակների աշխատանքները։ Ընտրիր մոդել, ուսումնասիրիր կառուցվածքը կամ հրապարակիր քո նախագիծը։",
  ],
  publish: ["Опубликовать модель", "Publish a model", "Հրապարակել մոդել"],
  search: [
    "Найти модель или автора",
    "Search models or authors",
    "Որոնել մոդել կամ հեղինակ",
  ],
  cat: ["Категория", "Category", "Բաժին"],
  avail: ["Доступ", "Access", "Հասանելիություն"],
  cats: ["Все категории", "All categories", "Բոլոր բաժինները"],
  modes: ["Любой доступ", "All access types", "Բոլոր տարբերակները"],
  all: ["Все модели", "All models", "Բոլոր մոդելները"],
  community: ["Сообщество", "Community", "Համայնք"],
  jewelry: ["Украшения", "Jewelry", "Զարդեր"],
  mechanical: ["Механика", "Mechanical", "Մեխանիկա"],
  organic: ["Органика", "Organic", "Օրգանական"],
  other: ["Другое", "Other", "Այլ"],
  free: ["Бесплатно", "Free", "Անվճար"],
  show: ["Только просмотр", "Showcase", "Միայն դիտում"],
  paid: ["Продажа", "For sale", "Վաճառք"],
  more: ["Загрузить ещё", "Load more", "Բեռնել ավելին"],
  modelFile: [
    "Файл модели · OBJ, STL, GLB, 3DM, STEP, PLY, FBX, BLEND, 3MF · до 32 МБ",
    "Model file · OBJ, STL, GLB, 3DM, STEP, PLY, FBX, BLEND, 3MF · up to 32 MB",
    "Մոդելի ֆայլ · OBJ, STL, GLB, 3DM, STEP, PLY, FBX, BLEND, 3MF · մինչև 32 ՄԲ",
  ],
  photo: [
    "Обложка · JPG или PNG · до 3 МБ",
    "Cover · JPG or PNG · up to 3 MB",
    "Շապիկ · JPG կամ PNG · մինչև 3 ՄԲ",
  ],
  visibility: [
    "Обложку и имя автора увидят посетители каталога. Исходный файл доступен для скачивания только в бесплатном режиме.",
    "Visitors can see your cover and display name. Source files are downloadable for free listings only.",
    "Կատալոգում երևում են շապիկը և հեղինակի անունը։ Սկզբնաղբյուր ֆայլը ներբեռնելի է միայն անվճար ռեժիմում։",
  ],
  name: ["Название работы", "Model title", "Անվանում"],
  author: ["Имя автора", "Author name", "Հեղինակի անուն"],
  desc: [
    "Описание и размеры",
    "Description and dimensions",
    "Նկարագրություն և չափսեր",
  ],
  price: ["Цена в драмах (AMD)", "Price in AMD", "Գին դրամով (AMD)"],
  email: [
    "Публичный email для запросов",
    "Public email for inquiries",
    "Հանրային էլ․ հասցե հարցումների համար",
  ],
  paidNote: [
    "Покупку и передачу файла оформляет автор через свою страницу продажи или по email.",
    "The creator handles payment and file delivery through their checkout page or by email.",
    "Հեղինակը կազմակերպում է վճարումը և ֆայլի տրամադրումը վաճառքի իր էջով կամ էլ․ փոստով։",
  ],
  sign: ["Войти через ChatGPT", "Sign in with ChatGPT", "Մուտք ChatGPT-ով"],
  download: ["Скачать", "Download", "Ներբեռնել"],
  view: ["Открыть в 3D", "Open in 3D", "Բացել 3D դիտիչում"],
  ask: ["Связаться с продавцом", "Contact seller", "Կապվել վաճառողի հետ"],
  close: ["Закрыть", "Close", "Փակել"],
  found: ["Моделей", "Models", "Մոդելներ"],
  no: [
    "По заданным фильтрам моделей пока нет.",
    "No models match these filters.",
    "Ընտրված որոնմամբ մոդելներ չկան։",
  ],
  auth: [
    "Для публикации войди в аккаунт.",
    "Sign in to publish.",
    "Հրապարակելու համար մուտք գործիր։",
  ],
  loading: ["Загрузка…", "Loading…", "Բեռնում…"],
  storage: [
    "Каталог сообщества временно недоступен.",
    "Community catalog temporarily unavailable.",
    "Համայնքի կատալոգը ժամանակավորապես անհասանելի է։",
  ],
  retry: ["Повторить", "Retry", "Կրկնել"],
  fields: [
    "Проверь поля и формат файла.",
    "Check your fields and file format.",
    "Ստուգիր դաշտերը և ֆայլի ձևաչափը։",
  ],
  cover: [
    "Выбери обложку JPG или PNG.",
    "Choose a JPG or PNG cover.",
    "Ընտրիր JPG կամ PNG շապիկ։",
  ],
  size: [
    "Файл превышает указанный размер.",
    "The file exceeds the indicated size.",
    "Ֆայլը գերազանցում է նշված չափը։",
  ],
  clear: ["Сбросить автора", "Clear author", "Մաքրել հեղինակին"],
  jobsNav: ["Вакансии", "Jobs", "Աշխատանք"],
  openInStudio: [
    "Открыть в 3D-студии",
    "Open in 3D Studio",
    "Բացել 3D Ստուդիայում",
  ],
  resetFilters: ["Сбросить фильтры", "Reset filters", "Մաքրել ֆիլտրերը"],
  signInPrompt: [
    "Войдите, чтобы сохранять работы, оставлять вопросы и публиковать модели.",
    "Sign in to save works, ask questions, or publish models.",
    "Մուտք գործեք՝ աշխատանքները պահելու, հարցեր տալու կամ հրապարակելու համար։",
  ],
};
const lang = activeLocale(),
  n = locales.indexOf(lang);
const T = (k) => labels[k]?.[n] || k,
  $ = (id) => document.getElementById(id),
  E = (tag, txt, cl) => {
    const e = document.createElement(tag);
    if (txt !== null && txt !== undefined) e.textContent = txt;
    if (cl) e.className = cl;
    return e;
  };
document.querySelectorAll("[data-prerender]").forEach((el) => el.remove());
document.documentElement.lang = lang;
if (!document.getElementById("detailIntro"))
  document.title = T("title") + " — 3Day";
document
  .querySelectorAll("[data-t]")
  .forEach((el) => (el.textContent = T(el.dataset.t)));
$("brand").href = "/" + lang + "/";
$("work").href = "/" + lang + "/work/";
if ($("jobs")) $("jobs").href = "/" + lang + "/jobs/";
$("studio").href = "/" + lang + "/studio/";
const language = $("language");

language.value = lang;
language.onchange = () => {
  const url = new URL(location.href);
  if (!/^\/(model|u)\//.test(url.pathname)) {
    location.href = localeURL("market", language.value, url);
    return;
  }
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
document
  .querySelectorAll(".rules-link")
  .forEach((a) => (a.href = "/" + lang + "/rules/"));
document.querySelector('nav a[data-t="title"]').href =
  "/" + lang + "/market/" + "#catalog";
const shell = document.querySelector("main");
const hero = E("section", null, "hero"),
  wrap = E("div", null, "wrap");
wrap.append(E("h1", T("title")), E("p", T("intro")));
const openForm = E("button", T("publish"), "primary");
wrap.append(openForm);
hero.append(wrap);
if (!document.getElementById("detailIntro")) shell.prepend(hero);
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
const samples = demoCatalog(lang);
let entries = [],
  group = "all",
  profile = "",
  cursor = null,
  failed = false,
  busy = false,
  signedIn = null;
for (const g of ["all", "official", "community"]) {
  const b = E("button", T(g));
  b.onclick = () => {
    group = g;
    profile = "";
    refresh();
  };
  b.dataset.group = g;
  $("groups").append(b);
}
const cover = modelCover;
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
const account = E("a", ["Мой кабинет", "My account", "Իմ էջը"][n]);
account.href = "/" + lang + "/market/?account=1";
document.querySelector("nav").append(account);
function show(m) {
  location.href = social.modelURL(m.id);
}
const quickView = createQuickView({
  document,
  T,
  cover,
  file,
  price,
  social,
  showActions,
});
function showActions(m, actions, inPreview = false) {
  const licenseLink = E(
    "a",
    T("license") +
      " · " +
      (m.license === "cc-by-4"
        ? "CC BY 4.0"
        : T(
            ["personal", "commercial"].includes(m.license)
              ? m.license
              : "legacyLicense",
          )),
  );
  licenseLink.className = "modelLicense";
  licenseLink.href = "/" + lang + "/rules/#licenses";
  actions.append(licenseLink);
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
  if (m.builtIn && !m.concept && !inPreview) {
    const v = E("a", T("view"));
    v.href = "/" + lang + "/studio/?model=" + m.id;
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
        a.textContent = T(res.status === 429 ? "contactLimit" : "storage");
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
      (group === "all" || (group === "official" ? m.official : !m.official)) &&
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
  if (!list.length) {
    const emptyBox = E("div", null, "emptyBox");
    emptyBox.append(E("p", T("no"), "empty"));
    const hasFilters =
      Boolean(search.value.trim()) ||
      category.value !== "cats" ||
      mode.value !== "modes" ||
      Boolean(profile) ||
      group !== "all";
    if (hasFilters) {
      const resetBtn = E("button", T("resetFilters"));
      resetBtn.type = "button";
      resetBtn.onclick = () => {
        search.value = "";
        category.value = "cats";
        mode.value = "modes";
        profile = "";
        group = "all";
        refresh();
      };
      emptyBox.append(resetBtn);
    }
    grid.append(emptyBox);
  }
  for (const m of list) {
    const b = E("a", null, "card"),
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
    const visual = E("span", null, "card-visual");
    visual.append(img, E("span", T("quickView"), "quick-hint"));
    b.href = social.modelURL(m.id);
    b.dataset.model = m.id;
    b.append(visual, aside);
    b.onclick = (event) => {
      if (
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey ||
        !window.matchMedia("(min-width: 960px)").matches
      )
        return;
      if (quickView.open(m, b)) event.preventDefault();
    };
    grid.append(b);
  }
}
let generation = 0;
async function load() {
  const version = generation;
  if (busy) return;
  busy = true;
  failed = false;
  draw();
  try {
    const query = new URLSearchParams();
    if (group !== "all") query.set("group", group);
    if (cursor) query.set("cursor", cursor);
    if (profile) query.set("author", profile);
    if (category.value !== "cats") query.set("category", category.value);
    if (mode.value !== "modes") query.set("mode", mode.value);
    if (search.value.trim()) query.set("q", search.value.trim());
    const res = await readAPI("/api/models?" + query);
    if (!res.ok) throw Error();
    const data = await res.json();
    if (version !== generation) return;
    if (typeof data.signedIn === "boolean") signedIn = data.signedIn;
    entries = [
      ...new Map([...entries, ...data.models].map((m) => [m.id, m])).values(),
    ].sort((a, b) => b.date.localeCompare(a.date));
    cursor = data.next;
  } catch {
    if (version === generation) failed = true;
  } finally {
    if (version === generation) {
      busy = false;
      draw();
    }
  }
}
let timer;
function refresh() {
  clearTimeout(timer);
  generation++;
  entries = [];
  cursor = null;
  busy = false;
  failed = false;
  draw();
  timer = setTimeout(load, 180);
}
search.oninput = category.onchange = mode.onchange = refresh;
$("clearAuthor").onclick = () => {
  profile = "";
  refresh();
};
loadButton.onclick = load;
for (const close of document.querySelectorAll(".close")) {
  close.setAttribute("aria-label", T("close"));
  close.onclick = () => close.closest("dialog").close();
}
async function syncUploadAuthBanner() {
  const banner = $("authBanner");
  const signTop = $("signTop");
  if (!banner || !signTop) return;
  const signUrl =
    "/signin-with-chatgpt?return_to=" +
    encodeURIComponent(location.pathname + location.search);
  signTop.href = signUrl;
  if (signedIn === null) {
    try {
      const r = await readAPI("/api/session");
      if (r.ok) signedIn = Boolean((await r.json()).signedIn);
    } catch {
      // ignore session check failure
    }
  }
  banner.hidden = signedIn !== false;
}
openForm.onclick = () => {
  $("result").textContent = "";
  $("sign").hidden = true;
  $("uploader").showModal();
  void syncUploadAuthBanner();
};
form.onsubmit = async (e) => {
  e.preventDefault();
  const data = new FormData(form);
  if (!form.elements.license.value || !form.elements.rights.checked) {
    $("result").textContent = T("rightsRequired");
    return;
  }
  const coverFile = data.get("cover");
  if (coverFile && !["image/jpeg", "image/png"].includes(coverFile.type)) {
    $("result").textContent = T("cover");
    return;
  }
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
function detailFailure(message) {
  status.textContent = message;
  document.getElementById("detailIntro")?.append(status);
}
async function openLanding() {
  const q = new URLSearchParams(location.search),
    path = location.pathname.split("/"),
    detail = path[1] === "model" || path[1] === "u",
    id = detail ? path[1] === "model" && path[2] : q.get("model"),
    author = detail ? path[1] === "u" && path[2] : q.get("author");
  if (!detail && q.has("publish")) openForm.click();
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
      const r = await readAPI("/api/models/" + encodeURIComponent(id));
      if (r.ok) {
        await social.model(await r.json());
        return;
      }
      detailFailure(r.status === 404 ? T("no") : T("storage"));
    } catch {
      detailFailure(T("storage"));
    }
    return;
  }
  if (!detail && q.has("account")) {
    await social.library();
    return;
  }
  profile = author;
  do {
    await load();
  } while (cursor && !failed);
  if (!failed) await social.author(author);
  else detailFailure(T("storage"));
}
openLanding();
