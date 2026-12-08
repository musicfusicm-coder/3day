"use client";
import { useState, useRef } from "react";
import { pick, categories, works } from "./data";

export default function CaseStudyDetail({ lang, project }) {
  const t = (...v) => pick(v, lang),
    p = (v) => pick(v, lang),
    base = "/" + lang + "/";

  const hasAssembly = project.id === "hinge";
  const modes = hasAssembly
    ? [
        {
          id: "product",
          img: "/img/hinge.webp",
          label: t("Общий вид", "Product View", "Ընդհանուր տեսք"),
        },
        {
          id: "wireframe",
          img: "/img/wireframe.webp",
          label: t("Каркас / Сетка", "Wireframe View", "Ցանցային տեսք"),
        },
        {
          id: "exploded",
          img: "/img/exploded.webp",
          label: t("Взрыв-схема", "Exploded View", "Բացված տեսք"),
        },
      ]
    : [
        {
          id: "product",
          img: "/img/" + project.image + ".webp",
          label: t("Общий вид", "Product View", "Ընդհանուր տեսք"),
        },
        {
          id: "detail",
          img: "/img/" + project.image + ".webp",
          label: t("Крупный план", "Macro Detail", "Մոտիկ տեսք"),
        },
        {
          id: "monochrome",
          img: "/img/" + project.image + ".webp",
          label: t("Студийный свет", "Clay Study", "Մոխրագույն տեսք"),
        },
      ];

  const materials = [
    {
      id: "default",
      name: t("Оригинал", "Original Finish", "Բնօրինակ"),
      swatch: "linear-gradient(135deg, #ccba9e, #575248)",
      filter: "none",
    },
    {
      id: "titanium",
      name: t("Сатин титан", "Satin Titanium", "Տիտան"),
      swatch: "linear-gradient(135deg, #d7d7d4, #6c6e70)",
      filter: "grayscale(0.92) contrast(1.08)",
    },
    {
      id: "steel",
      name: t("Тёмная сталь", "Dark Steel", "Մուգ պողպատ"),
      swatch: "linear-gradient(135deg, #626466, #1d1e20)",
      filter: "grayscale(0.95) brightness(0.84) contrast(1.2)",
    },
    {
      id: "gold",
      name: t("Тёплая бронза", "Warm Bronze", "Տաք բրոնզ"),
      swatch: "linear-gradient(135deg, #e2c799, #8d6e41)",
      filter: "sepia(0.38) saturate(1.25) contrast(1.05)",
    },
  ];

  const [viewMode, setViewMode] = useState(0);
  const [materialIdx, setMaterialIdx] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [spin, setSpin] = useState(false);
  const [useInteractiveObj, setUseInteractiveObj] = useState(
    Boolean(project.modelObj),
  );
  const dragRef = useRef(null);
  const inspectorRef = useRef(null);
  const stageContainerRef = useRef(null);

  const activeMode = modes[viewMode] || modes[0];
  const activeMat = materials[materialIdx] || materials[0];

  const currentIdx = works.findIndex((x) => x.id === project.id);
  const nextProject = works[(currentIdx + 1) % works.length];

  const processSteps = [
    {
      num: "01",
      title: t("Референс", "Reference", "Հետազոտություն"),
      desc: t(
        "Анализ конструкции, допусков и реальных аналогов.",
        "Research engineering constraints and real-world proportions.",
        "Իրական նախատիպերի և չափսերի վերլուծություն։",
      ),
      img: modes[0].img,
    },
    {
      num: "02",
      title: t("Блокинг", "Concept Modeling", "Կոնցեպտ մոդել"),
      desc: t(
        "Поиск базовых объёмов, пропорций и узлов стыковки.",
        "Develop primary silhouettes, clearance gaps, and geometry layout.",
        "Հիմնական ծավալների և համամասնությունների ստեղծում։",
      ),
      img: modes[0].img,
    },
    {
      num: "03",
      title: t("3D-моделинг", "3D Modelling", "3D մոդելավորում"),
      desc: t(
        "Построение чистой топологии с выверенными фасками.",
        "Refine manifold surfaces, chamfers, and part tolerances.",
        "Մաքուր ցանցի և եզրերի կառուցում։",
      ),
      img: hasAssembly ? "/img/wireframe.webp" : modes[0].img,
    },
    {
      num: "04",
      title: t("Доводка", "Refinement", "Կատարելագործում"),
      desc: t(
        "Настройка шейдеров, студийного света и ракурсов.",
        "Calibrate physical materials, reflections, and key angles.",
        "Նյութերի և ստուդիական լուսավորության կարգավորում։",
      ),
      img: modes[0].img,
    },
    {
      num: "05",
      title: t("Финал", "Final Model", "Ավարտուն մոդել"),
      desc: t(
        "Подготовка сетки и экспорт в форматы STL, OBJ и 3DM.",
        "Validate watertight topology and prepare release files.",
        "Ստուգված երկրաչափության արտահանում STL/OBJ/3DM ձևաչափերով։",
      ),
      img: hasAssembly ? "/img/exploded.webp" : modes[0].img,
    },
  ];

  const galleryImages = hasAssembly
    ? [
        "/img/hinge.webp",
        "/img/exploded.webp",
        "/img/wireframe.webp",
        "/img/enclosure.webp",
      ]
    : [
        "/img/" + project.image + ".webp",
        "/img/wireframe.webp",
        "/img/hinge.webp",
        "/img/sculpture.webp",
      ];

  function resetViewer() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setViewMode(0);
    setMaterialIdx(0);
    setSpin(false);
    stageContainerRef.current?.querySelector("ring-exhibit")?.resetView?.();
  }

  async function toggleFullscreen() {
    const el = stageContainerRef.current;
    if (!el || !document.fullscreenEnabled) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await el.requestFullscreen();
    } catch {
      // Ignore fullscreen denial inside restricted iframes
    }
  }

  return (
    <article className="caseStudy">
      {useInteractiveObj && project.modelObj && (
        <script type="module" src="/exhibit.js" async />
      )}

      <section className="caseHero">
        <div>
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <a href={base}>{t("Главная", "Home", "Գլխավոր")}</a>
            <span aria-hidden="true">/</span>
            <a href={base + "work/"}>{t("Проекты", "Work", "Նախագծեր")}</a>
            <span aria-hidden="true">/</span>
            <span style={{ color: "var(--cream)" }}>{p(project.title)}</span>
          </nav>

          <div className="kicker">
            <i />
            {project.number} /{" "}
            {t("Детали проекта", "Project Details", "Նախագծի մանրամասներ")}
          </div>
          <h1>{p(project.title)}</h1>
          <div className="caseMetaLine">
            {project.year} / {p(categories[project.category])} /{" "}
            {t("Концепт студии 3Day", "Studio Concept Study", "3Day կոնցեպտ")}
          </div>
          <p className="caseLead">{p(project.description)}</p>

          <div className="buttons">
            <button
              type="button"
              className="primary"
              onClick={() =>
                inspectorRef.current?.scrollIntoView({ behavior: "smooth" })
              }
            >
              {t(
                "Смотреть 3D-модель →",
                "View 3D model →",
                "Դիտել 3D մոդելը →",
              )}
            </button>
            <a className="secondary" href={base + "work/"}>
              {t("Все работы", "Back to work", "Բոլոր նախագծերը")}
            </a>
          </div>
        </div>

        <div className="caseHeroMedia">
          <img src={"/img/" + project.image + ".webp"} alt={p(project.title)} />
        </div>
      </section>

      <section className="caseSection">
        <div className="caseOverviewGrid">
          <div>
            <h2>
              {t("Обзор проекта", "Project overview", "Նախագծի նկարագրություն")}
            </h2>
            <p>{p(project.description)}</p>
          </div>
          <div>
            <h2>{t("Задача", "Challenge", "Խնդիրը")}</h2>
            <p>{p(project.challenge)}</p>
          </div>
        </div>
      </section>

      <section className="caseSection">
        <div className="caseSectionHead">
          <h2>{t("Процесс", "Process", "Ընթացքը")}</h2>
          <span>
            {t(
              "От концепта к финальной 3D-модели",
              "From concept to final 3D model",
              "Կոնցեպտից մինչև վերջնական 3D մոդել",
            )}
          </span>
        </div>
        <div className="processGrid">
          {processSteps.map((step) => (
            <div key={step.num} className="processCard">
              <span className="processNum">{step.num}</span>
              <div className="processThumb">
                <img src={step.img} alt={step.title} />
              </div>
              <h3>{step.title}</h3>
              <p>{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="caseSection" ref={inspectorRef}>
        <div className="caseSectionHead">
          <h2>
            {hasAssembly
              ? t(
                  "Интерактивный просмотр сборки",
                  "Exploded view preview",
                  "Ինտերակտիվ դիտում",
                )
              : t("3D-инспектор модели", "3D model viewer", "3D մոդելի դիտիչ")}
          </h2>
          <span>
            {t(
              "Исследовать геометрию",
              "Explore the 3D model",
              "Ուսումնասիրել մոդելը",
            )}
          </span>
        </div>

        <div className="inspectorLayout">
          <div className="inspectorStageWrap" ref={stageContainerRef}>
            <div
              className="inspectorViewport"
              onPointerDown={(e) => {
                if (useInteractiveObj && project.modelObj) return;
                e.currentTarget.setPointerCapture?.(e.pointerId);
                dragRef.current = {
                  x: e.clientX,
                  y: e.clientY,
                  startX: pan.x,
                  startY: pan.y,
                };
              }}
              onPointerMove={(e) => {
                if (!dragRef.current) return;
                setPan({
                  x: Math.max(
                    -140,
                    Math.min(
                      140,
                      dragRef.current.startX + (e.clientX - dragRef.current.x),
                    ),
                  ),
                  y: Math.max(
                    -100,
                    Math.min(
                      100,
                      dragRef.current.startY + (e.clientY - dragRef.current.y),
                    ),
                  ),
                });
              }}
              onPointerUp={() => {
                dragRef.current = null;
              }}
              onWheel={(e) => {
                if (useInteractiveObj && project.modelObj) return;
                e.preventDefault();
                setZoom((z) =>
                  Math.max(
                    0.85,
                    Math.min(
                      2.4,
                      Number((z - Math.sign(e.deltaY) * 0.12).toFixed(2)),
                    ),
                  ),
                );
              }}
            >
              <span className="inspectorBadge">
                {useInteractiveObj && project.modelObj
                  ? t("Живой 3D · OBJ", "Interactive 3D · OBJ", "Ինտերակտիվ 3D")
                  : activeMode.label}
              </span>

              {useInteractiveObj && project.modelObj ? (
                <ring-exhibit
                  tabIndex={0}
                  data-src={project.modelObj}
                  data-spin={spin}
                  aria-label={p(project.title)}
                />
              ) : (
                <img
                  src={activeMode.img}
                  alt={p(project.title) + " — " + activeMode.label}
                  draggable="false"
                  style={{
                    transform: `translate(${pan.x}px, ${pan.y}px) scale(${viewMode === 1 && !hasAssembly ? zoom * 1.24 : zoom})`,
                    filter:
                      viewMode === 2 && !hasAssembly
                        ? "grayscale(1) contrast(1.18)"
                        : activeMat.filter,
                  }}
                />
              )}
            </div>

            <div className="inspectorPillBar">
              {project.modelObj && (
                <button
                  type="button"
                  className="pillBtn"
                  aria-pressed={useInteractiveObj}
                  onClick={() => setUseInteractiveObj(!useInteractiveObj)}
                >
                  {useInteractiveObj
                    ? t("Рендер-виды", "Photo views", "Ռենդեր")
                    : t("3D OBJ-сцена", "3D OBJ Stage", "3D OBJ")}
                </button>
              )}
              {useInteractiveObj && project.modelObj ? (
                <button
                  type="button"
                  className="pillBtn"
                  aria-pressed={spin}
                  onClick={() => setSpin(!spin)}
                >
                  {t("Вращение", "Rotate", "Պտույտ")}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="pillBtn"
                    onClick={() =>
                      setZoom((z) =>
                        Math.min(2.4, Number((z + 0.2).toFixed(2))),
                      )
                    }
                  >
                    + {t("Приблизить", "Zoom +", "Մոտեցնել")}
                  </button>
                  <button
                    type="button"
                    className="pillBtn"
                    onClick={() =>
                      setZoom((z) =>
                        Math.max(0.85, Number((z - 0.2).toFixed(2))),
                      )
                    }
                  >
                    − {t("Отдалить", "Zoom −", "Հեռացնել")}
                  </button>
                </>
              )}
              <button type="button" className="pillBtn" onClick={resetViewer}>
                {t("Сброс", "Reset", "Վերակայել")}
              </button>
              <button
                type="button"
                className="pillBtn"
                onClick={toggleFullscreen}
              >
                {t("Во весь экран", "Fullscreen", "Ամբողջ էկրան")}
              </button>
              {hasAssembly && (
                <>
                  <button
                    type="button"
                    className="pillBtn"
                    aria-pressed={viewMode === 1}
                    onClick={() => setViewMode(viewMode === 1 ? 0 : 1)}
                  >
                    {t("Сетка", "Wireframe", "Ցանց")}
                  </button>
                  <button
                    type="button"
                    className="pillBtn"
                    aria-pressed={viewMode === 2}
                    onClick={() => setViewMode(viewMode === 2 ? 0 : 2)}
                  >
                    {t("Взрыв-схема", "Exploded", "Բացված")}
                  </button>
                </>
              )}
              <a
                className="pillBtn"
                href={
                  base +
                  "studio/" +
                  (project.marketId ? "?model=" + project.marketId : "")
                }
              >
                {t(
                  "Открыть в 3D-мастерской →",
                  "Open in 3D Studio →",
                  "Բացել 3D ստուդիայում →",
                )}
              </a>
            </div>
          </div>

          <div className="inspectorSide">
            {modes.map((m, i) => (
              <button
                key={m.id}
                type="button"
                className="modeThumb"
                aria-pressed={!useInteractiveObj && viewMode === i}
                onClick={() => {
                  setUseInteractiveObj(false);
                  setViewMode(i);
                }}
              >
                <img src={m.img} alt="" />
                <span>{m.label}</span>
              </button>
            ))}

            <div className="materialPanel">
              <span className="materialPanelTitle">
                {t("Отделка / Материал", "Material swatch", "Նյութ")}
              </span>
              <div className="swatchRow">
                {materials.map((mat, i) => (
                  <button
                    key={mat.id}
                    type="button"
                    className="swatchBtn"
                    aria-label={mat.name}
                    aria-pressed={materialIdx === i}
                    style={{ background: mat.swatch }}
                    onClick={() => {
                      setUseInteractiveObj(false);
                      setMaterialIdx(i);
                    }}
                  />
                ))}
              </div>
              <span style={{ fontSize: 12, color: "var(--mute)" }}>
                {activeMat.name}
              </span>
            </div>
          </div>
        </div>
      </section>

      {project.callouts && (
        <section className="caseSection">
          <div className="caseSectionHead">
            <h2>{t("Взрыв-схема", "Exploded view", "Բացված տեսք")}</h2>
            <span>
              {t("Компоненты сборки", "Concept assembly", "Կառուցվածքի մասեր")}
            </span>
          </div>
          <div className="explodedBox">
            <img
              src="/img/exploded.webp"
              alt={t(
                "Разобранный вид шарнира",
                "Exploded assembly diagram",
                "Բացված տեսք",
              )}
            />
          </div>
          <div className="calloutGrid">
            {project.callouts.map((c) => (
              <div key={c.num} className="calloutCard">
                <span>{c.num}</span>
                <h3>{p(c.title)}</h3>
                <p>{p(c.body)}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="caseSection">
        <div className="techGalleryGrid">
          <div>
            <div className="caseSectionHead">
              <h2>
                {t(
                  "Техническая информация",
                  "Technical information",
                  "Տեխնիկական տվյալներ",
                )}
              </h2>
            </div>
            <table className="specTable">
              <tbody>
                <tr>
                  <th>{t("Форматы файлов", "File formats", "Ձևաչափեր")}</th>
                  <td className="mono">{project.formats.join(" / ")}</td>
                </tr>
                <tr>
                  <th>{t("Габариты", "Dimensions", "Չափսեր")}</th>
                  <td className="mono">{project.dimensions}</td>
                </tr>
                <tr>
                  <th>{t("Программы", "Software", "Ծրագրեր")}</th>
                  <td>{project.software}</td>
                </tr>
                <tr>
                  <th>
                    {t(
                      "Параметры производства",
                      "Manufacturing parameters",
                      "Արտադրական պարամետրեր",
                    )}
                  </th>
                  <td>
                    {t(
                      "Замкнутая сетка (Manifold), готова к SLA/SLS или ЧПУ",
                      "Watertight manifold topology, ready for SLA/SLS/CNC",
                      "Փակ երկրաչափություն՝ պատրաստ SLA/SLS և CNC մշակման համար",
                    )}
                  </td>
                </tr>
                <tr>
                  <th>{t("Применение", "Use cases", "Կիրառություն")}</th>
                  <td>{p(project.useCases)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div>
            <div className="caseSectionHead">
              <h2>{t("Галерея", "Gallery", "Պատկերասրահ")}</h2>
            </div>
            <div className="galleryMiniGrid">
              {galleryImages.map((src, idx) => (
                <button
                  key={src + idx}
                  type="button"
                  className="galleryMiniBtn"
                  onClick={() => {
                    setUseInteractiveObj(false);
                    setViewMode(idx % modes.length);
                    inspectorRef.current?.scrollIntoView({
                      behavior: "smooth",
                    });
                  }}
                >
                  <img src={src} alt={p(project.title)} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {nextProject && (
        <a
          className="nextProjectBanner"
          href={base + "work/" + nextProject.id + "/"}
        >
          <div>
            <div className="kicker">
              <i />
              {t("Следующий проект", "Next project", "Հաջորդ նախագիծը")}
            </div>
            <h2>{p(nextProject.title)}</h2>
            <div className="caseMetaLine">
              {nextProject.year} / {p(categories[nextProject.category])}
            </div>
            <span className="primary">
              {t("Открыть проект →", "View project →", "Բացել նախագիծը →")}
            </span>
          </div>
          <div className="nextProjectThumb">
            <img
              src={"/img/" + nextProject.image + ".webp"}
              alt={p(nextProject.title)}
            />
          </div>
        </a>
      )}
    </article>
  );
}
