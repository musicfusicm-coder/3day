const FORMATS = ['obj','stl','glb','3dm','step','stp','ply','fbx','blend','3mf'];
const MAX_MODEL = 32 * 1024 * 1024;
const MAX_COVER = 3 * 1024 * 1024;
const json = (data, status = 200) => Response.json(data,{status, headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const textField = (form,name,max) => String(form.get(name) || '').trim().slice(0,max);
function imageType(bytes){
  if(bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'image/jpeg';
  if(bytes.slice(0,8).join(',') === '137,80,78,71,13,10,26,10') return 'image/png';
  return null;
}
async function publish(request,bucket,uid){
  if(!uid) return json({error:'auth'},401);
  if(request.headers.get('Origin') !== new URL(request.url).origin) return json({error:'origin'},403);
  if(!/^multipart\/form-data;/i.test(request.headers.get('Content-Type')||'')) return json({error:'form'},415);
  if(Number(request.headers.get('Content-Length')) > MAX_MODEL+MAX_COVER+65536) return json({error:'size'},413);
  let form;
  try{form = await request.formData()}catch{return json({error:'form'},400)}
  const file = form.get('file'), cover = form.get('cover');
  const title = textField(form,'title',100), author = textField(form,'author',64), description = textField(form,'description',800);
  const mode = textField(form,'mode',16), price = Number(form.get('price')), email = textField(form,'email',200);
  let checkout='';
  const external=textField(form,'checkout',512);
  if(mode==='paid' && external){
    try{
      const u=new URL(external);
      const providers=['gumroad.com','payhip.com','lemonsqueezy.com'];
      if(u.protocol!=='https:' || u.username || u.password || u.port || !providers.some(p=>u.hostname===p || u.hostname.endsWith('.'+p))) return json({error:'checkoutInvalid'},400);
      checkout=u.href;
    }catch{return json({error:'checkoutInvalid'},400)}
  }
  const category = textField(form,'category',32), format = String(file?.name || '').split('.').pop().toLowerCase();
  if(!title || !author || !['show','free','paid'].includes(mode) || !['product','architecture','interiors','games','characters','mechanical','jewelry','organic','printing','other'].includes(category) || !FORMATS.includes(format) || typeof file?.stream!=='function' || !file.size) return json({error:'fields'},400);
  if(mode==='paid' && (!(price>=1 && price<=99999999 && Number.isInteger(price)) || !/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(email))) return json({error:'price'},400);
  if(file.size>MAX_MODEL || cover?.size>MAX_COVER) return json({error:'size'},413);
  if(!cover?.size || typeof cover?.arrayBuffer!=='function') return json({error:'cover'},400);
  const coverBytes = new Uint8Array(await cover.arrayBuffer()), coverType = imageType(coverBytes);
  if(!coverType) return json({error:'cover'},400);
  const id = crypto.randomUUID(), keys = [`files/${id}`,`covers/${id}`,`catalog/${id}`];
  // A signed-in author's private identifier is hashed before attaching ownership metadata.
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(uid))),x=>x.toString(16).padStart(2,'0')).join('');
  const info = {id,title,author,description,mode,category,format,checkout,price:mode==='paid'?price:0,email:mode==='paid'?email:'',size:file.size,date:new Date().toISOString(),profile:hash};
  try{
    await bucket.put(keys[0],file.stream(),{httpMetadata:{contentType:'application/octet-stream'}});
    await bucket.put(keys[1],coverBytes,{httpMetadata:{contentType:coverType}});
    await bucket.put(keys[2],JSON.stringify(info));
    return json(info,201);
  }catch{
    await bucket.delete(keys).catch(()=>{});
    return json({error:'storage'},503);
  }
}
export async function market(request,env){
 const url = new URL(request.url);
 if(!/^\/api\/models(?:\/|$)/.test(url.pathname)) return null;
 const bucket = env.BUCKET || env.FILES;
 if(!bucket) return json({error:'storage'},503);
 const uid = request.headers.get('oai-authenticated-user-id');
 try{
   if(url.pathname==='/api/models'){
     if(request.method==='POST') return publish(request,bucket,uid);
     if(request.method!=='GET') return json({error:'method'},405);
     const cursor=url.searchParams.get('cursor');
     const page=await bucket.list({prefix:'catalog/',limit:32,...(cursor?{cursor}:{})});
     const records=await Promise.all(page.objects.map(async x=>(await bucket.get(x.key))?.json()));
     return json({models:records.filter(Boolean),next:page.truncated?page.cursor:null,signedIn:Boolean(uid)});
   }
   const match=url.pathname.match(/^\/api\/models\/([a-f\d-]{36})\/(file|cover)$/i);
   if(!match || request.method!=='GET') return json({error:'missing'},404);
   const [,id,type]=match;
   const record=await bucket.get('catalog/'+id);
   if(!record) return json({error:'missing'},404);
   const info=await record.json();
   if(type==='file' && info.mode!=='free') return json({error:'restricted'},403);
   const obj=await bucket.get((type==='cover'?'covers/':'files/')+id);
   if(!obj) return json({error:'missing'},404);
   const headers={'Content-Type':type==='cover'?obj.httpMetadata?.contentType||'image/png':'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':'private, max-age=600'};
   if(type==='file') headers['Content-Disposition']='attachment; filename="model-'+id+'.'+info.format+'"';
   return new Response(obj.body,{headers});
 }catch{return json({error:'storage'},503)}
}
