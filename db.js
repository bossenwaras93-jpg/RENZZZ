// IndexedDB v2: ada store 'meta' (riwayat chat). Data lama tetap (migrasi aman).
const DB={db:null,S:['tx','debts','goals'],
open(){return new Promise((ok,no)=>{const r=indexedDB.open('renzz-ai',2);r.onupgradeneeded=()=>{const d=r.result;[...this.S,'meta'].forEach(s=>{if(!d.objectStoreNames.contains(s))d.createObjectStore(s,{keyPath:'id'})})};r.onsuccess=()=>{this.db=r.result;ok()};r.onerror=()=>no(r.error)})},
_t(s,m,f){return new Promise((ok,no)=>{const t=this.db.transaction(s,m),q=f(t.objectStore(s));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error)})},
all(s){return this._t(s,'readonly',o=>o.getAll())},
put(s,x){return this._t(s,'readwrite',o=>o.put(x))},
del(s,id){return this._t(s,'readwrite',o=>o.delete(id))},
clear(s){return this._t(s,'readwrite',o=>o.clear())},
// Tulis beberapa objek (lintas store) dalam SATU transaksi: semua tersimpan atau tidak sama sekali.
putAll(l){return new Promise((ok,no)=>{const n=[...new Set(l.map(x=>x[0]))],t=this.db.transaction(n,'readwrite');l.forEach(([s,x])=>t.objectStore(s).put(x));t.oncomplete=()=>ok();t.onerror=t.onabort=()=>no(t.error||new Error('dibatalkan'))})},
// Simpan dan hapus sekaligus secara atomik. puts=[[store,obj]], dels=[[store,id]]
batch(puts,dels){return new Promise((ok,no)=>{const n=[...new Set([...puts,...dels].map(x=>x[0]))],t=this.db.transaction(n,'readwrite');puts.forEach(([s,x])=>t.objectStore(s).put(x));dels.forEach(([s,id])=>t.objectStore(s).delete(id));t.oncomplete=()=>ok();t.onerror=t.onabort=()=>no(t.error||new Error('dibatalkan'))})},
// Ganti semua data dalam SATU transaksi: gagal di tengah = data lama utuh.
replaceAll(d){return new Promise((ok,no)=>{const t=this.db.transaction(this.S,'readwrite');this.S.forEach(s=>{const o=t.objectStore(s);o.clear();(d[s]||[]).forEach(x=>o.put(x))});t.oncomplete=ok;t.onerror=t.onabort=()=>no(t.error||new Error('dibatalkan'))})}};
