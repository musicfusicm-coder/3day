"use client";
import Exhibition from "./Exhibition";
import { useState, useEffect, useRef } from "react";
import { works, pick, categories, langs } from "./data";
const icons = {
  menu: "M3 6h18M3 12h18M3 18h18",
  globe: "M3 12h18M12 3c5 4 5 14 0 18-5-4-5-14 0-18z",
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
    [shot, setShot] = useState(0);
  const langButton = useRef(null);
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
    [t("Портфолио", "Portfolio", "Պորտֆոլիո"), base + "work/"],
    [t("3D-модели", "3D models", "3D մոդելներ"), link("market")],
    [t("Вакансии", "Jobs", "Աշխատանք"), link("jobs")],
    [t("Инструменты", "Tools", "Գործիքներ"), link("studio")],
  ];
  const project = works.find((x) => x.id === slug) || works[0],
    shots =
      project.id === "hinge"
        ? ["hinge", "wireframe", "exploded"]
        : [project.image];
  return (
    <>
      <header>
        <a className="brand" href={base} aria-label="3Day">
          3Day
        </a>
        <nav className={menuOpen ? "opened" : ""}>
          {nav.map(([s, h]) => (
            <a key={h} href={h}>
              {s}
            </a>
          ))}
        </nav>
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
      </header>
      <main>
        {mode === "home" && <Exhibition lang={lang} />}
        {mode !== "detail" ? (
          <>
            {mode === "work" && (
              <section id="works" className="workSection">
                <div className="sectionTop">
                  <div className="kicker">
                    <i />
                    {t(
                      "КОЛЛЕКЦИЯ СТУДИИ",
                      "STUDIO COLLECTION",
                      "ՍՏՈՒԴԻԱՅԻ ՀԱՎԱՔԱԾՈՒ",
                    )}
                  </div>
                  <small>
                    {t("Концепты", "Concepts", "Կոնցեպտներ")} / 2026
                  </small>
                </div>
                <div className="sectionHead">
                  <h2>{nav[0][0]}</h2>
                </div>
                <div className="chips">
                  {Object.entries(categories).map(([k, v]) => (
                    <button
                      aria-pressed={cat === k}
                      key={k}
                      onClick={() => setCat(k)}
                    >
                      {p(v)}
                    </button>
                  ))}
                </div>
                <div className="cards">
                  {works
                    .filter((x) => cat === "all" || x.category === cat)
                    .map((x) => (
                      <a
                        key={x.id}
                        className="card"
                        href={base + "work/" + x.id + "/"}
                      >
                        <div className="cover">
                          <img
                            src={"/img/" + x.image + ".webp"}
                            alt={p(x.title)}
                          />
                          <div className="idx">/ {x.number}</div>
                        </div>
                        <div className="cardfoot">
                          <div>
                            <small>{p(categories[x.category])}</small>
                            <h3>{p(x.title)}</h3>
                          </div>
                          <Icon id="chev" />
                        </div>
                      </a>
                    ))}
                </div>
              </section>
            )}
            <div className="resourcegrid">
              {nav.slice(1).map(([s, h], i) => (
                <a key={h} href={h}>
                  <Icon id={["box", "case", "filter"][i]} />
                  <h3>{s}</h3>
                  <p>
                    {
                      [
                        t(
                          "Работы сообщества и файлы моделей",
                          "Community work and model files",
                          "Համայնքի աշխատանքներ և ֆայլեր",
                        ),
                        t(
                          "Поиск работы в Армении и трекер откликов",
                          "Jobs in Armenia and application tracking",
                          "Աշխատանք Հայաստանում և դիմումներ",
                        ),
                        t(
                          "Просмотр, трансформация и экспорт OBJ/STL",
                          "Inspect, transform and export OBJ/STL files",
                          "OBJ/STL ֆայլերի դիտում և արտահանում",
                        ),
                      ][i]
                    }
                  </p>
                </a>
              ))}
            </div>
          </>
        ) : (
          <section className="detail">
            <a className="textlink" href={base + "work/"}>
              ‹ {nav[0][0]}
            </a>
            <div className="detailgrid">
              <div>
                <div className="kicker">
                  <i />
                  {p(categories[project.category])}
                </div>
                <h1>{p(project.title)}</h1>
                <p>{p(project.description)}</p>
                <a className="secondary" href={link("studio")}>
                  {t(
                    "Открыть 3D-инструменты",
                    "Open 3D tools",
                    "Բացել 3D գործիքները",
                  )}
                </a>
              </div>
              <div>
                <img
                  className="detailimg"
                  src={"/img/" + shots[shot] + ".webp"}
                  alt={p(project.title)}
                />
                <div className="chips">
                  {shots.map((s, i) => (
                    <button
                      key={s}
                      aria-pressed={shot === i}
                      onClick={() => setShot(i)}
                    >
                      {
                        [
                          t("Рендер", "Render", "Ռենդեր"),
                          t("Сетка", "Wireframe", "Ցանց"),
                          t("Сборка", "Assembly", "Կառուցվածք"),
                        ][i]
                      }
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
      <footer>
        <a className="brand" href={base}>
          3Day
        </a>
        <a href={link("rules")}>
          {t("Правила и контакты", "Rules and contact", "Կանոններ և կապ")}
        </a>
        <small>© 2026 3Day 3D Studio</small>
        <a href={link("jobs")}>{nav[2][0]}</a>
      </footer>
    </>
  );
}
