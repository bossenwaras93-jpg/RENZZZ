// Penyimpanan IndexedDB. Data hanya ada di perangkat ini.
const DB={db:null,S:['tx','debts','goals'],
open(){return new Promise((ok,no)=>{const r=indexedDB.open('renzz-ai',1);r.onupgradeneeded=()=>{this.S.forEach(s=>r.result.createObjectStore(s,{keyPath:'id'}))};r.onsuccess=()=>{this.db=r.result;ok()};r.onerror=()=>no(r.error)})},
_t(s,m,f){return new Promise((ok,no)=>{const t=this.db.transaction(s,m),q=f(t.objectStore(s));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error)})},
all(s){return this._t(s,'readonly',o=>o.getAll())},
put(s,x){return this._t(s,'readwrite',o=>o.put(x))},
del(s,id){return this._t(s,'readwrite',o=>o.delete(id))},
clear(s){return this._t(s,'readwrite',o=>o.clear())}};
