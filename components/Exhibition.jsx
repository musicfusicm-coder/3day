"use client";
import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { pick, works, categories } from "./data";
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
    formats: "STL / OBJ / 3DM",
    priceLabel: t("Бесплатно", "Free", "Անվճար"),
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
      formats: "STL / OBJ / 3DM",
      priceLabel: t("Концепт", "Concept", "Կոնցեպտ"),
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
      formats: "OBJ / STL",
      priceLabel: t("Бесплатно", "Free", "Անվճար"),
      url: market + "?model=twist-vase",
    },
    concepts[0],
  );
  base.push(...concepts.slice(1));

  const [community, update] = useState([]),
    [selected, setSelected] = useState("fluted-band"),
    [interactive, enable] = useState(false),
    [intro, setIntro] = useState(false),
    [storyStep, setStoryStep] = useState(0),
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

  const featuredIds = ["hinge", "enclosure", "sculpture", "ring"];
  const featuredWorks = featuredIds
    .map((id) => works.find((w) => w.id === id))
    .filter(Boolean);

  const capabilities = [
    {
      num: "01",
      title: t("3D-моделирование", "3D Modeling", "3D մոդելավորում"),
      desc: t(
        "Точные модели для дизайна, презентации и производства.",
        "High-quality models for design, presentation, and production.",
        "Ճշգրիտ մոդելներ դիզայնի, ներկայացման և արտադրության համար։",
      ),
      href: "/" + lang + "/studio/",
    },
    {
      num: "02",
      title: t("Ювелирный CAD", "Jewelry CAD", "Ոսկերչական CAD"),
      desc: t(
        "Детализированные носимые изделия под литьё и печать.",
        "Detailed and wearable designs engineered for fine casting.",
        "Մանրամասն զարդեր՝ ձուլման և 3D տպագրության համար։",
      ),
      href: market + "?category=jewelry",
    },
    {
      num: "03",
      title: t("Промдизайн", "Product Design", "Արդյունաբերական դիզայն"),
      desc: t(
        "Функциональные и эстетичные корпуса и устройства.",
        "Functional and aesthetic digital geometry for real products.",
        "Ֆունկցիոնալ և էսթետիկ լուծումներ իրական արտադրանքների համար։",
      ),
      href: "/" + lang + "/work/",
    },
    {
      num: "04",
      title: t("Механика", "Mechanical Design", "Մեխանիկական դիզայն"),
      desc: t(
        "Сборочные узлы, шарниры и механизмы с взрыв-схемой.",
        "Precise assemblies, fasteners, and articulated mechanisms.",
        "Ճշգրիտ հավաքական հանգույցներ և մեխանիզմներ։",
      ),
      href: "/" + lang + "/work/hinge/",
    },
    {
      num: "05",
      title: t("Ремонт сетки", "Mesh Repair", "Ցանցի շտկում"),
      desc: t(
        "Чистая замкнутая геометрия, готовая к экспорту в STL/GLB.",
        "Clean manifold geometry optimized for manufacturing workflows.",
        "Մաքուր երկրաչափություն՝ արտադրության և արտահանման համար։",
      ),
      href: "/" + lang + "/studio/",
    },
    {
      num: "06",
      title: t(
        "Подготовка к печати",
        "3D Print Preparation",
        "Տպագրության պատրաստում",
      ),
      desc: t(
        "Выбор единиц (мм/см/дюймы), масштаб, поворот и габариты.",
        "Print-ready scaling, orientation, unit calibration, and bounds.",
        "Մասշտաբի, պտույտի և չափսերի ստուգում տպագրությունից առաջ։",
      ),
      href: "/" + lang + "/studio/",
    },
  ];

  const storyboardCopy = [
    {
      num: "01",
      pct: "00%",
      tag: t("Раскадровка", "Scroll Storyboard", "Սցենար"),
      heading: t(
        "3D-модели для дизайна, презентации и производства.",
        "Digital models built for design, presentation and production.",
        "3D մոդելներ՝ դիզայնի, ներկայացման և արտադրության համար։",
      ),
      sub: t(
        "Прокручивайте, чтобы исследовать геометрию шарнира.",
        "Scroll down to examine the mechanical assembly step by step.",
        "Ոլորեք՝ մեխանիկական ծխնիի կառուցվածքը դիտելու համար։",
      ),
    },
    {
      num: "02",
      pct: "25%",
      tag: t("Ракурс", "Rotation", "Պտույտ"),
      heading: t("Форма в движении.", "Form in motion.", "Ձևը շարժման մեջ։"),
      sub: t(
        "Внимательный взгляд на инженерную эстетику и пропорции.",
        "A closer look at engineered proportions and chamfer precision.",
        "Ինժեներական համամասնությունների և դետալների մանրամասն դիտում։",
      ),
    },
    {
      num: "03",
      pct: "50%",
      tag: t("Детализация", "Detail", "Մանրամասն"),
      heading: t(
        "Инженерная эстетика.",
        "Engineered aesthetics.",
        "Ինժեներական էսթետիկա։",
      ),
      sub: t(
        "Сетка, фаски и посадочные узлы выверены для производства.",
        "Clean mesh flow and tolerances prepared for visualisation and milling.",
        "Մաքուր ցանց և ճշգրիտ հանգույցներ՝ պատրաստ արտադրության համար։",
      ),
    },
    {
      num: "04",
      pct: "75%",
      tag: t("Взрыв-схема", "Explode", "Բացված տեսք"),
      heading: t(
        "Идея обретает форму.",
        "Ideas take shape.",
        "Գաղափարը ստանում է ձև։",
      ),
      sub: t(
        "От единой сборки к разнесённым компонентам.",
        "From solid concept to exploded component parts.",
        "Ամբողջական մոդելից դեպի առանձին բաղադրիչ մասեր։",
      ),
    },
  ];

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
      section.style.setProperty("--zoom", String(1.18 - progress * 0.18));
      const wire =
        progress > 0.25 && progress < 0.72
          ? Math.sin(((progress - 0.25) / 0.47) * Math.PI)
          : 0;
      section.style.setProperty("--wire", String(wire.toFixed(3)));
      section.style.setProperty(
        "--reveal",
        String(Math.min(1, Math.max(0, (progress - 0.42) / 0.48))),
      );
      const stepIdx =
        progress < 0.24 ? 0 : progress < 0.5 ? 1 : progress < 0.75 ? 2 : 3;
      setStoryStep(stepIdx);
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

  useEffect(() => {
    if (!intro) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        hero.current?.focus({ preventScroll: true });
        hero.current?.scrollIntoView({ behavior: "instant" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [intro]);

  function choose(id) {
    setSelected(id);
    spin(false);
    enable(false);
    fail(false);
  }

  const activeIdx = Math.max(
    0,
    picks.findIndex((m) => m.id === current.id),
  );
  function stepPick(delta) {
    const next = picks[(activeIdx + delta + picks.length) % picks.length];
    if (next) choose(next.id);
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
            formats: (m.format || "OBJ / STL").toUpperCase(),
            priceLabel:
              m.mode === "paid" && m.price
                ? m.price + " ֏"
                : m.mode === "show"
                  ? t("Просмотр", "Showcase", "Դիտում")
                  : t("Бесплатно", "Free", "Անվճար"),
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

  const currentStory = storyboardCopy[storyStep] || storyboardCopy[0];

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
              <img className="exFrameBase" src="/img/hinge.webp" alt="" />
              <img className="exFrameWire" src="/img/wireframe.webp" alt="" />
              <img
                className="exFrameExploded"
                src="/img/exploded.webp"
                alt=""
              />
            </div>

            <div className="exRailLeft" aria-hidden="true">
              {storyboardCopy.map((st, idx) => (
                <div
                  key={st.num}
                  className={
                    "storyStep" + (idx === storyStep ? " isActive" : "")
                  }
                >
                  <b>{st.num}</b>
                  <small>{st.tag}</small>
                  <span>{st.pct}</span>
                </div>
              ))}
              <div className="storyStep">
                <b>05</b>
                <small>{t("Работы", "Selected Work", "Նախագծեր")}</small>
                <span>100%</span>
              </div>
            </div>

            <div className="exLegend">
              <div className="exJourneyKicker">
                {currentStory.num} / {currentStory.tag} · {currentStory.pct}
              </div>
              <strong>{currentStory.heading}</strong>
              <p>{currentStory.sub}</p>
            </div>

            <div className="exRailRight">
              <div className="railCard">
                <div className="railHead">
                  {t(
                    "Листайте для осмотра",
                    "Scroll to explore",
                    "Ոլորեք՝ դիտելու համար",
                  )}
                </div>
                <div className="railHints">
                  <span>
                    ↓{" "}
                    {t(
                      "Вниз — следующий шаг",
                      "Scroll down to advance",
                      "Ներքև՝ հաջորդ քայլ",
                    )}
                  </span>
                  <span>
                    ‖{" "}
                    {t(
                      "Остановитесь на кадре",
                      "Pause to hold frame",
                      "Կանգնեք կադրը պահելու համար",
                    )}
                  </span>
                  <span>
                    ↑{" "}
                    {t(
                      "Вверх — назад",
                      "Scroll up to reverse",
                      "Վերև՝ վերադառնալ",
                    )}
                  </span>
                </div>
              </div>

              <div className="railCard">
                <div className="railHead">
                  {t(
                    "Без анимации?",
                    "Prefers reduced motion?",
                    "Առանց անիմացիայի՞",
                  )}
                </div>
                <img
                  className="railThumb"
                  src="/img/hinge.webp"
                  alt=""
                  aria-hidden="true"
                />
                <button
                  className="exSkip"
                  type="button"
                  onClick={() => setIntro(false)}
                >
                  {t("Статичный вид", "View static page", "Ստատիկ էջ")}
                </button>
              </div>

              <div className="railCard">
                <button
                  className="exSkip"
                  type="button"
                  onClick={() => {
                    hero.current?.focus({ preventScroll: true });
                    hero.current?.scrollIntoView({ behavior: "instant" });
                  }}
                >
                  {t(
                    "Перейти к работам ↓",
                    "Go to work ↓",
                    "Անցնել գործերին ↓",
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="exHero" ref={hero} tabIndex={-1}>
        <div className="exCopy">
          <div className="kicker">
            <i />
            {t(
              "3Day · 3D-дизайн и CAD",
              "Multidisciplinary 3D Designer",
              "Բազմապրոֆիլ 3D դիզայն և CAD",
            )}
          </div>
          <h1>
            {t(
              "Цифровые 3D-модели для дизайна,",
              "Digital models built for design,",
              "Թվային 3D մոդելներ դիզայնի,",
            )}{" "}
            <em>
              {t(
                "визуализации и производства.",
                "presentation and production.",
                "ներկայացման և արտադրության համար։",
              )}
            </em>
          </h1>
          <p>
            {t(
              "Авторские модели, ювелирный CAD, промышленные узлы и работы независимых авторов в интерактивной 3D-сцене.",
              "Creating refined digital models for industrial products, jewelry CAD, mechanisms, and artistic visualizations.",
              "Հեղինակային 3D մոդելներ, ոսկերչական CAD և արդյունաբերական հանգույցներ ինտերակտիվ դիտիչում։",
            )}
          </p>
          <div className="buttons">
            <a className="primary" href={"/" + lang + "/work/"}>
              {t("Смотреть проекты →", "Explore work →", "Դիտել նախագծերը →")}
            </a>
            <a className="secondary" href={market}>
              {t(
                "Каталог 3D-моделей",
                "Browse 3D models",
                "3D մոդելների կատալոգ",
              )}
            </a>
          </div>
          <div className="exHeroMetaRow">
            <span>
              0{activeIdx + 1} /{" "}
              {t(
                "Интерактивный стенд",
                "3D Inspection Stage",
                "Ինտերակտիվ ստենդ",
              )}
            </span>
            {!intro && (
              <button
                type="button"
                className="replayStoryBtn"
                onClick={() => {
                  setIntro(true);
                  window.scrollTo({ top: 0, behavior: "instant" });
                }}
              >
                {t(
                  "Раскадровка сборки ↻",
                  "Replay storyboard ↻",
                  "Կրկնել սցենարը ↻",
                )}
              </button>
            )}
          </div>
        </div>

        <div className="exRight">
          <div
            ref={source}
            className="exStage"
            tabIndex={current.obj && !failed ? 0 : undefined}
            aria-label={current.title}
            onFocus={() => {
              if (current.obj && !failed) enable(true);
            }}
            onPointerEnter={(e) => {
              if (current.obj && !failed && e.pointerType === "mouse")
                enable(true);
            }}
            onPointerDown={() => {
              if (current.obj && !failed) enable(true);
            }}
          >
            <img draggable="false" src={current.image} alt={current.title} />
            <span className="exStageTag">
              {current.obj
                ? t("Интерактив 360°", "Interactive 3D", "360° ինտերակտիվ")
                : t("Студийный кейс", "Studio Render", "Ստուդիական կադր")}
            </span>
            {interactive && current.obj && !failed && (
              <ring-exhibit
                key={current.id}
                tabIndex={0}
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
                  "Тяните мышью для вращения 360° · стрелки · колесо",
                  "Drag to rotate 360° · arrow keys · scroll to zoom",
                  "Քաշեք 360° պտտելու · սլաքներ · ոլորում",
                )}
              </span>
              <button
                type="button"
                aria-pressed={spinning}
                onClick={() => {
                  enable(true);
                  spin(!spinning);
                }}
              >
                {t("Автовращение", "Auto-rotate", "Ինքնապտույտ")}
              </button>
              <button
                type="button"
                onClick={() => {
                  spin(false);
                  source.current.querySelector("ring-exhibit")?.resetView?.();
                }}
              >
                {t("Сбросить", "Reset", "Վերակայել")}
              </button>
              <a
                className="exDialLink"
                href={"/" + lang + "/studio/?model=" + current.id}
              >
                {t("В 3D-студию", "3D Studio", "3D Ստուդիա")}
              </a>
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
              <button
                type="button"
                className="exStepBtn"
                aria-label={t(
                  "Предыдущая модель",
                  "Previous model",
                  "Նախորդ մոդելը",
                )}
                onClick={() => stepPick(-1)}
              >
                ‹
              </button>
              {picks.map((m) => (
                <button
                  type="button"
                  key={m.id}
                  aria-pressed={selected === m.id}
                  aria-label={m.title}
                  onClick={() => choose(m.id)}
                >
                  <img src={m.image} alt="" />
                </button>
              ))}
              <button
                type="button"
                className="exStepBtn"
                aria-label={t(
                  "Следующая модель",
                  "Next model",
                  "Հաջորդ մոդելը",
                )}
                onClick={() => stepPick(1)}
              >
                ›
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="homeBand">
        <div className="homeBandHead">
          <div>
            <div className="kicker">
              <i />
              {t("Избранные проекты", "Featured projects", "Ընտրված նախագծեր")}
            </div>
            <h2>{t("Работы студии", "Selected work", "Ընտրված գործեր")}</h2>
          </div>
          <p>
            {t(
              "Механика, промышленные корпуса, ювелирный CAD и органические исследования формы.",
              "A selection of projects across mechanical design, product development, jewelry and digital art.",
              "Մեխանիկա, արդյունաբերական դիզայն, ոսկերչություն և օրգանական ձևեր։",
            )}
          </p>
          <a className="textlink" href={"/" + lang + "/work/"}>
            {t("Все проекты →", "All work →", "Բոլոր նախագծերը →")}
          </a>
        </div>

        <div className="selectedWorkGrid">
          {featuredWorks.map((w, idx) => (
            <a
              key={w.id}
              className="selectedCard"
              href={"/" + lang + "/work/" + w.id + "/"}
            >
              <div className="selectedMedia">
                <img
                  src={"/img/" + w.image + ".webp"}
                  alt={pick(w.title, lang)}
                />
              </div>
              <div className="selectedFoot">
                <div className="selectedLeft">
                  <span className="selectedNum">0{idx + 1}</span>
                  <div>
                    <h3>{pick(w.title, lang)}</h3>
                    <small>
                      {pick(categories[w.category], lang)} · {w.year}
                    </small>
                  </div>
                </div>
                <span className="viewCta">
                  {t("Смотреть кейс →", "View project →", "Դիտել →")}
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>

      <section className="homeBand">
        <div className="homeBandHead">
          <div>
            <div className="kicker">
              <i />
              {t("Компетенции", "What we do", "Հմտություններ")}
            </div>
            <h2>{t("Возможности", "Capabilities", "Հնարավորություններ")}</h2>
          </div>
          <p>
            {t(
              "От концепта до готовой сетки и файлов для производства и 3D-печати.",
              "From concept to final model, engineered 3D assets across industries and creative studios.",
              "Գաղափարից մինչև արտադրության համար պատրաստ 3D մոդելներ։",
            )}
          </p>
          <a className="textlink" href={"/" + lang + "/studio/"}>
            {t(
              "Открыть 3D-мастерскую →",
              "Open 3D studio →",
              "Բացել 3D ստուդիան →",
            )}
          </a>
        </div>

        <div className="capGrid">
          {capabilities.map((cap) => (
            <a key={cap.num} className="capItem" href={cap.href}>
              <span className="capItemNum">{cap.num}</span>
              <div className="capItemMain">
                <strong>{cap.title}</strong>
                <span>{cap.desc}</span>
              </div>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12h14m-6-6 6 6-6 6" />
              </svg>
            </a>
          ))}
        </div>
      </section>

      <section className="homeBand">
        <div className="homeBandHead">
          <div>
            <div className="kicker">
              <i />
              {t("Цифровые объекты", "Digital objects", "Թվային օբյեկտներ")}
            </div>
            <h2>{t("3D-модели", "3D Models", "3D մոդելներ")}</h2>
          </div>
          <p>
            {t(
              "Готовые модели студии и авторов сообщества с чистой топологией для скачивания.",
              "A growing collection of 3D models with clean topology ready for your projects.",
              "Ստուդիայի և համայնքի 3D մոդելների հավաքածու՝ մաքուր երկրաչափությամբ։",
            )}
          </p>
          <a className="textlink" href={market}>
            {t("Все 3D-модели →", "All 3D models →", "Բոլոր մոդելները →")}
          </a>
        </div>

        <div className="modelsGrid">
          {top.map((m) => (
            <a key={m.id} className="modelCard" href={m.url}>
              <div className="cover">
                <img src={m.image} alt={m.title} />
              </div>
              <div className="modelCardBody">
                <div className="modelCardTop">
                  <h3>{m.title}</h3>
                  <span className="modelPriceTag">{m.priceLabel}</span>
                </div>
                <div className="modelCardBottom">
                  <span className="formatPills">
                    {m.formats || "OBJ / STL / 3DM"}
                  </span>
                  <span className="viewCta">
                    {t("Подробнее →", "View details →", "Մանրամասն →")}
                  </span>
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
      </section>

      <section className="ctaBanner">
        <div>
          <div className="kicker">
            <i />
            {t("Совместная работа", "Custom projects", "Անհատական նախագծեր")}
          </div>
          <h2>
            {t(
              "Есть идея? Воплотим её в 3D.",
              "Have an idea? Let's build it in 3D.",
              "Ունե՞ք գաղափար։ Կյանքի կոչենք 3D-ով։",
            )}
          </h2>
        </div>
        <div className="ctaRight">
          <p>
            {t(
              "Опубликуйте свою 3D-модель в каталоге 3Day, проверьте сетку в 3D-мастерской или создайте личное портфолио автора.",
              "Publish your 3D models on the 3Day catalog, inspect geometry in 3D Studio, or open a personal creator portfolio.",
              "Հրապարակեք ձեր մոդելները 3Day կատալոգում, ստուգեք 3D ստուդիայում կամ ստեղծեք ձեր պորտֆոլիոն։",
            )}
          </p>
          <a className="primary" href={market + "?publish=1"}>
            {t("Начать проект →", "Start a project →", "Սկսել նախագիծ →")}
          </a>
        </div>
      </section>
    </>
  );
}
