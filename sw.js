const V="app-v2",APP=["./","index.html","manifest.webmanifest","icon-192.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(APP.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>!["tiles","libs",V].includes(x)).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
async function trim(name,max){const c=await caches.open(name),k=await c.keys();if(k.length>max)await Promise.all(k.slice(0,k.length-max+300).map(x=>c.delete(x)))}
self.addEventListener("fetch",e=>{
  const req=e.request,url=new URL(req.url);
  if(req.method!=="GET"||url.hostname==="api.github.com")return;
  if(url.origin===location.origin){
    if(url.pathname.endsWith("data.geojson")){ // сначала сеть, офлайн — последняя копия
      const key=new Request(url.origin+url.pathname);
      e.respondWith(fetch(req).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put(key,c));return r}).catch(()=>caches.match(key)));
      return;
    }
    e.respondWith(caches.open(V).then(async c=>{ // кэш + фоновое обновление
      const hit=await c.match(req,{ignoreSearch:true});
      const net=fetch(req).then(r=>{if(r.ok)c.put(req,r.clone());return r}).catch(()=>hit);
      return hit||net;
    }));
    return;
  }
  const tile=/tile\.openstreetmap\.org|arcgisonline\.com/.test(url.hostname),lib=url.hostname==="cdnjs.cloudflare.com";
  if(tile||lib){
    const name=tile?"tiles":"libs";
    e.respondWith(caches.open(name).then(async c=>{
      const hit=await c.match(req);if(hit)return hit;
      try{const r=await fetch(req);c.put(req,r.clone());if(tile&&Math.random()<.02)trim("tiles",4000);return r}
      catch(err){return hit||Response.error()}
    }));
  }
});
