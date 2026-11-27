import * as T from "./studio-assets/three.js";
class RingExhibit extends HTMLElement {
  async connectedCallback() {
    const abort = new AbortController();
    this.stop = abort;
    try {
      const response = await fetch(this.dataset.src, { signal: abort.signal });
      if (!response.ok) throw Error();
      const object = new T.OBJLoader().parse(await response.text());
      if (abort.signal.aborted) return;
      let renderer;
      try {
        renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
      } catch {
        this.release = softwareView(this, object);
        this.dataset.ready = "true";
        return;
      }
      const clean = [];
      this.release = () => clean.reverse().forEach((fn) => fn());
      clean.push(
        () => renderer.dispose(),
        () => renderer.domElement.remove(),
      );
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.35;
      const scene = new T.Scene(),
        camera = new T.PerspectiveCamera(34, 1, 0.1, 200),
        env = new T.RoomEnvironment(),
        gen = new T.PMREMGenerator(renderer),
        map = gen.fromScene(env, 0.04);
      env.dispose();
      gen.dispose();
      scene.environment = map.texture;
      clean.push(() => map.dispose());
      const mat = new T.MeshStandardMaterial({
        color: 0xd9b57d,
        metalness: 1,
        roughness: 0.22,
        side: T.DoubleSide,
      });
      object.traverse((m) => {
        if (m.isMesh) {
          m.material.dispose?.();
          m.material = mat;
          clean.push(() => m.geometry.dispose());
        }
      });
      clean.push(() => mat.dispose());
      object.rotation.set(-0.95, 0.25, -0.38);
      scene.add(object);
      this.append(renderer.domElement);
      const controls = new T.OrbitControls(camera, renderer.domElement);
      controls.enableZoom = false;
      controls.enablePan = false;
      clean.push(() => controls.dispose());
      const draw = () => renderer.render(scene, camera);
      controls.addEventListener("change", draw);
      const resize = new ResizeObserver(() => {
        const w = this.clientWidth,
          h = this.clientHeight;
        if (!w || !h) return;
        camera.aspect = w / h;
        camera.position.setLength(44 / Math.min(1, w / h));
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        draw();
      });
      camera.position.set(0, 0, 44);
      resize.observe(this);
      clean.push(() => resize.disconnect());
      this.onpointermove = (e) => {
        if (
          e.pointerType !== "mouse" ||
          e.buttons ||
          matchMedia("(prefers-reduced-motion: reduce)").matches
        )
          return;
        const r = this.getBoundingClientRect();
        object.rotation.y = 0.25 + ((e.clientX - r.left) / r.width - 0.5) * 0.6;
        object.rotation.x =
          -0.95 + ((e.clientY - r.top) / r.height - 0.5) * 0.3;
        draw();
      };
      this.dataset.ready = "true";
    } catch {
      if (!abort.signal.aborted)
        this.dispatchEvent(new Event("viewererror", { bubbles: true }));
    }
  }
  disconnectedCallback() {
    this.stop?.abort();
    this.release?.();
    this.onpointermove = null;
  }
}
if (!customElements.get("ring-exhibit"))
  customElements.define("ring-exhibit", RingExhibit);
function softwareView(host, object) {
  const canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d");
  host.append(canvas);
  const triangles = [];
  object.traverse((mesh) => {
    const pos = mesh.geometry?.attributes.position;
    if (!pos) return;
    for (let i = 0; i + 2 < pos.count; i += 3)
      triangles.push(
        [i, i + 1, i + 2].map((j) => [pos.getX(j), pos.getY(j), pos.getZ(j)]),
      );
  });
  let rx = -0.85,
    ry = 0.35,
    drag = null,
    tilt = 0,
    frame = 0;
  function paint() {
    frame = 0;
    const w = canvas.width,
      h = canvas.height,
      scale = Math.min(w, h) / 29,
      c = Math.cos(rx),
      s = Math.sin(rx),
      a = Math.cos(ry + tilt),
      b = Math.sin(ry + tilt);
    ctx.clearRect(0, 0, w, h);
    const faces = triangles.map((tri) => {
      const v = tri.map(([x, y, z]) => {
        const X = a * x + b * z,
          Z = -b * x + a * z;
        return [X, y * c - Z * s, y * s + Z * c];
      });
      return { v, z: v[0][2] + v[1][2] + v[2][2] };
    });
    faces.sort((a, b) => a.z - b.z);
    for (const { v } of faces) {
      const [p, q, r] = v,
        u = q.map((x, i) => x - p[i]),
        v2 = r.map((x, i) => x - p[i]),
        n = [
          u[1] * v2[2] - u[2] * v2[1],
          u[2] * v2[0] - u[0] * v2[2],
          u[0] * v2[1] - u[1] * v2[0],
        ],
        len = Math.hypot(...n) || 1;
      const light =
        0.23 +
        0.55 * Math.abs((n[0] * 0.45 - n[1] * 0.7 + n[2] * 0.35) / len) +
        0.26 * Math.pow(Math.abs(n[1] / len), 9);
      ctx.fillStyle =
        "rgb(" +
        [245, 203, 144].map((x) => Math.min(255, x * light)).join(",") +
        ")";
      ctx.beginPath();
      for (const [x, y] of v) ctx.lineTo(w / 2 + x * scale, h / 2 - y * scale);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = ctx.fillStyle;
      ctx.lineWidth = 0.55;
      ctx.stroke();
    }
  }
  const refresh = () => {
    if (!frame) frame = requestAnimationFrame(paint);
  };
  const resize = new ResizeObserver(() => {
    const ratio = Math.min(devicePixelRatio, 1.5);
    canvas.width = Math.max(1, host.clientWidth * ratio);
    canvas.height = Math.max(1, host.clientHeight * ratio);
    refresh();
  });
  resize.observe(host);
  canvas.style.touchAction = "none";
  canvas.onpointerdown = (e) => {
    drag = [e.clientX, e.clientY];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (drag) {
      ry += (e.clientX - drag[0]) * 0.01;
      rx += (e.clientY - drag[1]) * 0.01;
      drag = [e.clientX, e.clientY];
    } else if (
      e.pointerType === "mouse" &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      tilt = (e.offsetX / canvas.clientWidth - 0.5) * 0.5;
    } else return;
    refresh();
  };
  canvas.onlostpointercapture = () => (drag = null);
  return () => {
    resize.disconnect();
    cancelAnimationFrame(frame);
    canvas.remove();
    object.traverse((m) => m.geometry?.dispose());
  };
}
