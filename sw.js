// أليكس شوب: كاش للواجهة بس. مفيش طلبات ولا بيانات ولا RPC بتتخزن.
const V='alexshop-shell-v1';
const SHELL=['/','/icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==location.origin)return;
 if(/^\/(track|prep|admin|driver)/.test(u.pathname))return;
 if(r.mode==='navigate'&&u.pathname==='/'){
  e.respondWith(fetch(r).then(x=>{const c=x.clone();caches.open(V).then(h=>h.put('/',c));return x}).catch(()=>caches.match('/')));return}
 if(/\.(png|jpe?g|webp|svg|ico)$/i.test(u.pathname)){
  e.respondWith(caches.open(V).then(c=>c.match(r).then(h=>{const f=fetch(r).then(x=>{if(x.ok)c.put(r,x.clone());return x}).catch(()=>h);return h||f})))}
});
