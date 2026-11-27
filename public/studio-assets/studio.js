import { inputScaleMillimeters, exportScaleFromMillimeters } from "./units.js";
import * as T from "./three.js";
const words = {
  studio: ["3D-мастерская", "3D աշխատանոց", "3D studio"],
  open: ["Открыть OBJ", "Բացել OBJ", "Open OBJ"],
  home: ["Главная", "Գլխավոր", "Home"],
  drag: [
    "Перетащите для вращения · прокрутите для приближения",
    "Քաշեք՝ պտտելու համար",
    "Drag to rotate · scroll to zoom",
  ],
  fit: ["Вписать", "Տեղավորել", "Fit view"],
  solid: ["Поверхность", "Մակերես", "Solid"],
  wire: ["Сетка", "Ցանց", "Wireframe"],
  model: ["Параметры модели", "Մոդելի պարամետրեր", "Model settings"],
  unit: ["Единицы исходного OBJ", "Բնօրինակ OBJ-ի միավորը", "Source OBJ units"],
  scale: ["Масштаб, %", "Մասշտաբ, %", "Scale, %"],
  turn: ["Поворот вокруг Z, °", "Շրջում Z առանցքի շուրջ, °", "Z rotation, °"],
  bounds: ["Габариты, мм", "Չափեր, մմ", "Dimensions, mm"],
  faces: ["Треугольники", "Եռանկյուններ", "Triangles"],
  export: ["Экспорт", "Արտահանում", "Export"],
  download: ["Скачать модель", "Ներբեռնել մոդելը", "Download model"],
  format: ["Формат файла", "Ֆայլի ձևաչափ", "File format"],
  local: [
    "Файл обрабатывается на устройстве. Экспорт без ограничений по количеству. Импорт OBJ переносит геометрию.",
    "Ֆայլը մշակվում է ձեր սարքում։ Արտահանումների քանակն անսահմանափակ է։ OBJ-ից ներմուծվում է երկրաչափությունը։",
    "Files are processed on your device. Export as often as you like. OBJ import reads geometry.",
  ],
  glb: [
    "Модель для веб-просмотра. Размеры записываются в метрах.",
    "Մոդել՝ վեբ դիտման համար։ Չափերը պահպանվում են մետրերով։",
    "Web-ready mesh, stored in metres.",
  ],
  stl: [
    "Бинарная сетка. При импорте выберите миллиметры.",
    "Երկուական ցանց։ Ներմուծելիս ընտրեք միլիմետր։",
    "Binary mesh. Choose millimetres when opening the STL.",
  ],
  "3dm": [
    "Файл Rhino с полигональной сеткой в миллиметрах. Параметрическая история и NURBS-поверхности отсутствуют.",
    "Rhino ֆայլ բազմանկյուն ցանցով՝ միլիմետրերով։ Չի ներառում NURBS մակերեսներ կամ կառուցման պատմություն։",
    "Rhino mesh in millimetres, without NURBS surfaces or parametric history.",
  ],
  sample: [
    "Образец · витое кольцо",
    "Նմուշ · ոլորված մատանի",
    "Sample · twisted band",
  ],
  invalid: [
    "В OBJ не найдена корректная треугольная сетка.",
    "OBJ-ում վավեր եռանկյուն ցանց չի գտնվել։",
    "No valid triangle mesh found in the OBJ.",
  ],
  error: [
    "Не удалось обработать файл.",
    "Ֆայլը մշակել չհաջողվեց։",
    "Could not process the file.",
  ],
  number: [
    "Введите положительный масштаб и числовой угол.",
    "Մուտքագրեք դրական մասշտաբ և թվային անկյուն։",
    "Enter a positive scale and a numeric angle.",
  ],
  wait: ["Подготовка…", "Մշակվում է…", "Processing…"],
  ready: [
    "Файл подготовлен для скачивания.",
    "Ֆայլը պատրաստ է ներբեռնման։",
    "File ready for download.",
  ],
  nogpu: [
    "3D-просмотр требует WebGL 2. Импорт и экспорт доступны.",
    "3D դիտման համար անհրաժեշտ է WebGL 2։ Ներմուծումն ու արտահանումը հասանելի են։",
    "3D preview requires WebGL 2. File import and export are available.",
  ],
};
const $ = (id) => document.getElementById(id),
  query = new URLSearchParams(location.search);
let lang = ["ru", "hy", "en"].includes(query.get("lang"))
  ? query.get("lang")
  : "ru";
const tr = (key) => words[key][["ru", "hy", "en"].indexOf(lang)];
let filename = "",
  group = null,
  renderer,
  camera,
  controls,
  rhinoPromise,
  drawFrame;
const scene = new T.Scene(),
  model = new T.Group(),
  stage = $("stage");
scene.add(model);
const material = new T.MeshStandardMaterial({
  color: 0xd9bc86,
  metalness: 0.91,
  roughness: 0.23,
  side: T.DoubleSide,
});
function draw() {
  if (renderer && !drawFrame)
    drawFrame = requestAnimationFrame(() => {
      drawFrame = null;
      renderer.render(scene, camera);
    });
}
function setLang() {
  document.documentElement.lang = lang;
  document.title = tr("studio") + " · 3Day";
  document
    .querySelectorAll("[data-i]")
    .forEach((el) => (el.textContent = tr(el.dataset.i)));
  $("lang").value = lang;
  $("home").href = $("back").href = lang === "ru" ? "/" : "/" + lang + "/";
  $("filename").textContent = filename || tr("sample");
  $("formatHint").textContent = tr($("format").value);
  $("fallback").textContent = tr("nogpu");
  $("status").textContent = "";
}
$("lang").onchange = (e) => {
  lang = e.target.value;
  query.set("lang", lang);
  history.replaceState({}, "", location.pathname + "?" + query);
  setLang();
};
function sample() {
  const geometry = new T.BufferGeometry(),
    pos = [],
    indices = [],
    n = 180,
    k = 32;
  for (let i = 0; i < n; i++) {
    const t = (i * 2 * Math.PI) / n;
    for (let j = 0; j < k; j++) {
      const a = (j * 2 * Math.PI) / k,
        rad = 1.36 + 0.28 * Math.cos(5 * a - 12 * t),
        r = 9 + rad * Math.cos(a);
      pos.push(r * Math.cos(t), r * Math.sin(t), rad * Math.sin(a));
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < k; j++) {
      let a = i * k + j,
        b = ((i + 1) % n) * k + j,
        c = ((i + 1) % n) * k + ((j + 1) % k),
        d = i * k + ((j + 1) % k);
      indices.push(a, b, d, b, c, d);
    }
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const root = new T.Group();
  root.add(new T.Mesh(geometry, material));
  return root;
}
function fit() {
  if (!controls) return;
  const box = new T.Box3().setFromObject(model),
    center = box.getCenter(new T.Vector3()),
    size = box.getSize(new T.Vector3()),
    radius = Math.max(size.length() / 2, 0.00001);
  const fov = Math.min(
      (camera.fov * Math.PI) / 180,
      2 * Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect),
    ),
    distance = (radius / Math.sin(fov / 2)) * 1.04;
  controls.target.copy(center);
  camera.position
    .copy(center)
    .addScaledVector(new T.Vector3(0.55, 0.32, 0.87).normalize(), distance);
  camera.near = radius / 1000;
  camera.far = distance * 100;
  camera.updateProjectionMatrix();
  controls.maxDistance = distance * 12;
  controls.update();
  draw();
}
try {
  renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;
  stage.append(renderer.domElement);
  camera = new T.PerspectiveCamera(38, 1, 0.01, 10000);
  controls = new T.OrbitControls(camera, renderer.domElement);
  controls.addEventListener("change", draw);
  const env = new T.RoomEnvironment(),
    generator = new T.PMREMGenerator(renderer);
  scene.environment = generator.fromScene(env, 0.05).texture;
  env.dispose();
  generator.dispose();
  new ResizeObserver(() => {
    renderer.setSize(stage.clientWidth, stage.clientHeight, false);
    camera.aspect = stage.clientWidth / Math.max(stage.clientHeight, 1);
    camera.updateProjectionMatrix();
    if (group) fit();
  }).observe(stage);
} catch (e) {
  renderer = null;
  $("fallback").hidden = false;
}
function update() {
  const scale = Number($("scale").value),
    rotation = Number($("turn").value);
  const valid =
    $("turn").value !== "" &&
    Number.isFinite(rotation) &&
    scale > 0 &&
    scale <= 100000;
  $("download").disabled = !valid;
  if (!valid) {
    $("status").textContent = tr("number");
    return false;
  }
  $("status").textContent = "";
  model.scale.setScalar(inputScaleMillimeters(scale, Number($("unit").value)));
  model.rotation.z = (rotation * Math.PI) / 180;
  model.updateMatrixWorld(true);
  const size = new T.Box3().setFromObject(model, true).getSize(new T.Vector3());
  $("dimensions").textContent = size
    .toArray()
    .map((x) => +x.toFixed(3))
    .join(" × ");
  draw();
  return true;
}
function install(root, name) {
  if (group) {
    model.remove(group);
    group.traverse((o) => o.geometry?.dispose());
  }
  group = root;
  filename = name;
  model.add(root);
  let count = 0;
  root.traverse((o) => {
    if (o.isMesh)
      count +=
        (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
  });
  $("count").textContent = Math.round(count).toLocaleString(lang);
  $("scale").value = 100;
  $("turn").value = 0;
  $("unit").value = 1;
  update();
  fit();
  setLang();
}
function parseOBJ(text) {
  const parsed = new T.OBJLoader().parse(text),
    root = new T.Group();
  parsed.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    if (p.count < 3 || p.count % 3 || !p.array.every(Number.isFinite))
      throw Error(tr("invalid"));
    root.add(new T.Mesh(o.geometry, material));
  });
  if (!root.children.length) throw Error(tr("invalid"));
  return root;
}
$("choose").onclick = () => $("file").click();
$("file").onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  if (f.size > 8 * 1024 * 1024) {
    $("status").textContent = {
      ru: "Максимальный размер OBJ — 8 МиБ",
      en: "Maximum OBJ size: 8 MiB",
      hy: "OBJ-ի առավելագույն չափը՝ 8 ՄիԲ",
    }[lang];
    e.target.value = "";
    return;
  }
  try {
    install(parseOBJ(await f.text()), f.name);
  } catch (err) {
    $("status").textContent = tr("invalid");
  }
  e.target.value = "";
};
$("fit").onclick = fit;
for (const id of ["scale", "unit", "turn"])
  $(id).onchange = () => {
    if (update()) fit();
  };
for (const id of ["solid", "wire"])
  $(id).onclick = () => {
    material.wireframe = id === "wire";
    $("solid").setAttribute("aria-pressed", String(!material.wireframe));
    $("wire").setAttribute("aria-pressed", String(material.wireframe));
    draw();
  };
$("format").onchange = () => {
  $("formatHint").textContent = tr($("format").value);
  $("status").textContent = "";
};
async function asRhino(exportGroup) {
  rhinoPromise ??= import("./rhino.mjs")
    .then((m) =>
      m.default({
        locateFile: () => new URL("./rhino3dm.wasm", import.meta.url).href,
      }),
    )
    .catch((e) => {
      rhinoPromise = null;
      throw e;
    });
  const R = await rhinoPromise,
    doc = new R.File3dm();
  try {
    doc.settings().modelUnitSystem = R.UnitSystem.Millimeters;
    exportGroup.updateMatrixWorld(true);
    exportGroup.traverse((obj) => {
      if (!obj.isMesh) return;
      const geo = obj.geometry.clone().applyMatrix4(obj.matrixWorld),
        mesh = R.Mesh.createFromThreejsJSON({ data: geo.toJSON().data });
      try {
        doc.objects().addMesh(mesh, null);
      } finally {
        mesh.delete();
        geo.dispose();
      }
    });
    return doc.toByteArray();
  } finally {
    doc.delete();
  }
}
$("download").onclick = async () => {
  if (!update()) return;
  const button = $("download");
  button.disabled = true;
  $("status").textContent = tr("wait");
  const format = $("format").value,
    copy = model.clone(true),
    exportMat = material.clone();
  exportMat.wireframe = false;
  copy.traverse((o) => {
    if (o.isMesh) o.material = exportMat;
  });
  try {
    let bytes;
    copy.scale.multiplyScalar(exportScaleFromMillimeters(format));
    if (format === "glb") {
      copy.updateMatrixWorld(true);
      bytes = await new T.GLTFExporter().parseAsync(copy, { binary: true });
    } else if (format === "stl") {
      copy.updateMatrixWorld(true);
      bytes = new T.STLExporter().parse(copy, { binary: true });
    } else bytes = await asRhino(copy);
    const blob = new Blob([bytes], {
        type:
          format === "glb" ? "model/gltf-binary" : "application/octet-stream",
      }),
      url = URL.createObjectURL(blob),
      link = document.createElement("a");
    link.href = url;
    link.download =
      (filename.replace(/\.obj$/i, "") || "3Day-twisted-band") + "." + format;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    $("status").textContent = tr("ready");
  } catch (e) {
    console.error(e);
    $("status").textContent = tr("error");
  } finally {
    exportMat.dispose();
    button.disabled = false;
  }
};
install(sample(), "");
const preset = query.get("model");
if (["faceted-band", "fluted-band", "twist-vase"].includes(preset)) {
  try {
    const r = await fetch("/models/" + preset + ".obj");
    if (!r.ok) throw Error();
    install(parseOBJ(await r.text()), preset + ".obj");
  } catch {
    $("status").textContent = tr("error");
  }
}
if (
  ["faceted-band", "fluted-band", "twist-vase"].includes(preset) &&
  controls
) {
  const values = query.get("angle")?.split(",").map(Number);
  if (
    values?.length === 3 &&
    values.every(Number.isFinite) &&
    Math.hypot(...values) > 0.9
  ) {
    const d = camera.position.distanceTo(controls.target);
    camera.position
      .copy(controls.target)
      .addScaledVector(new T.Vector3(...values).normalize(), d);
    controls.update();
    draw();
  }
  const ask = document.createElement("button");
  ask.textContent =
    lang === "hy"
      ? "Հարցնել այս տեսանկյան մասին"
      : lang === "en"
        ? "Ask about this view"
        : "Спросить об этом ракурсе";
  ask.onclick = () => {
    const dir = camera.position
      .clone()
      .sub(controls.target)
      .normalize()
      .toArray()
      .map((v) => v.toFixed(4))
      .join(",");
    location.href = "/model/" + preset + "?lang=" + lang + "&angle=" + dir;
  };
  document.querySelector(".viewbar").append(ask);
}
