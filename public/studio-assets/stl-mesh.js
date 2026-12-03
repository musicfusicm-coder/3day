import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
} from "./three.js";

// Binary STL can also start with "solid". Its triangle count determines the layout.
export function parseSTL(buffer, material, invalidMessage = "Invalid STL") {
  const view = new DataView(buffer);
  const count = buffer.byteLength >= 84 ? view.getUint32(80, true) : 0;
  let positions;
  if (count > 0 && 84 + count * 50 === buffer.byteLength) {
    positions = new Float32Array(count * 9);
    for (let face = 0; face < count; face++)
      for (let axis = 0; axis < 9; axis++) {
        positions[face * 9 + axis] = view.getFloat32(
          96 + face * 50 + axis * 4,
          true,
        );
      }
  } else {
    const source = new TextDecoder().decode(buffer);
    if (!/^\s*solid\b/i.test(source) || !/^\s*endsolid\b/im.test(source))
      throw Error(invalidMessage);
    positions = [];
    for (const facet of source.matchAll(
      /\bfacet\s+normal\b([\s\S]*?)\bendfacet\b/gi,
    )) {
      const vertices = Array.from(
        facet[1].matchAll(/\bvertex\s+(\S+)\s+(\S+)\s+(\S+)/gi),
      );
      if (vertices.length !== 3) throw Error(invalidMessage);
      for (const vertex of vertices)
        positions.push(...vertex.slice(1).map(Number));
    }
  }
  const attribute = new Float32BufferAttribute(positions, 3);
  if (!attribute.count || !attribute.array.every(Number.isFinite))
    throw Error(invalidMessage);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", attribute);
  geometry.computeVertexNormals();
  return new Group().add(new Mesh(geometry, material));
}
