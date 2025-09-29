const CACHE_NAME='streamlist-shell-v1';const RUNTIME_CACHE='streamlist-runtime-v1';
const PRECACHE_URLS=['/','/index.html'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(PRECACHE_URLS)))});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{const ks=await caches.keys();await Promise.all(ks.filter(k=>k!==CACHE_NAME&&k!==RUNTIME_CACHE).map(k=>caches.delete(k)));self.clients.claim()})())});
async function swr(req){const cache=await caches.open(RUNTIME_CACHE);const cached=await cache.match(req);const f=fetch(req).then(r=>{if(r&&r.status===200)cache.put(req,r.clone());return r}).catch(()=>null);return cached||f}
self.addEventListener('fetch',e=>{const req=e.request;if(req.url.includes('image.tmdb.org')){e.respondWith(swr(req));return}
if(req.url.includes('api.themoviedb.org')){e.respondWith(caches.open(RUNTIME_CACHE).then(cache=>cache.match(req).then(cached=>fetch(req).then(res=>{if(res&&res.status===200)cache.put(req,res.clone());return res}).catch(()=>cached||new Response(null,{status:504,statusText:'Gateway Timeout'})))));return}
if(req.mode==='navigate'||(req.method==='GET'&&req.headers.get('accept')?.includes('text/html'))){e.respondWith(caches.match('/index.html').then(cached=>cached||fetch(req)));return}
e.respondWith(caches.match(req).then(cached=>cached||fetch(req)))});
