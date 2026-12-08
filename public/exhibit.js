import * as T from "./studio-assets/three.js";
class RingExhibit extends HTMLElement {
  static get observedAttributes() {
    return ["data-spin"];
  }
  attributeChangedCallback() {
    this.animateView?.();
  }
  async connectedCallback() {
    const abort = new AbortController();
    this.stop = abort;
    let yaw = 0,
      pitch = 0,
      zoom = 1,
      velocity = 0,
      frame = 0,
      pointer = null,
      lastX,
      lastY,
      lastTime;
    const render = () => this.redraw?.(yaw, pitch, zoom);
    const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
    const options = { signal: abort.signal };
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const tick = (time) => {
      frame = 0;
      const dt = Math.min(40, time - lastTime || 16);
      lastTime = time;
      if (pointer !== null || document.hidden || !this.isConnected) return;
      if (this.dataset.spin === "true") yaw += dt * 0.00045;
      else if (!motion.matches && Math.abs(velocity) > 0.00003) {
        yaw += velocity * dt;
        velocity *= Math.exp(-dt / 150);
      } else return;
      render();
      frame = requestAnimationFrame(tick);
    };
    this.animateView = () => {
      if (!frame) {
        lastTime = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
    this.resetView = () => {
      yaw = pitch = velocity = 0;
      zoom = 1;
      render();
    };
    this.addEventListener(
      "pointerdown",
      (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        this.setPointerCapture(e.pointerId);
        pointer = e.pointerId;
        lastX = e.clientX;
        lastY = e.clientY;
        lastTime = performance.now();
        velocity = 0;
      },
      options,
    );
    this.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerId !== pointer) return;
        const delta = (e.clientX - lastX) * 0.009,
          now = performance.now();
        velocity = clamp(delta / Math.max(8, now - lastTime), -0.012, 0.012);
        yaw += delta;
        pitch = clamp(pitch + (e.clientY - lastY) * 0.009, -1.55, 1.55);
        lastX = e.clientX;
        lastY = e.clientY;
        lastTime = now;
        render();
      },
      options,
    );
    this.addEventListener(
      "lostpointercapture",
      () => {
        pointer = null;
        if (performance.now() - lastTime > 80) velocity = 0;
        this.animateView();
      },
      options,
    );
    this.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        zoom = clamp(zoom * Math.exp(-Math.sign(e.deltaY) * 0.09), 0.55, 2.5);
        render();
      },
      { ...options, passive: false },
    );
    this.addEventListener("dblclick", this.resetView, options);
    this.addEventListener(
      "keydown",
      (e) => {
        const step = e.shiftKey ? 0.24 : 0.12;
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          yaw -= step;
          render();
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          yaw += step;
          render();
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          pitch = clamp(pitch - step, -1.55, 1.55);
          render();
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          pitch = clamp(pitch + step, -1.55, 1.55);
          render();
        } else if (e.key === "+" || e.key === "=") {
          e.preventDefault();
          zoom = clamp(zoom * 1.12, 0.55, 2.5);
          render();
        } else if (e.key === "-" || e.key === "_") {
          e.preventDefault();
          zoom = clamp(zoom / 1.12, 0.55, 2.5);
          render();
        } else if (e.key === "0" || e.key === "r" || e.key === "R") {
          e.preventDefault();
          this.resetView();
        }
      },
      options,
    );
    document.addEventListener("visibilitychange", this.animateView, options);
    abort.signal.addEventListener("abort", () => cancelAnimationFrame(frame));
    this.animateView();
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
      const draw = (y = yaw, x = pitch, z = zoom) => {
        scene.rotation.set(x, y, 0, "XYZ");
        camera.zoom = z;
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
      };
      this.redraw = draw;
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
      this.dataset.ready = "true";
    } catch {
      if (!abort.signal.aborted)
        this.dispatchEvent(new Event("viewererror", { bubbles: true }));
    }
  }
  disconnectedCallback() {
    this.stop?.abort();
    this.release?.();
    this.redraw = this.animateView = this.resetView = null;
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
    zoom = 1;
  let frame = 0;
  function paint() {
    frame = 0;
    const w = canvas.width,
      h = canvas.height,
      scale = (Math.min(w, h) * zoom) / 29,
      c = Math.cos(rx),
      s = Math.sin(rx),
      a = Math.cos(ry),
      b = Math.sin(ry);
    ctx.clearRect(0, 0, w, h);
    const faces = triangles.map((tri) => {
      const v = tri.map(([x, y, z]) => {
        const Y = y * c - z * s,
          Z = y * s + z * c;
        return [a * x + b * Z, Y, -b * x + a * Z];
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
  host.redraw = (yaw, pitch, scale) => {
    rx = -0.85 + pitch;
    ry = 0.35 + yaw;
    zoom = scale;
    refresh();
  };
  return () => {
    resize.disconnect();
    cancelAnimationFrame(frame);
    canvas.remove();
    object.traverse((m) => m.geometry?.dispose());
  };
}
