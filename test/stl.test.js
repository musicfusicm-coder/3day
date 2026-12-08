import test from "node:test";
import assert from "node:assert/strict";
import { parseSTL } from "../public/studio-assets/stl-mesh.js";
test("STL preserves triangle coordinates in ASCII and binary including solid-prefixed binary", () => {
  const coords = [0, 0, 0, 2, 0, 0, 0, 3, 0];
  const ascii = new TextEncoder().encode(
    "solid ring\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 2 0 0\nvertex 0 3 0\nendloop\nendfacet\nendsolid ring",
  ).buffer;
  const binary = new ArrayBuffer(134);
  new Uint8Array(binary).set(new TextEncoder().encode("solid ring"));
  const view = new DataView(binary);
  view.setUint32(80, 1, true);
  coords.forEach((n, i) => view.setFloat32(96 + i * 4, n, true));
  for (const data of [ascii, binary])
    assert.deepEqual(
      [...parseSTL(data).children[0].geometry.attributes.position.array],
      coords,
    );
  assert.throws(() => parseSTL(binary.slice(0, 100)));
  view.setFloat32(96, Infinity, true);
  assert.throws(() => parseSTL(binary));
});
