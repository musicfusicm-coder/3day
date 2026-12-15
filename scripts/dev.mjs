import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import next from "next";
import { market } from "../market-worker.js";
import { detailPage } from "../worker/detail-pages.js";
import { moderation } from "../worker/moderation.js";
import { createLocalBucket, seedLocalBucket } from "./local-bucket.mjs";

const args = process.argv.slice(2);
const isProd = args.includes("--prod");
const portIdx = args.findIndex((a) => a === "--port" || a === "-p");
const port =
  Number(process.env.PORT) ||
  (portIdx >= 0 ? Number(args[portIdx + 1]) : 3000) ||
  3000;
const host = "0.0.0.0";
const rootDir = process.cwd();

const bucket = createLocalBucket();
await seedLocalBucket(bucket, rootDir);

let cachedShells = null;
async function getDetailShells() {
  if (cachedShells && isProd) return cachedShells;
  const raw = await fs.readFile(
    path.join(rootDir, ".sites-runtime/pages/detail-shells.json"),
    "utf8",
  );
  cachedShells = JSON.parse(raw);
  return cachedShells;
}

function parseCookies(header = "") {
  const out = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    out[part.slice(0, idx).trim()] = decodeURIComponent(
      part.slice(idx + 1).trim(),
    );
  }
  return out;
}

function safeReturnTo(value) {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//")
  )
    return "/ru/market/";
  return value;
}

function resolveOrigin(req) {
  const originHeader = req.headers.origin;
  const forwardedHost = req.headers["x-forwarded-host"];
  const hostHeader =
    (Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost) ||
    req.headers.host ||
    `localhost:${port}`;
  const forwardedProto = req.headers["x-forwarded-proto"];
  let proto =
    (Array.isArray(forwardedProto) ? forwardedProto[0] : forwardedProto) ||
    "http";
  if (originHeader) {
    try {
      const parsed = new URL(originHeader);
      if (parsed.host === hostHeader) proto = parsed.protocol.replace(":", "");
    } catch {
      // Ignore malformed Origin header
    }
  }
  return `${proto}://${hostHeader}`;
}

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".obj": "text/plain; charset=utf-8",
  ".stl": "application/octet-stream",
  ".wasm": "application/wasm",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

async function serveStaticFrom(baseDir, reqPath, res) {
  let cleanPath = decodeURIComponent(reqPath.split("?")[0]);
  if (cleanPath.endsWith("/")) cleanPath += "index.html";
  const resolved = path.resolve(baseDir, "." + cleanPath);
  if (!resolved.startsWith(path.resolve(baseDir))) return false;
  let target = resolved;
  try {
    const stat = await fs.stat(target);
    if (stat.isDirectory()) target = path.join(target, "index.html");
    const data = await fs.readFile(target);
    const ext = path.extname(target).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
    });
    res.end(data);
    return true;
  } catch {
    return false;
  }
}

function isWorkerPath(pathname) {
  return (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/model/") ||
    pathname.startsWith("/u/") ||
    /^\/(?:market|jobs|studio)\.html$/.test(pathname) ||
    pathname === "/signin-with-chatgpt" ||
    pathname === "/signout-local"
  );
}

let nextHandle = null;
if (!isProd) {
  const app = next({ dev: true, hostname: host, port });
  await app.prepare();
  nextHandle = app.getRequestHandler();
}

const server = http.createServer(async (req, res) => {
  try {
    const origin = resolveOrigin(req);
    const url = new URL(req.url || "/", origin);

    if (url.pathname === "/signin-with-chatgpt") {
      const target = safeReturnTo(url.searchParams.get("return_to"));
      res.writeHead(302, {
        Location: target,
        "Set-Cookie":
          "3day_demo_uid=demo-studio-creator; Path=/; HttpOnly; SameSite=Lax",
      });
      res.end();
      return;
    }

    if (url.pathname === "/signout-local") {
      const target = safeReturnTo(url.searchParams.get("return_to"));
      res.writeHead(302, {
        Location: target,
        "Set-Cookie":
          "3day_demo_uid=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax",
      });
      res.end();
      return;
    }

    if (url.pathname === "/api/session") {
      const cookies = parseCookies(req.headers.cookie);
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(
        JSON.stringify({
          signedIn: Boolean(cookies["3day_demo_uid"]),
          authorHint: cookies["3day_demo_uid"] ? "Studio Creator" : null,
        }),
      );
      return;
    }

    if (isWorkerPath(url.pathname)) {
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) {
        if (v === undefined) continue;
        if (Array.isArray(v)) {
          for (const item of v) headers.append(k, item);
        } else {
          headers.set(k, v);
        }
      }
      const cookies = parseCookies(req.headers.cookie);
      if (
        cookies["3day_demo_uid"] &&
        !headers.get("oai-authenticated-user-id")
      ) {
        headers.set("oai-authenticated-user-id", cookies["3day_demo_uid"]);
      }

      const hasBody = !["GET", "HEAD"].includes(req.method || "GET");
      const webReq = new Request(url.toString(), {
        method: req.method,
        headers,
        body: hasBody ? Readable.toWeb(req) : undefined,
        ...(hasBody ? { duplex: "half" } : {}),
      });

      const env = {
        BUCKET: bucket,
        FILES: bucket,
        SITE_ORIGIN: origin,
        MODEL_UPLOAD_LIMIT: process.env.MODEL_UPLOAD_LIMIT || "20",
        OFFICIAL_PROFILE_ID: process.env.OFFICIAL_PROFILE_ID || "",
        ADMIN_PROFILE_ID: process.env.ADMIN_PROFILE_ID || "",
        ADMIN_PROFILE_IDS: process.env.ADMIN_PROFILE_IDS || "",
      };

      const shells = await getDetailShells();
      const response =
        (await moderation(webReq, env)) ||
        (await detailPage(webReq, env, shells)) ||
        (await market(webReq, env));

      if (response) {
        const outHeaders = {};
        response.headers.forEach((value, key) => {
          outHeaders[key] = value;
        });
        res.writeHead(response.status, outHeaders);
        if (response.body && req.method !== "HEAD") {
          const buf = Buffer.from(await response.arrayBuffer());
          res.end(buf);
        } else {
          res.end();
        }
        return;
      }
    }

    if (!isProd && nextHandle) {
      await nextHandle(req, res);
      return;
    }

    const served =
      (await serveStaticFrom(path.join(rootDir, "out"), url.pathname, res)) ||
      (await serveStaticFrom(path.join(rootDir, "public"), url.pathname, res));
    if (!served) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
    }
  } catch (err) {
    console.error("[3Day server error]", err);
    if (!res.headersSent) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    }
    res.end("Internal Server Error");
  }
});

server.listen(port, host, () => {
  console.log(`3Day server listening on http://${host}:${port}`);
});
