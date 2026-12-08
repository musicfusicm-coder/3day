import fs from "node:fs/promises";
import path from "node:path";

function toUint8Array(value) {
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (ArrayBuffer.isView(value))
    return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  if (typeof value === "string") return new TextEncoder().encode(value);
  return null;
}

async function readAll(value) {
  const direct = toUint8Array(value);
  if (direct) return direct;
  if (value && typeof value.getReader === "function") {
    const reader = value.getReader();
    const chunks = [];
    let total = 0;
    while (true) {
      const { done, value: chunk } = await reader.read();
      if (done) break;
      chunks.push(chunk);
      total += chunk.byteLength;
    }
    const out = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) {
      out.set(c, offset);
      offset += c.byteLength;
    }
    return out;
  }
  return new Uint8Array(0);
}

function makeObject(entry) {
  return {
    key: entry.key,
    etag: entry.etag,
    size: entry.bytes.byteLength,
    httpMetadata: entry.httpMetadata || {},
    body: new ReadableStream({
      start(controller) {
        controller.enqueue(entry.bytes);
        controller.close();
      },
    }),
    async arrayBuffer() {
      return entry.bytes.slice().buffer;
    },
    async text() {
      return new TextDecoder().decode(entry.bytes);
    },
    async json() {
      return JSON.parse(new TextDecoder().decode(entry.bytes));
    },
  };
}

export function createLocalBucket() {
  const store = new Map();
  let seq = 1;

  const bucket = {
    async get(key) {
      const entry = store.get(key);
      return entry ? makeObject(entry) : null;
    },
    async head(key) {
      const entry = store.get(key);
      return entry
        ? {
            key: entry.key,
            etag: entry.etag,
            size: entry.bytes.byteLength,
            httpMetadata: entry.httpMetadata || {},
          }
        : null;
    },
    async put(key, value, options = {}) {
      const existing = store.get(key);
      if (options.onlyIf) {
        if (options.onlyIf instanceof Headers) {
          if (options.onlyIf.get("If-None-Match") === "*" && existing)
            return null;
        } else if (
          options.onlyIf.etagMatches !== undefined &&
          existing?.etag !== options.onlyIf.etagMatches
        ) {
          return null;
        }
      }
      const bytes = await readAll(value);
      const etag = "local-" + seq++;
      const entry = {
        key,
        bytes,
        etag,
        httpMetadata: options.httpMetadata || {},
      };
      store.set(key, entry);
      return { key, etag, size: bytes.byteLength };
    },
    async delete(keys) {
      const list = Array.isArray(keys) ? keys : [keys];
      for (const k of list) store.delete(k);
    },
    async list({ prefix = "", limit = 1000, cursor } = {}) {
      const matching = [...store.values()]
        .filter((e) => e.key.startsWith(prefix))
        .sort((a, b) => a.key.localeCompare(b.key));
      const start = cursor ? Number(cursor) || 0 : 0;
      const slice = matching.slice(start, start + limit);
      const next = start + slice.length;
      return {
        objects: slice.map((e) => ({
          key: e.key,
          etag: e.etag,
          size: e.bytes.byteLength,
          httpMetadata: e.httpMetadata || {},
        })),
        truncated: next < matching.length,
        cursor: next < matching.length ? String(next) : undefined,
      };
    },
  };

  return bucket;
}

export async function seedLocalBucket(bucket, rootDir) {
  const existing = await bucket.list({ prefix: "catalog/", limit: 1 });
  if (existing.objects.length > 0) return;

  const tryRead = async (relPath) => {
    try {
      return await fs.readFile(path.join(rootDir, relPath));
    } catch {
      return null;
    }
  };

  const samples = [
    {
      id: "11111111-1111-4111-8111-111111111111",
      title: "Armenian Filigree Signet",
      author: "Ani Sargsyan",
      profile:
        "1111111111111111111111111111111111111111111111111111111111111111",
      category: "jewelry",
      mode: "free",
      license: "cc-by-4",
      price: 0,
      format: "obj",
      description:
        "Signet bezel CAD study with 1.4 mm wall thickness and clean bevels for lost-wax casting.",
      date: "2026-11-20T10:00:00.000Z",
      coverFile: "public/models/faceted-band.webp",
      modelFile: "public/models/faceted-band.obj",
      bio: {
        bio: "Jewelry CAD specialist in Yerevan · Rhino 8, MatrixGold & ZBrush.",
        software: "Rhino 8 · MatrixGold · KeyShot",
        contact: "",
      },
    },
    {
      id: "22222222-2222-4222-8222-222222222222",
      title: "Pavé Cathedral Shank 17mm",
      author: "Narek Petrosyan",
      profile:
        "2222222222222222222222222222222222222222222222222222222222222222",
      category: "jewelry",
      mode: "paid",
      license: "commercial",
      price: 18500,
      format: "stl",
      description:
        "Production-ready cathedral solitaire ring geometry. Inner diameter 17.0 mm, 0.85 mm prong seats.",
      date: "2026-11-22T12:30:00.000Z",
      coverFile: "public/models/fluted-band.webp",
      modelFile: "public/models/fluted-band.obj",
      email: "narek-atelier@example.com",
      bio: {
        bio: "Fine jewelry prototyping & micro-pavé geometry.",
        software: "MatrixGold · Rhino · SolidWorks",
        contact: "",
      },
    },
  ];

  for (const s of samples) {
    const coverBytes = await tryRead(s.coverFile);
    const modelBytes = await tryRead(s.modelFile);
    if (!coverBytes || !modelBytes) continue;
    await bucket.put("covers/" + s.id, coverBytes, {
      httpMetadata: { contentType: "image/webp" },
    });
    await bucket.put("files/" + s.id, modelBytes);
    await bucket.put(
      "catalog/" + s.id,
      JSON.stringify({
        id: s.id,
        title: s.title,
        author: s.author,
        profile: s.profile,
        category: s.category,
        mode: s.mode,
        license: s.license,
        price: s.price,
        format: s.format,
        description: s.description,
        date: s.date,
        size: modelBytes.byteLength,
        email: s.email || "",
      }),
    );
    await bucket.put("bio/" + s.profile, JSON.stringify(s.bio));
  }
}
