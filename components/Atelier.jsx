"use client";
import Exhibition from "./Exhibition";
import CaseStudyDetail from "./CaseStudyDetail";
import { useState, useEffect, useRef } from "react";
import { works, pick, categories, langs } from "./data";

const icons = {
  menu: "M3 6h18M3 12h18M3 18h18",
  globe: "M3 12h18M12 3c5 4 5 14 0 18-5-4-5-14 0-18z",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm5 12 4 4",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 8a7 7 0 0 1 14 0",
  theme:
    "M12 3v3m0 12v3M4.9 4.9l2.1 2.1m10 10 2.1 2.1M3 12h3m12 0h3M4.9 19.1 7 17m10-10 2.1-2.1",
  box: "M12 2l9 5v10l-9 5-9-5V7zm0 10v10M3 7l9 5 9-5",
  chev: "m9 5 7 7-7 7",
  case: "M3 8h18v12H3zM8 8V5h8v3",
  filter: "M4 6h16M7 12h10M10 18h4",
};

function Icon({ id }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {id === "globe" && <circle cx="12" cy="12" r="9" />}
      <path d={icons[id]} />
    </svg>
  );
}

export default function Atelier({ lang = "ru", mode = "home", slug }) {
  const t = (...v) => pick(v, lang),
    p = (v) => pick(v, lang),
    base = "/" + lang + "/",
    link = (k) => base + k + "/";

  const [menuOpen, setMenuOpen] = useState(false),
    [language, setLanguage] = useState(false),
    [cat, setCat] = useState("all"),
    [theme, setTheme] = useState("dark");

  const langButton = useRef(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("3day-theme");
      if (saved === "light" || saved === "dark") {
        setTheme(saved);
        document.documentElement.dataset.theme = saved;
      }
    } catch {
      // ignore storage failure
    }
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("3day-theme", next);
    } catch {
      // ignore storage failure
    }
  }

  useEffect(() => {
    if (!language) return;
    const close = (e) => {
      if (e.key === "Escape") {
        setLanguage(false);
        langButton.current?.focus();
      }
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [language]);

  const nav = [
    [t("Проекты", "Work", "Նախագծեր"), base + "work/", mode !== "home"],
    [t("3D-модели", "3D models", "3D մոդելներ"), link("market"), false],
    [t("3D-мастерская", "Studio", "3D ստուդիա"), link("studio"), false],
    [t("Вакансии", "Jobs", "Աշխատանք"), link("jobs"), false],
    [t("Правила", "About", "Կանոններ"), link("rules"), false],
  ];

  const project = works.find((x) => x.id === slug) || works[0];
  const filteredWorks = works.filter(
    (x) => cat === "all" || x.category === cat,
  );

  const countFor = (k) =>
    k === "all" ? works.length : works.filter((x) => x.category === k).length;

  return (
    <>
      <header className="siteHeader">
        <a className="brandLockup" href={base} aria-label="3Day 3D Studio">
          <span className="brand">3Day</span>
          <span className="brandSub">3D STUDIO · DAVIT</span>
        </a>

        <nav className={menuOpen ? "opened" : ""} aria-label="Primary">
          {nav.map(([s, h, active]) => (
            <a
              key={h}
              href={h}
              aria-current={active ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
            >
              {s}
            </a>
          ))}
        </nav>

        <div className="headerTools">
          <a
            className="iconLink"
            href={link("market")}
            aria-label={t(
              "Поиск 3D-моделей",
              "Search 3D models",
              "Որոնել մոդելներ",
            )}
            title={t("Каталог моделей", "3D Catalog", "Կատալոգ")}
          >
            <Icon id="search" />
          </a>
          <a
            className="iconLink"
            href={link("market") + "?account=1"}
            aria-label={t("Мой кабинет", "My account", "Իմ էջը")}
            title={t("Мой кабинет", "Account", "Իմ էջը")}
          >
            <Icon id="user" />
          </a>
          <button
            type="button"
            className="themeCordBtn"
            onClick={toggleTheme}
            aria-pressed={theme === "light"}
            aria-label={t("Сменить тему", "Toggle theme", "Փոխել թեման")}
            title={
              theme === "dark"
                ? t("Светлая тема", "Light theme", "Լուսավոր թեմա")
                : t("Тёмная тема", "Dark theme", "Մութ թեմա")
            }
          >
            <Icon id="theme" />
          </button>

          <div className="lang">
            <button
              className="langBtn"
              ref={langButton}
              onClick={() => setLanguage(!language)}
              aria-label={t("Язык", "Language", "Լեզու")}
              aria-expanded={language}
            >
              <Icon id="globe" />
              {lang.toUpperCase()} <span>⌄</span>
            </button>
            {language && (
              <div className="langs">
                {Object.entries(langs).map(([l, s]) => (
                  <a
                    key={l}
                    href={
                      "/" +
                      l +
                      "/" +
                      (mode === "home"
                        ? ""
                        : mode === "work"
                          ? "work/"
                          : "work/" + slug + "/")
                    }
                  >
                    {s}
                  </a>
                ))}
              </div>
            )}
          </div>

          <button
            className="mobmenu"
            aria-expanded={menuOpen}
            aria-label={t("Меню", "Menu", "Ցանկ")}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Icon id="menu" />
          </button>
        </div>
      </header>

      <main>
        {mode === "home" && <Exhibition lang={lang} />}

        {mode === "work" && (
          <section id="works" className="workPage">
            <div className="workHero">
              <div>
                <div className="kicker">
                  <i />
                  {t(
                    "Избранные проекты",
                    "Selected projects",
                    "Ընտրված նախագծեր",
                  )}
                </div>
                <h1>
                  {t("Работы студии", "Selected work", "Ստուդիայի նախագծերը")}
                </h1>
                <p>
                  {t(
                    "Шесть концептуальных 3D-проектов в области механики, промдизайна, ювелирного CAD и скульптурной пластики.",
                    "Six core 3D studies spanning mechanical assemblies, industrial enclosures, fine jewelry CAD, and organic forms.",
                    "Վեց կոնցեպտուալ 3D նախագիծ՝ մեխանիկայի, արդյունաբերական դիզայնի, ոսկերչական CAD-ի և օրգանական ձևերի ոլորտներում։",
                  )}
                </p>
              </div>
              <div className="workHeroMedia">
                <img
                  src="/img/hinge.webp"
                  alt={t(
                    "Прецизионный 3D шарнир",
                    "Mechanical hinge assembly",
                    "Մեխանիկական ծխնի",
                  )}
                />
              </div>
            </div>

            <div className="filterBar">
              <div
                className="filterBoxes"
                role="group"
                aria-label={t(
                  "Фильтр по категориям",
                  "Category filters",
                  "Բաժիններ",
                )}
              >
                {Object.entries(categories).map(([k, v]) => (
                  <button
                    key={k}
                    type="button"
                    className="filterBox"
                    aria-pressed={cat === k}
                    onClick={() => setCat(k)}
                  >
                    <strong>{p(v)}</strong>
                    <span>{countFor(k)}</span>
                  </button>
                ))}
              </div>

              {cat !== "all" && (
                <div className="filterStatus">
                  <span>
                    {t("Результатов", "Filtered results", "Արդյունքներ")} (
                    {filteredWorks.length})
                  </span>
                  <button
                    type="button"
                    className="clearFilterBtn"
                    onClick={() => setCat("all")}
                  >
                    {t("Сбросить ×", "Clear filter ×", "Մաքրել ×")}
                  </button>
                </div>
              )}
            </div>

            {cat === "all" ? (
              <div className="bentoGrid">
                {filteredWorks.map((x) => (
                  <a
                    key={x.id}
                    className={"bentoCard" + (x.bentoWide ? " isWide" : "")}
                    href={base + "work/" + x.id + "/"}
                  >
                    <div className="cover">
                      <img src={"/img/" + x.image + ".webp"} alt={p(x.title)} />
                    </div>
                    <div className="bentoMeta">
                      <div className="bentoLeft">
                        <span className="bentoNum">{x.number}</span>
                        <div>
                          <div className="bentoTitle">{p(x.title)}</div>
                          <div className="bentoSub">
                            {p(categories[x.category])} · {x.year}
                          </div>
                        </div>
                      </div>
                      <span className="bentoAction">
                        {t("Кейс →", "View project →", "Բացել →")}
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              <div className="cards">
                {filteredWorks.map((x) => (
                  <a
                    key={x.id}
                    className="card"
                    href={base + "work/" + x.id + "/"}
                  >
                    <div className="cover">
                      <img src={"/img/" + x.image + ".webp"} alt={p(x.title)} />
                    </div>
                    <div className="cardfoot">
                      <div>
                        <small>
                          {x.number} / {p(categories[x.category])}
                        </small>
                        <h3>{p(x.title)}</h3>
                      </div>
                      <Icon id="chev" />
                    </div>
                  </a>
                ))}
              </div>
            )}
          </section>
        )}

        {mode === "detail" && <CaseStudyDetail lang={lang} project={project} />}

        {mode !== "detail" && (
          <div className="resourcegrid">
            <a href={link("market")}>
              <Icon id="box" />
              <h3>{t("3D-модели", "3D Models", "3D մոդելներ")}</h3>
              <p>
                {t(
                  "Каталог моделей сообщества, скачивание и публикация работ",
                  "Community catalog, downloads, and model publishing",
                  "Համայնքի աշխատանքներ և ֆայլեր",
                )}
              </p>
            </a>
            <a href={link("studio")}>
              <Icon id="filter" />
              <h3>{t("3D-мастерская", "3D Studio", "3D ստուդիա")}</h3>
              <p>
                {t(
                  "Просмотр, калибровка единиц, поворот и экспорт OBJ/STL",
                  "Inspect, calibrate units, transform, and export OBJ/STL",
                  "OBJ/STL ֆայլերի դիտում և արտահանում",
                )}
              </p>
            </a>
            <a href={link("jobs")}>
              <Icon id="case" />
              <h3>
                {t(
                  "Вакансии в Армении",
                  "Jobs in Armenia",
                  "Աշխատանք Հայաստանում",
                )}
              </h3>
              <p>
                {t(
                  "Поиск 3D и CAD вакансий, сравнение и трекер откликов",
                  "Search 3D & CAD jobs, compare roles, and track applications",
                  "Աշխատանք Հայաստանում և դիմումներ",
                )}
              </p>
            </a>
            <a href={link("market") + "?account=1"}>
              <Icon id="user" />
              <h3>{t("Мой кабинет", "My account", "Իմ էջը")}</h3>
              <p>
                {t(
                  "Личное портфолио, избранные работы и комментарии",
                  "Personal creator portfolio, saved items, and activity",
                  "Անձնական պորտֆոլիո և ընտրված մոդելներ",
                )}
              </p>
            </a>
          </div>
        )}
      </main>

      <footer className="siteFooter">
        <div className="footerMain">
          <a className="brandLockup" href={base}>
            <span className="brand">3Day</span>
            <span className="brandSub">3D DESIGNER & MARKETPLACE</span>
          </a>
          <div className="footerLinks">
            <a href={base + "work/"}>{t("Проекты", "Work", "Նախագծեր")}</a>
            <a href={link("market")}>
              {t("3D-модели", "3D Models", "3D մոդելներ")}
            </a>
            <a href={link("studio")}>
              {t("3D-мастерская", "3D Studio", "3D ստուդիա")}
            </a>
            <a href={link("jobs")}>{t("Вакансии", "Jobs", "Աշխատանք")}</a>
          </div>
        </div>
        <div className="footerBottom">
          <span>© 2026 3Day 3D Studio</span>
          <div className="footerLegal">
            <a href={link("rules") + "#privacy"}>
              {t("Конфиденциальность", "Privacy", "Գաղտնիություն")}
            </a>
            <a href={link("rules") + "#terms"}>
              {t("Условия", "Terms", "Պայմաններ")}
            </a>
            <a href={link("rules") + "#licenses"}>
              {t("Лицензии", "Licenses", "Լիցենզիաներ")}
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
