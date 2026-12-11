// Tahap 1 V2: parser lebih benar, percakapan (konfirmasi/koreksi/batal/konteks), chat tersimpan, restore aman.
let pend=null,lastTx=null,ch0=0;
const HELP='Saya bisa: mencatat ("beli rokok 12 ribu", "gaji 1,5 juta", "nabung 200 ribu"), cek saldo, analisis pengeluaran, prediksi, dan simulasi menabung. Setiap catatan saya konfirmasi dulu. Saya mesin lokal berbasis aturan, bukan LLM.';
function pick(q){const r=[];for(const m of q.toLowerCase().matchAll(/(\d{1,3}(?:\.\d{3})+|\d+(?:,\d+)?)\s*(juta|jt|ribu|rb|k)?\b/g)){const s=m[1];let n=s.includes('.')?+s.replace(/\./g,''):parseFloat(s.replace(',','.'));if(m[2]==='juta'||m[2]==='jt')n*=1e6;else if(m[2])n*=1e3;n=Math.round(n);if(n>0)r.push({n,u:!!m[2]})}
const w=r.filter(x=>x.u);return w.length?w[0].n:r.length?r[r.length-1].n:null}
function catOf(t){for(const k in CATS)if(CATS[k].some(w=>t.includes(w)))return k;return null}
function parseTx(text){const t=text.toLowerCase(),a=pick(text);if(!a||a>1e12)return null;
let date=today();if(/kemarin/.test(t))date=new Date(Date.now()-864e5-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
if(/transfer|pindah/.test(t))return{unsupported:'Transfer antar dompet belum tersedia di versi ini (masuk Tahap 2), jadi tidak saya catat agar saldo tidak salah.'};
if(/bayar\s+(utang|hutang|cicilan)/.test(t))return{unsupported:'Pembayaran utang dicatat lewat tombol Bayar di menu Analisis agar sisa utang ikut berkurang.'};
let type='expense',cat=catOf(t)||'Lainnya';
if((/\b(gaji|gajian|bonus|honor|komisi|pendapatan|untung)\b|uang masuk|terima/.test(t))&&!/\b(beli|belanja|bayar)\b/.test(t)){type='income';cat='Pendapatan'}
else if(/nabung|menabung|tabung/.test(t)){type='saving';cat='Tabungan'}
return{amount:a,type,cat,date,note:text.trim()}}
const lbl=p=>`${p.type==='income'?'pemasukan':p.type==='saving'?'tabungan':'pengeluaran'} ${p.cat.toLowerCase()} ${rp(p.amount)}${p.date!==today()?' ('+p.date+')':''}`;
const norm=s=>s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim();
async function converse(q,n){
const yes=/^(ya|iya|y|ok|oke|simpan|betul|benar|lanjut|sip)\b/.test(n),no=/^(batal|batalkan|tidak|nggak|gak|ga|jangan|cancel|enggak)\b/.test(n),isQ=/\?|berapa|kenapa|apakah|kapan|bagaimana|gimana|cukup|aman/.test(q.toLowerCase()),base=pend||lastTx;
if(base&&!pick(q)&&/(setiap|tiap) hari|sebulan|per bulan/.test(n)&&/kalau|jika|berapa/.test(n))return`Jika ${lbl(base)} terjadi setiap hari: ${rp(base.amount)} x 30 = ${rp(base.amount*30)} per bulan (simulasi dengan asumsi 30 hari, bukan data tercatat).`;
if(pend){
 if(yes){const p=pend;pend=null;const l=D.tx[0];if(l&&l.note===p.note&&l.amount===p.amount&&Date.now()-l.ts<3000)return'Transaksi yang sama baru saja tersimpan; saya abaikan agar tidak ganda.';
  await DB.put('tx',{id:uid(),ts:Date.now(),date:p.date,amount:p.amount,type:p.type,cat:p.cat,note:p.note});lastTx=p;await load();return`Berhasil disimpan: ${lbl(p)}. Saldo dan laporan sudah diperbarui.`}
 if(no){pend=null;return'Dibatalkan, tidak ada yang disimpan.'}
 if(!isQ){const c=catOf(n),a=pick(q),short=n.split(' ').length<=4;
  if(/ternyata|maksudnya|salah|koreksi|ganti|bukan/.test(n)||(a&&short)||(c&&short)){if(a)pend.amount=a;if(c)pend.cat=c;return`Saya perbarui: ${lbl(pend)}. Simpan?`}
  return`Masih menunggu konfirmasi: ${lbl(pend)}. Jawab "ya" untuk simpan, "batal" untuk batalkan, atau koreksi (mis. "ternyata 15 ribu").`}}
if(/^(bantu|help|menu|bisa apa)/.test(n))return HELP;
const p=parseTx(q);
if(p&&!isQ){if(p.unsupported)return p.unsupported;pend=p;return p.cat==='Lainnya'&&p.type==='expense'?`Saya menemukan nominal ${rp(p.amount)}. Dicatat sebagai apa? (mis. makanan, rokok, bensin)`:`Saya mendeteksi ${lbl(p)}. Mau disimpan?`}
return answer(q,D)}
const saveChat=()=>DB.put('meta',{id:'chat',msgs:chat.slice(-60)}).catch(()=>{});
async function ask(){const i=$('#qi'),q=i.value.trim();if(!q)return;chat.push({t:q});try{chat.push({a:1,t:await converse(q,norm(q))})}catch(e){chat.push({a:1,t:'Terjadi kesalahan: '+e.message+'. Tidak ada data yang berubah.'})}saveChat();render()}
const L0=window.load;window.load=async function(){await L0();if(!ch0){ch0=1;try{const m=(await DB.all('meta')).find(x=>x.id==='chat');if(m&&m.msgs.length)chat=m.msgs}catch(e){}}};
async function addTx(text){const p=parseTx(text);if(!p)return toast('Nominal tidak terdeteksi. Contoh: beli rokok 25 ribu');if(p.unsupported)return toast(p.unsupported);const l=D.tx[0];if(l&&l.note===p.note&&Date.now()-l.ts<3000)return;
if(p.cat==='Lainnya'&&!confirm(`Kategori tidak jelas. Simpan ${p.type==='income'?'pemasukan':'pengeluaran'} ${rp(p.amount)} sebagai "Lainnya"?`))return;
await DB.put('tx',{id:uid(),ts:Date.now(),date:p.date,amount:p.amount,type:p.type,cat:p.cat,note:p.note});await refresh();toast('Tersimpan: '+p.cat+' '+rp(p.amount))}
const isD=s=>/^\d{4}-\d{2}-\d{2}$/.test(s),isI=n=>Number.isInteger(n)&&n>=0;
function validate(j){if(!j||j.app!=='renzz-ai'||!Array.isArray(j.tx))return'File bukan backup RENZZ AI';const ids=new Set();
for(const t of j.tx){if(!t||typeof t.id!=='string'||ids.has(t.id)||!isI(t.amount)||!t.amount||!isD(t.date)||!['income','expense','saving'].includes(t.type)||typeof t.cat!=='string'||typeof t.note!=='string')return'Ada transaksi rusak/ganda di backup';ids.add(t.id)}
for(const d of j.debts||[])if(!d||typeof d.id!=='string'||typeof d.name!=='string'||!isI(d.total)||!isI(d.paid)||!isI(d.monthly))return'Ada data utang rusak di backup';
for(const g of j.goals||[])if(!g||typeof g.id!=='string'||typeof g.name!=='string'||!isI(g.target)||!isI(g.saved)||!(g.months>0))return'Ada data target rusak di backup';return''}
async function impJSON(f){if(!f)return;let j;try{j=JSON.parse(await f.text())}catch(e){return toast('File backup tidak valid')}const e=validate(j);if(e)return toast(e);
if(!confirm(`Backup: ${j.tx.length} transaksi, ${(j.debts||[]).length} utang, ${(j.goals||[]).length} target.\nData sekarang akan DIGANTI (salinan data lama diunduh otomatis). Lanjut?`))return;
expJSON();try{await DB.replaceAll(j);await load();if(D.tx.length!==j.tx.length)throw 0;render();toast('Restore berhasil')}catch(x){await refresh();toast('Restore gagal, data lama tetap aman')}}
if('serviceWorker'in navigator&&navigator.serviceWorker.controller)navigator.serviceWorker.addEventListener('controllerchange',()=>toast('Versi baru terpasang. Tutup lalu buka lagi aplikasi.'));
