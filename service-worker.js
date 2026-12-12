// Offline-first: semua aset aplikasi di-cache saat install. Naikkan V setiap ada perubahan file.
const V='renzz-v11',F=['./','index.html','style.css','analytics.css','db.js','engine.js','nlu.js','app.js','ui.js','chat.js','avatar.js','avatar-scene.js','avatar.css','analytics.js','manifest.json','icon.svg','icon-192.png','icon-512.png','icon-maskable-512.png'];
// Model & library 3D: cache terpisah, tidak diunduh ulang (ganti nama file bila model diganti)
const AV='renzz-avatar-1';
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!==AV).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=e.request.url;
if(u.endsWith('.vrm')||u.startsWith('https://cdn.jsdelivr.net/npm/')){e.respondWith(caches.open(AV).then(k=>k.match(e.request).then(c=>c||fetch(e.request).then(r=>{if(r.ok)k.put(e.request,r.clone()).catch(()=>{});return r}))));return}e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(c=>{const n=fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(V).then(x=>x.put(e.request,k))}return r}).catch(()=>c||caches.match('index.html'));return c||n}))});
