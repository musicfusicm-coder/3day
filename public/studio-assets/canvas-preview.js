import { Vector3 } from "./three.js";

// A CPU preview for small OBJ meshes when WebGL 2 is unavailable.
export function canvasPainter(canvas, model) {
  const ctx = canvas.getContext("2d");
  const faces = [];
  const meshes = model.children;
  if (
    !ctx ||
    meshes.reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0) >
      12000
  )
    throw Error("Mesh requires WebGL");
  for (const mesh of meshes) {
    const positions = mesh.geometry.attributes.position;
    for (let i = 0; i < positions.count; i += 3) {
      const points = [0, 1, 2].map((j) =>
        new Vector3().fromBufferAttribute(positions, i + j),
      );
      const [a, b, c] = points;
      const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      faces.push({
        points,
        normal,
        screen: points.map(() => new Vector3()),
        depth: 0,
      });
    }
  }
  const normal = new Vector3();
  return function draw(camera, wire) {
    camera.updateMatrixWorld();
    const w = canvas.width,
      h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    for (const face of faces) {
      face.depth = 0;
      for (let i = 0; i < 3; i++) {
        const p = face.screen[i].copy(face.points[i]).project(camera);
        face.depth += p.z;
        p.x = ((p.x + 1) * w) / 2;
        p.y = ((1 - p.y) * h) / 2;
      }
    }
    faces.sort((a, b) => b.depth - a.depth);
    ctx.lineWidth = wire ? 0.8 : 0.65;
    ctx.lineJoin = "round";
    for (const face of faces) {
      if (face.screen.some((p) => p.z < -1 || p.z > 1)) continue;
      const [a, b, c] = face.screen;
      normal.copy(face.normal).transformDirection(camera.matrixWorldInverse);
      if (normal.z < 0) normal.negate();
      const strength =
        0.34 +
        0.66 * Math.max(0, -0.34 * normal.x + 0.72 * normal.y + 0.6 * normal.z);
      const shine = 45 * Math.pow(Math.max(0, normal.z), 12);
      const rgb = [213, 188, 145].map((v) =>
        Math.min(255, Math.round(v * strength + shine)),
      );
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.closePath();
      ctx.fillStyle = wire ? "#20221f" : "rgb(" + rgb.join(",") + ")";
      ctx.strokeStyle = wire ? "#d4c6ae" : ctx.fillStyle;
      ctx.fill();
      ctx.stroke();
    }
  };
}
