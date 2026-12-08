import * as T from "./three.js";
export function parseOBJ(text, material, invalidMessage) {
  const parsed = new T.OBJLoader().parse(text),
    root = new T.Group();
  parsed.traverse((o) => {
    if (o.material) {
      for (const source of [].concat(o.material)) source.dispose();
    }
    if (!o.isMesh) {
      o.geometry?.dispose();
      return;
    }
    const p = o.geometry.attributes.position;
    if (p.count < 3 || p.count % 3 || !p.array.every(Number.isFinite))
      throw Error(invalidMessage);
    root.add(new T.Mesh(o.geometry, material));
  });
  if (!root.children.length) throw Error(invalidMessage);
  return root;
}
