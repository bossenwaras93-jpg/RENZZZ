// Mesin kalkulasi + AI lokal (aturan & kata kunci, BUKAN LLM). Semua uang = bilangan bulat rupiah.
const rp=n=>(n<0?'-':'')+'Rp'+Math.abs(Math.round(n)).toLocaleString('id-ID');
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
const CATS={Rokok:['rokok','sampoerna','gudang garam','vape'],Makanan:['makan','minum','kopi','bakso','nasi','jajan','warung','sarapan','snack'],Transportasi:['bensin','ojek','parkir','grab','gojek','angkot','tol'],Hiburan:['game','nonton','netflix','rental','topup','top up','bioskop'],Tagihan:['listrik','pulsa','wifi','internet','paket data','kos','sewa'],Cicilan:['cicil','angsuran','kredit'],Belanja:['beli','belanja','baju','sepatu','shopee','tokopedia']};
function amounts(t){const r=[];for(const m of t.toLowerCase().matchAll(/(\d{1,3}(?:\.\d{3})+|\d+(?:,\d+)?)\s*(juta|jt|ribu|rb|k)?\b/g)){let s=m[1],n=s.includes('.')?+s.replace(/\./g,''):parseFloat(s.replace(',','.'));if(m[2]==='juta'||m[2]==='jt')n*=1e6;else if(m[2])n*=1e3;if(n>0)r.push(Math.round(n))}return r}
function parseTx(text){const a=amounts(text);if(!a.length)return null;const t=text.toLowerCase();let type='expense',cat='Lainnya';
if(/gaji|masuk|terima|bonus|untung|pendapatan|dibayar/.test(t)){type='income';cat='Pendapatan'}
else if(/nabung|tabung/.test(t)){type='saving';cat='Tabungan'}
else for(const k in CATS)if(CATS[k].some(w=>t.includes(w))){cat=k;break}
return{amount:Math.max(...a),type,cat,note:text.trim()}}
function stats(D){const now=new Date(),cur=today().slice(0,7),pm=new Date(now.getFullYear(),now.getMonth()-1,1),prev=pm.getFullYear()+'-'+String(pm.getMonth()+1).padStart(2,'0');
const S={inc:0,exp:0,sav:0,mInc:0,mExp:0,pExp:0,byCat:{},prevCat:{},byDay:{}};
D.tx.forEach(t=>{const m=t.date.slice(0,7);if(t.type==='income')S.inc+=t.amount;else if(t.type==='saving')S.sav+=t.amount;else S.exp+=t.amount;
if(m===cur){if(t.type==='income')S.mInc+=t.amount;else if(t.type==='expense'){S.mExp+=t.amount;S.byCat[t.cat]=(S.byCat[t.cat]||0)+t.amount;S.byDay[t.date]=(S.byDay[t.date]||0)+t.amount}}
if(m===prev&&t.type==='expense'){S.pExp+=t.amount;S.prevCat[t.cat]=(S.prevCat[t.cat]||0)+t.amount}});
S.bal=S.inc-S.exp-S.sav;S.debt=D.debts.reduce((s,d)=>s+Math.max(0,d.total-d.paid),0);S.debtMonthly=D.debts.filter(d=>d.total>d.paid).reduce((s,d)=>s+Math.min(d.monthly,d.total-d.paid),0);
S.usable=S.bal-S.debtMonthly;
const cut=new Date(Date.now()-29*864e5-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10),ex=D.tx.filter(t=>t.type==='expense'),first=D.tx.length?D.tx.reduce((m,t)=>t.date<m?t.date:m,today()):today();
const span=Math.min(30,Math.max(1,Math.round((new Date(today())-new Date(first))/864e5)+1));
S.daily=ex.filter(t=>t.date>=cut).reduce((s,t)=>s+t.amount,0)/span;S.span=span;
S.daysLeft=new Date(now.getFullYear(),now.getMonth()+1,0).getDate()-now.getDate();
S.top=Object.entries(S.byCat).sort((a,b)=>b[1]-a[1]);return S}
function forecast(S,n){return{mid:S.bal-S.daily*n,low:S.bal-S.daily*1.3*n,high:S.bal-S.daily*.7*n}}
// Hapus transaksi sekaligus mengembalikan sisa utang / dana target terkait
async function removeTx(list){const debts={},goals={};for(const t of list){const d=t.cat==='Cicilan'&&D.debts.find(x=>t.note==='Bayar utang '+x.name);if(d){const c=debts[d.id]||(debts[d.id]={...d});c.paid=Math.max(0,c.paid-t.amount)}const g=t.type==='saving'&&D.goals.find(x=>t.note==='Target: '+x.name);if(g){const c=goals[g.id]||(goals[g.id]={...g});c.saved=Math.max(0,c.saved-t.amount)}}
await DB.batch([...Object.values(debts).map(x=>['debts',x]),...Object.values(goals).map(x=>['goals',x])],list.map(t=>['tx',t.id]))}
function answer(q,D){const S=stats(D),t=q.toLowerCase(),a=amounts(q);
if(!D.tx.length&&/saldo|uang|pengeluaran|pemasukan|cukup|prediksi|boros|habis/.test(t)&&!/utang|hutang/.test(t)&&!(/nabung|menabung/.test(t)&&a.length>1))return'Belum ada transaksi tersimpan, jadi saya belum bisa menganalisis. Catat dulu di menu Transaksi.';
if(/nabung|menabung/.test(t)&&a.length>=2){const m=Math.min(...a),g=Math.max(...a),n=Math.ceil(g/m);return`Menabung ${rp(m)}/bulan menuju ${rp(g)} butuh ${n} bulan (~${(n/12).toFixed(1)} tahun), dengan asumsi setoran tetap dan tanpa bunga.`}
if(/cukup|akhir bulan|sampai gajian|prediksi|forecast|ke depan/.test(t)&&S.span<7)return`Saldo tercatat ${rp(S.bal)}. Data baru ${S.span} hari, belum cukup untuk prediksi (minimal 7 hari).`;
if(/cukup|akhir bulan|sampai gajian/.test(t)){const need=S.daily*S.daysLeft,f=S.bal-need;return`Saldo: ${rp(S.bal)}. Rata-rata pengeluaran ${rp(S.daily)}/hari (dari ${S.span} hari data) x ${S.daysLeft} hari tersisa = ${rp(need)}.\nPerkiraan sisa akhir bulan: ${rp(f)} (kisaran ${rp(forecast(S,S.daysLeft).low)} s.d. ${rp(forecast(S,S.daysLeft).high)}). ${f>=0?'Kemungkinan cukup, selama pola belanja tidak berubah.':'Berpotensi kurang; pertimbangkan menekan pengeluaran harian.'}\nIni perkiraan, belum menghitung pemasukan yang belum dicatat.`}
if(/kenapa|boros|habis|bocor/.test(t)){if(!S.top.length)return'Belum ada pengeluaran bulan ini untuk dianalisis.';const[c,v]=S.top[0];return`Bulan ini pengeluaran ${rp(S.mExp)}. Terbesar: ${S.top.slice(0,3).map(([k,x])=>`${k} ${rp(x)} (${Math.round(x/S.mExp*100)}%)`).join(', ')}.\n${c} paling besar, mulai dari sana jika ingin berhemat.`}
if(/utang|hutang/.test(t))return S.debt?`Total sisa utang ${rp(S.debt)}, cicilan ${rp(S.debtMonthly)}/bulan. Lihat detail dan simulasi pelunasan di Lainnya > Utang.`:'Tidak ada utang tercatat.';
if(/bulan lalu|dibanding|banding/.test(t)){if(!S.pExp)return'Belum ada data pengeluaran bulan lalu.';const d=S.mExp-S.pExp;return`Pengeluaran bulan ini ${rp(S.mExp)} vs bulan lalu ${rp(S.pExp)} (${d>=0?'naik':'turun'} ${rp(Math.abs(d))}).`}
if(/prediksi|forecast|\d+ hari|ke depan/.test(t)){const n=+(t.match(/(\d+) hari/)||[0,30])[1],f=forecast(S,n);return`Perkiraan saldo ${n} hari lagi: ${rp(f.mid)} (kisaran ${rp(f.low)} s.d. ${rp(f.high)}), tanpa pemasukan baru.`}
if(/saldo|sisa uang|uang saya/.test(t))return`Saldo ${rp(S.bal)}. Setelah cicilan bulanan: ${rp(S.usable)}. Tabungan terkumpul ${rp(S.sav)}.`;
return'Saya belum paham maksudmu. Mau mencatat transaksi, bertanya soal keuangan, atau menghapus sesuatu (chat atau transaksi)?'}
