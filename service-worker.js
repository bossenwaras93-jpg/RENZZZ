// Offline-first: semua aset aplikasi di-cache saat install. Naikkan V setiap ada perubahan file.
const V='renzz-v8',F=['./','index.html','style.css','analytics.css','db.js','engine.js','nlu.js','app.js','ui.js','chat.js','analytics.js','manifest.json','icon.svg','icon-192.png','icon-512.png','icon-maskable-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(c=>{const n=fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(V).then(x=>x.put(e.request,k))}return r}).catch(()=>c||caches.match('index.html'));return c||n}))});
