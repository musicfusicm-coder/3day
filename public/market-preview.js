// Keep the catalog mounted while inspecting a model, including during a page fetch.
const MAX_PREVIEW_BYTES = 8 * 1024 * 1024;
export function createQuickView({
  document,
  T,
  cover,
  file,
  price,
  social,
  showActions,
}) {
  const byId = (id) => document.getElementById(id);
  const dialog = byId("detail"),
    image = byId("preview"),
    stage = byId("previewCanvas");
  const activate = byId("activateViewer"),
    tools = byId("viewerTools"),
    status = byId("viewerStatus");
  let active = null,
    viewer = null,
    pending = null;
  const win = document.defaultView;
  function showCover() {
    pending?.abort();
    pending = null;
    viewer?.dispose();
    viewer = null;
    stage.hidden = true;
    image.hidden = false;
    tools.hidden = true;
    activate.hidden = false;
    activate.disabled = false;
    status.textContent = "";
    byId("wireView").setAttribute("aria-pressed", "false");
  }
  function open(model, trigger) {
    if (typeof dialog.showModal !== "function" || dialog.open) return false;
    showCover();
    active = { model, trigger, x: win.scrollX, y: win.scrollY };
    image.src = cover(model);
    image.alt = model.title;
    byId("modelTitle").textContent = model.title;
    byId("profile").textContent = model.author;
    byId("profile").href = social.authorURL(model.profile);
    byId("fullDetail").href = social.modelURL(model.id);
    byId("previewCategory").textContent = T(model.category);
    byId("previewPrice").textContent = price(model);
    byId("previewFormat").textContent = (model.format || "").toUpperCase();
    byId("previewFormat").hidden = !model.format;
    byId("description").textContent = model.description || "";
    byId("description").hidden = !model.description;
    const actions = byId("detailActions");
    actions.replaceChildren();
    showActions(model, actions, true);
    byId("viewerBar").hidden = !(
      model.mode === "free" &&
      ["obj", "stl"].includes(model.format?.toLowerCase()) &&
      (model.builtIn || model.size <= MAX_PREVIEW_BYTES)
    );
    const studioLink = byId("openStudioFromQuick");
    if (studioLink) {
      const langPrefix =
        document.documentElement.lang &&
        ["ru", "en", "hy"].includes(document.documentElement.lang)
          ? document.documentElement.lang
          : "ru";
      studioLink.hidden = !model.builtIn;
      if (model.builtIn)
        studioLink.href =
          "/" + langPrefix + "/studio/?model=" + encodeURIComponent(model.id);
    }
    dialog.showModal();
    return true;
  }
  dialog.addEventListener("close", () => {
    if (!active || dialog.open) return;
    const { model, trigger, x, y } = active;
    active = null;
    showCover();
    const target = trigger.isConnected
      ? trigger
      : Array.from(byId("grid").children).find(
          (card) => card.dataset.model === model.id,
        );
    target?.focus({ preventScroll: true });
    if (win.scrollX !== x || win.scrollY !== y)
      win.scrollTo({ left: x, top: y, behavior: "instant" });
  });
  let backdropStart = false;
  dialog.addEventListener("pointerdown", (event) => {
    backdropStart = event.target === dialog;
  });
  dialog.addEventListener("click", (event) => {
    if (backdropStart && event.target === dialog) dialog.close();
    backdropStart = false;
  });
  activate.onclick = async () => {
    if (!active || pending || viewer) return;
    const controller = new AbortController();
    pending = controller;
    const signal = controller.signal,
      url = file(active.model);
    activate.disabled = true;
    status.textContent = T("loading");
    try {
      const [module, response] = await Promise.all([
        import("./studio-assets/preview-viewer.js"),
        win.fetch(url, { signal }),
      ]);
      if (!response.ok) throw Error("Model unavailable");
      const blob = await response.blob();
      if (blob.size > MAX_PREVIEW_BYTES) throw Error("Model too large");
      const format = active?.model.format?.toLowerCase();
      const payload =
        format === "stl" ? await blob.arrayBuffer() : await blob.text();
      if (signal.aborted || !dialog.open) return;
      stage.hidden = false;
      viewer = module.createViewer(stage, payload, image.alt, format);
      image.hidden = true;
      activate.hidden = true;
      tools.hidden = false;
      status.textContent = T("orbitHelp");
      byId("resetView").focus({ preventScroll: true });
    } catch {
      if (!signal.aborted) {
        showCover();
        status.textContent = T("previewError");
      }
    } finally {
      if (pending === controller) {
        pending = null;
        activate.disabled = false;
      }
    }
  };
  byId("resetView").onclick = () => viewer?.fit();
  byId("wireView").onclick = (e) => {
    if (viewer)
      e.currentTarget.setAttribute(
        "aria-pressed",
        String(viewer.toggleWireframe()),
      );
  };
  byId("backCover").onclick = () => {
    showCover();
    activate.focus({ preventScroll: true });
  };
  return { open };
}
