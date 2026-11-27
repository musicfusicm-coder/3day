import fs from 'node:fs/promises';
import path from 'node:path';
await fs.rm('dist',{recursive:true,force:true});
await fs.mkdir('dist/server',{recursive:true});
await fs.mkdir('dist/.openai',{recursive:true});
await fs.cp('out','dist/client',{recursive:true});
for(const lang of ['en','hy']){async function localize(d){for(const f of await fs.readdir(d,{withFileTypes:true})){const p=path.join(d,f.name);if(f.isDirectory())await localize(p);else if(p.endsWith('.html'))await fs.writeFile(p,(await fs.readFile(p,'utf8')).replace('<html lang="ru">','<html lang="'+lang+'">'));}}await localize('dist/client/'+lang)}
await fs.copyFile('.openai/hosting.json','dist/.openai/hosting.json');
const worker=await fs.readFile('market-worker.js','utf8');
await fs.writeFile('dist/server/index.js',worker+'\nexport default {async fetch(request,env){const u=new URL(request.url); if(request.method==="GET" && ["/u/","/model/"].some(p=>u.pathname.startsWith(p))){u.pathname="/market.html";return env.ASSETS.fetch(new Request(u,request))}return await market(request,env) || env.ASSETS.fetch(request)}};');
await fs.writeFile('dist/server/wrangler.json',JSON.stringify({main:'index.js',compatibility_date:'2026-05-15',assets:{directory:'../client',binding:'ASSETS'},r2_buckets:[{binding:'BUCKET',bucket_name:'site-creator-r2'}]}));
