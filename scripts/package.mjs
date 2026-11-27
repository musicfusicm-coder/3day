import { siteOrigin } from "../config/site.mjs";
import fs from "node:fs/promises";

await fs.rm("dist", { recursive: true, force: true });
await fs.mkdir("dist/server", { recursive: true });
await fs.mkdir("dist/.openai", { recursive: true });
await fs.cp("out", "dist/client", { recursive: true });
await fs.copyFile(".openai/hosting.json", "dist/.openai/hosting.json");
await fs.cp("drizzle", "dist/.openai/drizzle", { recursive: true });
const worker =
  (await fs.readFile("indexed-store.js", "utf8")) +
  "\n" +
  (await fs.readFile("market-worker.js", "utf8")).replace(/^import[^;]+;/, "");
await fs.writeFile(
  "dist/server/index.js",
  worker +
    "\nexport default {async fetch(request,env){env={...env,SITE_ORIGIN:env.SITE_ORIGIN||" +
    JSON.stringify(siteOrigin) +
    '};const u=new URL(request.url); if(request.method==="GET" && ["/u/","/model/"].some(p=>u.pathname.startsWith(p))){u.pathname="/market.html";return env.ASSETS.fetch(new Request(u,request))}return await market(request,env) || env.ASSETS.fetch(request)}};',
);
await fs.writeFile(
  "dist/server/wrangler.json",
  JSON.stringify({
    main: "index.js",
    compatibility_date: process.env.WORKER_COMPATIBILITY_DATE || "2026-05-15",
    d1_databases: [
      {
        binding: "DB",
        database_name: "site-creator-d1",
        database_id: "00000000-0000-4000-8000-000000000000",
      },
    ],
    assets: { directory: "../client", binding: "ASSETS" },
    r2_buckets: [
      {
        binding: "BUCKET",
        bucket_name: process.env.R2_BUCKET_NAME || "site-creator-r2",
      },
    ],
  }),
);
for (const lang of ["ru", "en", "hy"]) {
  for (const section of ["jobs", "studio", "market"]) {
    const path = "dist/client/" + lang + "/" + section;
    await fs.rename(path, path + ".html");
    await fs.mkdir(path);
    await fs.rename(path + ".html", path + "/index.html");
  }
}
