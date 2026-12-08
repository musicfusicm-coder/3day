import * as T from "./three.js";
import { canvasPainter } from "./canvas-preview.js";
import { parseSTL } from "./stl-mesh.js";
import { parseOBJ } from "./obj-mesh.js";
export function createViewer(stage, payload, label, format = "obj") {
  const material = new T.MeshStandardMaterial({
    color: 0xc7ae88,
    metalness: 0.82,
    roughness: 0.29,
    side: T.DoubleSide,
  });
  let model, renderer, controls, target, observer, environment, generator;
  const canvas = document.createElement("canvas");
  function dispose() {
    observer?.disconnect();
    controls?.dispose();
    model?.traverse((node) => node.geometry?.dispose());
    material.dispose();
    target?.dispose();
    environment?.dispose();
    generator?.dispose();
    if (renderer) {
      renderer.dispose();
      renderer.forceContextLoss();
    }
    canvas.remove();
  }
  try {
    model =
      format === "stl"
        ? parseSTL(payload, material)
        : parseOBJ(payload, material, "Invalid OBJ");
    const scene = new T.Scene();
    scene.add(model);
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
    let paint;
    if (gl) {
      renderer = new T.WebGLRenderer({
        canvas,
        context: gl,
        alpha: true,
        antialias: true,
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.3;
    } else {
      paint = canvasPainter(canvas, model);
    }
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", label);
    stage.append(canvas);
    const camera = new T.PerspectiveCamera(38, 1, 0.01, 1000);
    controls = new T.OrbitControls(camera, canvas);
    if (renderer) {
      environment = new T.RoomEnvironment();
      generator = new T.PMREMGenerator(renderer);
      target = generator.fromScene(environment, 0.05);
      scene.environment = target.texture;
      environment.dispose();
      environment = null;
      generator.dispose();
      generator = null;
    }
    const box = new T.Box3().setFromObject(model);
    const center = box.getCenter(new T.Vector3()),
      radius = Math.max(box.getSize(new T.Vector3()).length() / 2, 1e-5);
    const draw = () =>
      renderer
        ? renderer.render(scene, camera)
        : paint(camera, material.wireframe);
    function fit() {
      const width = Math.max(1, stage.clientWidth),
        height = Math.max(1, stage.clientHeight);
      if (renderer) renderer.setSize(width, height, false);
      else {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      camera.aspect = width / height;
      const halfFov = Math.atan(
        Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, camera.aspect),
      );
      const distance = (radius / Math.sin(halfFov)) * 1.08;
      camera.near = radius / 1000;
      camera.far = distance * 100;
      controls.minDistance = radius / 10;
      controls.maxDistance = distance * 10;
      controls.target.copy(center);
      camera.position
        .copy(center)
        .addScaledVector(new T.Vector3(0.65, 0.5, 0.9).normalize(), distance);
      camera.updateProjectionMatrix();
      controls.update();
      draw();
    }
    controls.addEventListener("change", draw);
    fit();
    observer = new ResizeObserver(fit);
    observer.observe(stage);
    return {
      fit,
      dispose,
      toggleWireframe() {
        material.wireframe = !material.wireframe;
        draw();
        return material.wireframe;
      },
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
