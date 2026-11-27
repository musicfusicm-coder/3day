import fs from "node:fs/promises";

await fs.rm("dist", { recursive: true, force: true });
await fs.mkdir("dist/server", { recursive: true });
await fs.mkdir("dist/.openai", { recursive: true });
await fs.cp("out", "dist/client", { recursive: true });
await fs.copyFile(".openai/hosting.json", "dist/.openai/hosting.json");
const worker = await fs.readFile("market-worker.js", "utf8");
await fs.writeFile(
  "dist/server/index.js",
  worker +
    '\nexport default {async fetch(request,env){const u=new URL(request.url); if(request.method==="GET" && ["/u/","/model/"].some(p=>u.pathname.startsWith(p))){u.pathname="/market.html";return env.ASSETS.fetch(new Request(u,request))}return await market(request,env) || env.ASSETS.fetch(request)}};',
);
await fs.writeFile(
  "dist/server/wrangler.json",
  JSON.stringify({
    main: "index.js",
    compatibility_date: process.env.WORKER_COMPATIBILITY_DATE || "2026-05-15",
    assets: { directory: "../client", binding: "ASSETS" },
    r2_buckets: [
      {
        binding: "BUCKET",
        bucket_name: process.env.R2_BUCKET_NAME || "site-creator-r2",
      },
    ],
  }),
);
