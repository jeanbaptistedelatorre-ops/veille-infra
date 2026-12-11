const C="veille-infra-poc-v8";
const CORE=["./","index.html","config.js","manifest.webmanifest","icon-192.png","icon-512.png","icon-180.png","favicon.svg","logo-light.svg","logo.svg","tri-core.js?v=poc-20261211-3","tri-ui.js?v=poc-20261211-3","tri.css?v=poc-20261211-3"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener("fetch",e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=="GET"||u.origin!==location.origin)return; // les données Supabase ne passent pas par le cache
 e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
