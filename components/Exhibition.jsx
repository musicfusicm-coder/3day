"use client";
import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { pick, works } from "./data";
import "./exhibition.css";
export default function Exhibition({ lang }) {
  const t = (...s) => pick(s, lang),
    market = "/" + lang + "/market/";
  const base = [
    ["fluted-band", t("Рифлёное кольцо", "Fluted band", "Ակոսավոր մատանի")],
    ["faceted-band", t("Гранёное кольцо", "Faceted band", "Նիստավոր մատանի")],
  ].map(([id, title]) => ({
    id,
    title,
    profile: "davit",
    author: "3Day",
    image: "/models/" + id + ".webp",
    obj: "/models/" + id + ".obj",
    url: market + "?model=" + id,
  }));
  const concepts = ["enclosure", "sculpture", "hinge"].map((slug) => {
    const { id, title, image } = works.find((work) => work.id === slug);
    return {
      id,
      title: pick(title, lang),
      profile: "davit",
      author: "3Day",
      image: "/img/" + image + ".webp",
      url: "/" + lang + "/work/" + id + "/",
    };
  });
  base.splice(
    0,
    0,
    {
      id: "twist-vase",
      title: t("Спиральная ваза", "Twist vase", "Պարուրաձև ծաղկաման"),
      profile: "davit",
      author: "3Day",
      image: "/models/twist-vase.webp",
      obj: "/models/twist-vase.obj",
      url: market + "?model=twist-vase",
    },
    concepts[0],
  );
  base.push(...concepts.slice(1));
  const [community, update] = useState([]),
    [selected, setSelected] = useState("fluted-band"),
    [interactive, enable] = useState(false),
    [intro, setIntro] = useState(false),
    [spinning, spin] = useState(false),
    [failed, fail] = useState(false);
  const introDecision = useRef(null),
    journey = useRef(null),
    hero = useRef(null),
    source = useRef(null);
  const items = [...community, ...base],
    picks = base.filter((model) => model.obj || model.id === "hinge"),
    current = picks.find((model) => model.id === selected) || picks[0];
  const distinct = items.filter(
    (m, i, a) => a.findIndex((x) => x.profile === m.profile) === i,
  );
  const top = [
    current,
    ...distinct.filter((x) => x.profile !== current.profile),
    ...items.filter((x) => x.id !== current.id),
  ]
    .filter((v, i, a) => a.findIndex((x) => x.id === v.id) === i)
    .slice(0, 3);
  useLayoutEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (introDecision.current === null) {
      try {
        const key = "3day-hinge-intro-v1";
        introDecision.current =
          !localStorage.getItem(key) &&
          !motion.matches &&
          !window.scrollY &&
          !window.location.hash;
        if (introDecision.current) localStorage.setItem(key, "1");
      } catch {
        introDecision.current = false;
      }
    }
    if (!introDecision.current) return;
    setIntro(true);
    const finish = () => setIntro(false);
    motion.addEventListener("change", finish);
    return () => motion.removeEventListener("change", finish);
  }, []);
  useLayoutEffect(() => {
    if (!intro) return;
    const section = journey.current;
    let frame = 0;
    function paint() {
      frame = 0;
      const bounds = section.getBoundingClientRect();
      const distance = Math.max(
        1,
        bounds.height - section.firstElementChild.offsetHeight,
      );
      const progress = Math.min(1, Math.max(0, -bounds.top / distance));
      section.style.setProperty("--zoom", String(1.24 - progress * 0.24));
      section.style.setProperty(
        "--reveal",
        String(Math.min(1, Math.max(0, (progress - 0.18) / 0.57))),
      );
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    paint();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [intro]);
  function choose(id) {
    setSelected(id);
    spin(false);
    enable(false);
    fail(false);
  }
  useEffect(() => {
    const c = new AbortController();
    fetch("/api/models", { signal: c.signal })
      .then((r) => r.json())
      .then((d) =>
        update(
          (d.models || []).map((m) => ({
            ...m,
            image: "/api/models/" + m.id + "/cover",
            url: market + "?model=" + m.id,
          })),
        ),
      )
      .catch(() => {});
    return () => c.abort();
  }, [market]);
  useEffect(() => {
    const el = source.current;
    const error = () => {
      fail(true);
      enable(false);
    };
    el.addEventListener("viewererror", error);
    return () => el.removeEventListener("viewererror", error);
  }, []);
  return (
    <>
      {interactive && <script type="module" src="/exhibit.js" async />}
      {intro && (
        <section
          className="exJourney"
          ref={journey}
          aria-label={t(
            "Механический шарнир",
            "Mechanical hinge",
            "Մեխանիկական ծխնի",
          )}
        >
          <div
            className="exScene"
            onPointerMove={(e) => {
              if (e.pointerType !== "mouse") return;
              const box = e.currentTarget.getBoundingClientRect();
              e.currentTarget.style.setProperty(
                "--pan",
                ((e.clientX - box.left) / box.width - 0.5) * 3 + "%",
              );
            }}
            onPointerLeave={(e) =>
              e.currentTarget.style.removeProperty("--pan")
            }
          >
            <div className="exFrames" aria-hidden="true">
              <img src="/img/hinge.webp" alt="" />
              <img src="/img/exploded.webp" alt="" />
            </div>
            <div className="exLegend">
              <strong>
                {t(
                  "Механический шарнир",
                  "Mechanical hinge",
                  "Մեխանիկական ծխնի",
                )}
              </strong>
              <span>
                {t(
                  "Прокрутите, чтобы разобрать",
                  "Scroll to take it apart",
                  "Ոլորեք՝ մասերը տեսնելու համար",
                )}
              </span>
            </div>
            <button
              className="exSkip"
              onClick={() => {
                hero.current.focus({ preventScroll: true });
                hero.current.scrollIntoView({ behavior: "instant" });
              }}
            >
              {t("Пропустить", "Skip intro", "Բաց թողնել")}
            </button>
          </div>
        </section>
      )}
      <section className="exHero" ref={hero} tabIndex={-1}>
        <div className="exCopy">
          <div className="kicker">
            <i />
            {t("Галерея 3Day", "3Day gallery", "3Day պատկերասրահ")}
          </div>
          <h1>
            {t("Маркетплейс", "Marketplace for", "Հարթակ՝")}{" "}
            <em>{t("3D-моделей", "3D models", "3D մոդելների համար")}</em>
          </h1>
          <p>
            {t(
              "Найдите модель для игры, интерьера или производства. Создайте портфолио и продавайте свои работы.",
              "Find models for games, interiors and manufacturing. Build a portfolio and sell your work.",
              "Գտեք մոդելներ խաղերի, ինտերիերի և արտադրության համար։ Ստեղծեք պորտֆոլիո և վաճառեք ձեր աշխատանքները։",
            )}
          </p>
          <div className="buttons">
            <a className="primary" href={market}>
              {t("Смотреть модели", "Browse models", "Դիտել մոդելները")}
            </a>
            <a className="secondary" href={market + "?publish=1"}>
              {t("Создать портфолио", "Create portfolio", "Ստեղծել պորտֆոլիո")}
            </a>
          </div>
        </div>
        <div className="exRight">
          <div
            ref={source}
            className="exStage"
            onPointerEnter={(e) => {
              if (current.obj && !failed && e.pointerType === "mouse")
                enable(true);
            }}
            onPointerDown={() => {
              if (current.obj && !failed) enable(true);
            }}
          >
            <img draggable="false" src={current.image} alt={current.title} />
            {interactive && current.obj && !failed && (
              <ring-exhibit
                key={current.id}
                data-src={current.obj}
                data-spin={spinning}
                aria-label={current.title}
              />
            )}
          </div>
          {current.obj && !failed && (
            <div className="exDial">
              <span>
                {t(
                  "Тяните для поворота · колесо для масштаба",
                  "Drag to rotate · scroll to zoom",
                  "Քաշեք՝ պտտելու, ոլորեք՝ մոտեցնելու համար",
                )}
              </span>
              <button
                aria-pressed={spinning}
                onClick={() => {
                  enable(true);
                  spin(!spinning);
                }}
              >
                {t("Автовращение", "Auto-rotate", "Ինքնապտույտ")}
              </button>
              <button
                onClick={() => {
                  spin(false);
                  source.current.querySelector("ring-exhibit")?.resetView?.();
                }}
              >
                {t("Сбросить", "Reset", "Վերակայել")}
              </button>
            </div>
          )}
          {failed && (
            <p role="status">
              {t(
                "Доступно фото модели",
                "Model photo available",
                "Հասանելի է մոդելի նկարը",
              )}
            </p>
          )}
          <div className="exCaption">
            <div>
              <a className="exName" href={current.url}>
                {current.title}
              </a>
              <a
                className="exAuthor"
                href={"/u/" + current.profile + "?lang=" + lang}
              >
                {current.author}
              </a>
            </div>
            <div className="exThumbs">
              {picks.map((m) => (
                <button
                  key={m.id}
                  aria-pressed={selected === m.id}
                  aria-label={m.title}
                  onClick={() => choose(m.id)}
                >
                  <img src={m.image} alt="" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className="exCollection">
        <div className="sectionHead">
          <h2>
            {t("Избранные модели", "Featured models", "Ընտրված մոդելներ")}
          </h2>
          <a className="textlink" href={market}>
            {t("В каталог", "Catalog", "Կատալոգ")}
          </a>
        </div>
        <div className="cards">
          {top.map((m) => (
            <a key={m.id} className="card" href={m.url}>
              <div className="cover">
                <img src={m.image} alt={m.title} />
              </div>
              <div className="cardfoot">
                <div>
                  <small>{m.author}</small>
                  <h3>{m.title}</h3>
                </div>
              </div>
            </a>
          ))}
        </div>
      </section>
      <section className="exAuthors">
        <h2>{t("Авторы", "Creators", "Հեղինակներ")}</h2>
        {distinct.slice(0, 6).map((m) => (
          <a
            className="authorRow"
            key={m.profile}
            href={"/u/" + m.profile + "?lang=" + lang}
          >
            <strong>{m.author}</strong>
            <div>
              {items
                .filter((x) => x.profile === m.profile)
                .slice(0, 3)
                .map((x) => (
                  <img key={x.id} src={x.image} alt={x.title} />
                ))}
            </div>
          </a>
        ))}
        <a className="secondary" href={market + "?publish=1"}>
          {t(
            "Создать своё портфолио",
            "Create your portfolio",
            "Ստեղծել իմ պորտֆոլիոն",
          )}
        </a>
      </section>
    </>
  );
}
