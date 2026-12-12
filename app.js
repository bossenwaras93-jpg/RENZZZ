// RENZZ AI — inti aplikasi: state, router, sheet/modal, aksi data, backup & restore.
// Data tetap di IndexedDB (db.js). Perhitungan keuangan tetap di engine.js. File ini TIDAK mengubah rumusnya.
const APP_VER='2.0.0';
let D={tx:[],debts:[],goals:[]},P={name:'',motion:'auto'},META=[],tab='home',tt,installEv=null;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const I=(n,c='')=>`<svg class="ico ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const num=s=>{const a=amounts(String(s||''));return a.length?a[0]:null};
const RM=()=>P.motion==='reduce'||matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Tanggal ---------- */
const fmtD=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
const $d=o=>new Date(Date.now()-o*864e5-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
const MON=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'],DAY=['Min','Sen','Sel','Rab','Kam','Jum','Sab'];
const fds=s=>{const d=new Date(s+'T00:00:00');return d.getDate()+' '+MON[d.getMonth()]+' '+d.getFullYear()};
function fd(s){if(s===today())return'Hari ini';if(s===$d(1))return'Kemarin';const d=new Date(s+'T00:00:00');return DAY[d.getDay()]+', '+d.getDate()+' '+MON[d.getMonth()]+(d.getFullYear()!==new Date().getFullYear()?' '+d.getFullYear():'')}

/* ---------- Delegasi klik: <button data-a="nama" data-id="..."> -> ACT.nama(dataset, el, event) ---------- */
const ACT={};
document.addEventListener('click',e=>{const a=e.target.closest('[data-a]');if(!a||a.disabled)return;const f=ACT[a.dataset.a];if(f)f(a.dataset,a,e)});
document.addEventListener('keydown',e=>{const t=e.target;if((e.key==='Enter'||e.key===' ')&&t.matches&&t.matches('[role=button][data-a]')){e.preventDefault();t.click()}});

/* ---------- Muat data ---------- */
async function load(){D.tx=(await DB.all('tx')).sort((a,b)=>b.ts-a.ts);D.debts=await DB.all('debts');D.goals=await DB.all('goals')}
async function loadMeta(){META=await DB.all('meta');const p=META.find(x=>x.id==='prefs');if(p)P={...P,name:p.name||'',motion:p.motion||'auto'};applyMotion()}
const applyMotion=()=>document.documentElement.classList.toggle('rm',P.motion==='reduce');
const savePrefs=()=>DB.put('meta',{id:'prefs',name:P.name,motion:P.motion});
async function refresh(){await load();render()}

/* ---------- Toast ---------- */
function toast(m,fn,lbl){const e=$('#toast');e.innerHTML=`<span>${esc(m)}</span>`+(fn?`<button class="btn sm ghost" data-toast>${esc(lbl||'OK')}</button>`:'');e.classList.add('on');if(fn)e.querySelector('[data-toast]').onclick=()=>{e.classList.remove('on');fn()};clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),fn?6500:3200)}

/* ---------- Router (hash) ---------- */
const ROUTES=['home','tx','ai','an','more','debts','goals','set'],PARENT={debts:'more',goals:'more',set:'more'},FABS=['home','tx'];
const curRoute=()=>{const h=location.hash.replace(/^#\/?/,'');return ROUTES.includes(h)?h:'home'};
function go(t){if(location.hash==='#/'+t){tab=t;render(true);window.scrollTo(0,0)}else location.hash='#/'+t}
addEventListener('hashchange',()=>{tab=curRoute();[...SH].forEach(h=>closeSheet(h,true));window.scrollTo(0,0);render(true)});
ACT.nav=d=>go(d.t);

/* ---------- Render ---------- */
const views={},inits={};
function render(anim){
  const v=$('#v');let h;
  try{h=views[tab]()}catch(e){console.error(e);h=errState(e)}
  v.innerHTML=h;
  if(anim){v.classList.remove('pg');void v.offsetWidth;v.classList.add('pg');countUps(v)}
  const nt=PARENT[tab]||tab;
  $$('#nav button').forEach(b=>{const on=b.dataset.t===nt;b.classList.toggle('on',on);on?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')});
  $('#fab').hidden=!FABS.includes(tab);
  try{if(inits[tab])inits[tab](!!anim)}catch(e){console.error(e)}
}
const errState=e=>`<div class="errst"><div class="eic">${I('alert','lg')}</div><h3>Halaman gagal dimuat</h3><p>${esc(e&&e.message||'Terjadi kesalahan')}. Data kamu tidak berubah.</p><button class="btn" data-a="reload">Muat ulang</button></div>`;
ACT.reload=()=>refresh();
$$('#nav button').forEach(b=>b.onclick=()=>go(b.dataset.t));

/* ---------- Animasi angka ---------- */
const FM=()=>({rp,n:String,rpc:typeof rpc==='function'?rpc:rp});
function countUps(root){const rd=RM();root.querySelectorAll('.cu').forEach(c=>{const v=+c.dataset.v,f=FM()[c.dataset.f||'rp'];if(rd||!v){c.textContent=f(v);return}const t0=performance.now(),st=n=>{const p=Math.min(1,(n-t0)/750);c.textContent=f(Math.round(v*(1-Math.pow(1-p,3))));if(p<1&&c.isConnected)requestAnimationFrame(st)};requestAnimationFrame(st)})}
const cuS=(v,f='rp',cls='')=>`<span class="cu ${cls}" data-v="${Math.round(v)}" data-f="${f}">${FM()[f](Math.round(v))}</span>`;

/* ---------- Sheet / modal (tombol Back Android menutup sheet) ---------- */
const SH=[];let skipPop=0;
function openSheet(o){
  const ov=document.createElement('div');ov.className='ov';
  ov.innerHTML=`<div class="sheet ${o.cls||''}" role="dialog" aria-modal="true" aria-label="${esc(o.title||'')}"><div class="grab"></div><div class="sh-h"><h3>${esc(o.title||'')}</h3><button class="ib" data-x aria-label="Tutup">${I('x')}</button></div><div class="sh-b">${o.body}</div></div>`;
  document.body.appendChild(ov);document.body.classList.add('lock');
  const h={el:ov,box:ov.firstChild,body:ov.querySelector('.sh-b'),close:()=>closeSheet(h),onClose:null};
  ov.addEventListener('pointerdown',e=>{if(e.target===ov)h.close()});
  ov.querySelector('[data-x]').onclick=()=>h.close();
  SH.push(h);history.pushState({sh:SH.length},'');
  requestAnimationFrame(()=>ov.classList.add('on'));
  return h}
function closeSheet(h,fromPop){const i=SH.indexOf(h);if(i<0)return;SH.splice(i,1);h.el.classList.remove('on');setTimeout(()=>h.el.remove(),230);if(!SH.length)document.body.classList.remove('lock');if(h.onClose)h.onClose();if(!fromPop&&history.state&&history.state.sh){skipPop++;history.back()}}
addEventListener('popstate',()=>{if(skipPop){skipPop--;return}if(SH.length)closeSheet(SH[SH.length-1],true)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&SH.length)closeSheet(SH[SH.length-1])});
function confirmBox(title,msg,ok='Ya',danger=false){return new Promise(res=>{let done=false;const h=openSheet({title,cls:'sm',body:`<p class="t-mut" style="margin-top:4px;line-height:1.6">${msg}</p><div class="row-btn"><button class="btn sec" data-n>Batal</button><button class="btn ${danger?'dng':''}" data-y>${esc(ok)}</button></div>`});const f=v=>{if(done)return;done=true;res(v);h.close()};h.box.querySelector('[data-n]').onclick=()=>f(false);h.box.querySelector('[data-y]').onclick=()=>f(true);h.onClose=()=>{if(!done){done=true;res(false)}}})}

/* ---------- Input nominal (angka bulat, tampil dengan pemisah ribuan) ---------- */
function bindMoney(el){el.addEventListener('input',()=>{const d=el.value.replace(/\D/g,'').replace(/^0+(?=\d)/,'').slice(0,13);el.value=d?(+d).toLocaleString('id-ID'):''})}
const moneyVal=el=>parseInt(String(el.value).replace(/\D/g,''),10)||0;
function fieldErr(el,msg){el.classList.add('err');const m=el.closest('.fld');let e=m&&m.querySelector('.errm');if(!e&&m){e=document.createElement('div');e.className='errm';m.appendChild(e)}if(e)e.textContent=msg;el.classList.remove('shake');void el.offsetWidth;el.classList.add('shake');el.focus&&el.focus()}
function clearErr(root){root.querySelectorAll('.err').forEach(x=>x.classList.remove('err','shake'));root.querySelectorAll('.errm').forEach(x=>x.textContent='')}

/* ---------- Form generik (utang / target) ---------- */
function formSheet({title,fields,submit='Simpan',note,onSubmit}){
  const h=openSheet({title,body:`<form novalidate>${fields.map((f,i)=>`<div class="fld"><label for="ff${i}">${esc(f.label)}</label>${f.type==='money'?`<div class="amt-w"><span>Rp</span><input class="in amt-in" id="ff${i}" inputmode="numeric" autocomplete="off" placeholder="${esc(f.ph||'0')}" value="${f.val?(+f.val).toLocaleString('id-ID'):''}" style="font-size:22px;min-height:56px"></div>`:`<input class="in" id="ff${i}" ${f.type==='int'?'inputmode="numeric"':''} autocomplete="off" placeholder="${esc(f.ph||'')}" value="${esc(f.val==null?'':f.val)}">`}${f.hint?`<div class="help">${esc(f.hint)}</div>`:''}<div class="errm"></div></div>`).join('')}${note?`<div class="note-box">${I('info')}<div>${note}</div></div>`:''}<div class="row-btn"><button type="button" class="btn sec" data-n>Batal</button><button type="submit" class="btn">${esc(submit)}</button></div></form>`});
  const els=fields.map((_,i)=>h.box.querySelector('#ff'+i));fields.forEach((f,i)=>{if(f.type==='money')bindMoney(els[i])});
  h.box.querySelector('[data-n]').onclick=()=>h.close();
  h.box.querySelector('form').onsubmit=async e=>{e.preventDefault();clearErr(h.box);const vals=fields.map((f,i)=>f.type==='money'?moneyVal(els[i]):f.type==='int'?parseInt(els[i].value,10)||0:els[i].value.trim());
    for(let i=0;i<fields.length;i++){const f=fields[i];if(f.validate){const m=f.validate(vals[i],vals);if(m)return fieldErr(els[i],m)}}
    const btn=h.box.querySelector('[type=submit]');btn.disabled=true;try{await onSubmit(vals,h)}catch(x){console.error(x);toast('Gagal menyimpan. Data tidak berubah.');btn.disabled=false}};
  setTimeout(()=>els[0]&&els[0].focus(),280);return h}

/* ---------- Transaksi ---------- */
async function saveTx(o){const amount=Math.round(o.amount);if(!(amount>0))return null;const cat=o.cat||'Lainnya',rec={id:o.id||uid(),ts:o.ts||Date.now(),date:o.date||today(),amount,type:o.type,cat,note:(o.note||'').trim()||cat};await DB.put('tx',rec);await refresh();return rec}
async function delTx(id){const t=D.tx.find(x=>x.id===id);if(!t)return;const debts=D.debts.map(x=>({...x})),goals=D.goals.map(x=>({...x}));await removeTx([t]);await refresh();toast('Transaksi dihapus',async()=>{const d=debts.find(x=>t.note==='Bayar utang '+x.name),g=goals.find(x=>t.note==='Target: '+x.name);await DB.putAll([['tx',t],...(d?[['debts',d]]:[]),...(g?[['goals',g]]:[])]);refresh()},'Urungkan')}

/* ---------- Utang (logika sama seperti versi lama; pembayaran tetap mencatat transaksi Cicilan) ---------- */
const debtHist=d=>D.tx.filter(t=>t.cat==='Cicilan'&&t.note==='Bayar utang '+d.name);
const goalHist=g=>D.tx.filter(t=>t.type==='saving'&&t.note==='Target: '+g.name);
function addDebt(){formSheet({title:'Tambah utang',submit:'Simpan utang',fields:[
  {label:'Nama kreditur',ph:'mis. Budi / Bank ABC',validate:v=>v?'':'Nama wajib diisi'},
  {label:'Total utang',type:'money',validate:v=>v>0?'':'Nominal harus lebih dari 0'},
  {label:'Cicilan per bulan',type:'money',validate:(v,a)=>v>0?'':'Nominal harus lebih dari 0'}],
  onSubmit:async(v,h)=>{await DB.put('debts',{id:uid(),name:v[0],total:v[1],paid:0,monthly:v[2]});h.close();await refresh();toast('Utang ditambahkan')}})}
function editDebt(id){const d=D.debts.find(x=>x.id===id);if(!d)return;formSheet({title:'Ubah utang',fields:[
  {label:'Nama kreditur',val:d.name,validate:v=>v?'':'Nama wajib diisi'},
  {label:'Total utang',type:'money',val:d.total,validate:v=>v<d.paid?'Tidak boleh lebih kecil dari yang sudah dibayar ('+rp(d.paid)+')':v>0?'':'Nominal harus lebih dari 0'},
  {label:'Cicilan per bulan',type:'money',val:d.monthly,validate:v=>v>0?'':'Nominal harus lebih dari 0'}],
  note:'Jika nama diubah, riwayat pembayaran ikut disesuaikan.',
  onSubmit:async(v,h)=>{const ops=[['debts',{...d,name:v[0],total:v[1],monthly:v[2]}]];if(v[0]!==d.name)debtHist(d).forEach(t=>ops.push(['tx',{...t,note:'Bayar utang '+v[0]}]));await DB.putAll(ops);h.close();await refresh();toast('Utang diperbarui')}})}
function payDebt(id){const d=D.debts.find(x=>x.id===id);if(!d)return;const left=d.total-d.paid;if(left<=0)return toast('Utang ini sudah lunas');formSheet({title:'Bayar utang: '+d.name,submit:'Catat pembayaran',fields:[
  {label:'Jumlah dibayar',type:'money',val:Math.min(d.monthly,left),hint:'Sisa utang '+rp(left)+'. Pembayaran otomatis tercatat sebagai pengeluaran (Cicilan).',validate:v=>v>0?'':'Nominal harus lebih dari 0'}],
  onSubmit:async(v,h)=>{const pay=Math.min(v[0],left);await DB.putAll([['debts',{...d,paid:d.paid+pay}],['tx',{id:uid(),ts:Date.now(),date:today(),amount:pay,type:'expense',cat:'Cicilan',note:'Bayar utang '+d.name}]]);h.close();await refresh();toast('Pembayaran '+rp(pay)+' tercatat')}})}
async function delItem(s,id){const it=(s==='debts'?D.debts:D.goals).find(x=>x.id===id);if(!it)return false;const ok=await confirmBox(s==='debts'?'Hapus utang?':'Hapus target?',`<b>${esc(it.name)}</b> akan dihapus. Transaksi yang sudah tercatat tidak ikut terhapus.`,'Hapus',true);if(!ok)return false;await DB.del(s,id);await refresh();toast('Dihapus',async()=>{await DB.put(s,it);refresh()},'Urungkan');return true}

/* ---------- Target tabungan ---------- */
function addGoal(){formSheet({title:'Target baru',submit:'Simpan target',fields:[
  {label:'Nama target',ph:'mis. Dana darurat',validate:v=>v?'':'Nama wajib diisi'},
  {label:'Nominal target',type:'money',validate:v=>v>0?'':'Nominal harus lebih dari 0'},
  {label:'Tercapai dalam (bulan)',type:'int',ph:'mis. 12',validate:v=>v>0&&v<=600?'':'Isi 1 sampai 600 bulan'}],
  onSubmit:async(v,h)=>{await DB.put('goals',{id:uid(),name:v[0],target:v[1],saved:0,months:v[2]});h.close();await refresh();toast('Target dibuat')}})}
function editGoal(id){const g=D.goals.find(x=>x.id===id);if(!g)return;formSheet({title:'Ubah target',fields:[
  {label:'Nama target',val:g.name,validate:v=>v?'':'Nama wajib diisi'},
  {label:'Nominal target',type:'money',val:g.target,validate:v=>v>0?'':'Nominal harus lebih dari 0'},
  {label:'Tercapai dalam (bulan)',type:'int',val:g.months,validate:v=>v>0&&v<=600?'':'Isi 1 sampai 600 bulan'}],
  note:'Jika nama diubah, riwayat penambahan dana ikut disesuaikan.',
  onSubmit:async(v,h)=>{const ops=[['goals',{...g,name:v[0],target:v[1],months:v[2]}]];if(v[0]!==g.name)goalHist(g).forEach(t=>ops.push(['tx',{...t,note:'Target: '+v[0]}]));await DB.putAll(ops);h.close();await refresh();toast('Target diperbarui')}})}
function fundGoal(id){const g=D.goals.find(x=>x.id===id);if(!g)return;formSheet({title:'Tambah dana: '+g.name,submit:'Tambah dana',fields:[
  {label:'Jumlah ditabung',type:'money',hint:'Tercatat otomatis sebagai transaksi Tabungan dan mengurangi saldo.',validate:v=>v>0?'':'Nominal harus lebih dari 0'}],
  onSubmit:async(v,h)=>{await DB.putAll([['goals',{...g,saved:g.saved+v[0]}],['tx',{id:uid(),ts:Date.now(),date:today(),amount:v[0],type:'saving',cat:'Tabungan',note:'Target: '+g.name}]]);h.close();await refresh();toast('Dana '+rp(v[0])+' ditambahkan')}})}

/* ---------- Backup, ekspor, restore ---------- */
function dl(n,t,m){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:m}));a.download=n;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
function expJSON(){dl('renzz-backup-'+today()+'.json',JSON.stringify({app:'renzz-ai',v:1,...D,prefs:{name:P.name,motion:P.motion}}),'application/json')}
function expCSV(){dl('renzz-transaksi.csv','tanggal,jenis,kategori,nominal,catatan\n'+D.tx.map(t=>[t.date,t.type,t.cat,t.amount,'"'+t.note.replace(/"/g,'""')+'"'].join(',')).join('\n'),'text/csv')}
const isD=s=>/^\d{4}-\d{2}-\d{2}$/.test(s),isI=n=>Number.isInteger(n)&&n>=0;
function validate(j){if(!j||j.app!=='renzz-ai'||!Array.isArray(j.tx))return'File bukan backup RENZZ AI';const ids=new Set();
  for(const t of j.tx){if(!t||typeof t.id!=='string'||ids.has(t.id)||!isI(t.amount)||!t.amount||!isD(t.date)||!['income','expense','saving'].includes(t.type)||typeof t.cat!=='string'||typeof t.note!=='string')return'Ada transaksi rusak/ganda di backup';ids.add(t.id)}
  for(const d of j.debts||[])if(!d||typeof d.id!=='string'||typeof d.name!=='string'||!isI(d.total)||!isI(d.paid)||!isI(d.monthly))return'Ada data utang rusak di backup';
  for(const g of j.goals||[])if(!g||typeof g.id!=='string'||typeof g.name!=='string'||!isI(g.target)||!isI(g.saved)||!(g.months>0))return'Ada data target rusak di backup';return''}
async function impJSON(f){if(!f)return;let j;try{j=JSON.parse(await f.text())}catch(e){return toast('File backup tidak valid')}const e=validate(j);if(e)return toast(e);
  const ok=await confirmBox('Restore backup?',`Backup berisi <b>${j.tx.length}</b> transaksi, <b>${(j.debts||[]).length}</b> utang, <b>${(j.goals||[]).length}</b> target.<br>Data sekarang akan <b>diganti</b>. Salinan data lama diunduh otomatis sebelum restore.`,'Restore',true);if(!ok)return;
  expJSON();try{await DB.replaceAll(j);if(j.prefs&&typeof j.prefs==='object'){P={...P,name:String(j.prefs.name||''),motion:j.prefs.motion==='reduce'?'reduce':'auto'};await savePrefs();applyMotion()}await load();if(D.tx.length!==j.tx.length)throw 0;render();toast('Restore berhasil')}catch(x){await refresh();toast('Restore gagal, data lama tetap aman')}}
async function resetAll(){const ok=await confirmBox('Hapus semua data?','Semua transaksi, utang, target, dan riwayat chat akan dihapus dari perangkat ini. <b>Tidak bisa dibatalkan.</b> Sudah backup?','Hapus semua',true);if(!ok)return;for(const s of DB.S)await DB.clear(s);try{await DB.del('meta','chat')}catch(e){}if(typeof resetChat==='function')resetChat(true);await refresh();toast('Semua data dihapus')}

/* ---------- Status jaringan & PWA ---------- */
const setNet=()=>{document.body.classList.toggle('offline',!navigator.onLine);if(tab==='set'||tab==='home')render()};
addEventListener('online',setNet);addEventListener('offline',setNet);
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEv=e;if(tab==='set')render()});
addEventListener('appinstalled',()=>{installEv=null;toast('Aplikasi terpasang');if(tab==='set')render()});
ACT.install=async()=>{if(!installEv)return;installEv.prompt();try{await installEv.userChoice}catch(e){}installEv=null;render()};

/* ---------- Boot ---------- */
async function boot(){
  document.body.classList.toggle('offline',!navigator.onLine);
  try{await DB.open();await loadMeta();await load();if(typeof initChat==='function')initChat()}
  catch(e){console.error(e);$('#v').innerHTML=errState(new Error('Penyimpanan lokal (IndexedDB) tidak bisa dibuka. Pastikan bukan mode penyamaran'));return}
  tab=curRoute();render(true);
  if('serviceWorker'in navigator){navigator.serviceWorker.register('service-worker.js').catch(()=>{});if(navigator.serviceWorker.controller)navigator.serviceWorker.addEventListener('controllerchange',()=>toast('Versi baru terpasang. Tutup lalu buka lagi aplikasi.'))}
}
