// RENZZ AI — asisten keuangan LOKAL (aturan + kata kunci, bukan LLM).
// Semua jawaban dihitung dari data yang tersimpan (D). Jika data tidak ada, asisten berkata jujur, tidak mengarang.
let cfm=null,redraw=false,pend=null,lastTx=null,lastSig={},busy=false,chat=[{a:1,t:'Halo, saya asisten lokal RENZZ AI. Jawaban saya **dihitung dari data di HP ini**. Tanya saja, atau catat transaksi lewat chat.'}];
const GREET=chat[0].t;
const HELP='Saya bisa:\n- **Mencatat** ("beli rokok 12 ribu", "gaji 1,5 juta", "nabung 200 ribu"). Setiap catatan saya konfirmasi dulu.\n- **Menjawab** soal saldo, pengeluaran bulan ini, kategori terbesar, kondisi keuangan, kemampuan menabung, dan cara berhemat.\n- **Menghitung** prediksi saldo dan simulasi menabung.\n\nSaya mesin lokal berbasis aturan, bukan LLM.';
const QUICK=['Berapa pengeluaran saya bulan ini?','Kategori apa yang paling banyak menghabiskan uang?','Apakah kondisi keuangan saya sehat?','Berapa uang yang bisa saya tabung?','Bagaimana cara mengurangi pengeluaran?','Cukup sampai akhir bulan?','Prediksi 7 hari'];

/* ---------- Parser & percakapan (logika lama dipertahankan) ---------- */
function pick(q){const r=[];for(const m of q.toLowerCase().matchAll(/(\d{1,3}(?:\.\d{3})+|\d+(?:,\d+)?)\s*(juta|jt|ribu|rb|k)?\b/g)){const s=m[1];let n=s.includes('.')?+s.replace(/\./g,''):parseFloat(s.replace(',','.'));if(m[2]==='juta'||m[2]==='jt')n*=1e6;else if(m[2])n*=1e3;n=Math.round(n);if(n>0)r.push({n,u:!!m[2]})}
const w=r.filter(x=>x.u);return w.length?w[0].n:r.length?r[r.length-1].n:null}
const learned=()=>(META.find(x=>x.id==='learn')||{}).map||{};
const BLOCK={loan:'Pinjaman/utang baru dicatat lewat Lainnya > Utang',transfer:'Transfer antar dompet belum tersedia'};
// Dipakai form catat cepat (satu transaksi saja)
function parseTx(text){const{items}=NLU.parse(text,learned());if(!items.length)return null;if(items.length>1)return{unsupported:'Ada beberapa transaksi. Catat lewat tab RENZZ AI.'};const p=items[0];if(p.type==='debt')return{unsupported:'Bayar utang lewat Lainnya > Utang atau lewat chat.'};if(BLOCK[p.type])return{unsupported:BLOCK[p.type]+'.'};if(!p.amount)return{unsupported:'Nominal ambigu, tulis mis. "12rb".'};return{amount:p.amount,type:p.type,cat:p.cat,date:p.date,note:text.trim()}}
const lbl=p=>`${p.type==='income'?'pemasukan':p.type==='saving'?'tabungan':p.type==='debt'?'bayar utang':'pengeluaran'} ${(p.debtName||p.cat).toLowerCase()}${p.key&&p.type==='expense'&&!p.key.includes(p.cat.toLowerCase())?' ('+p.key+')':''} ${p.amount?rp(p.amount):'(nominal?)'}${p.date!==today()?' ['+p.date+']':''}`;
// Pertanyaan berikutnya, atau ringkasan untuk dikonfirmasi
function review(){
 for(const p of pend){
  if(p.needDate)return`Tanggal berapa untuk ${p.key||p.cat}? Tulis mis. "tanggal 25".`;
  if(!p.amount)return p.raw?`Maksudnya "${p.raw}" untuk ${p.key||p.cat} itu ${rp(p.raw*1000)} atau berapa? Tulis mis. "${p.raw}rb".`:`Berapa nominal ${p.key||'transaksinya'}?`;
  if(p.type==='debt'&&!p.debtId){const act=D.debts.filter(d=>d.total>d.paid),m=act.filter(d=>p.key.includes(d.name.toLowerCase())),d=m.length===1?m[0]:act.length===1?act[0]:null;
   if(!act.length){pend=null;return'Tidak ada utang aktif tercatat, jadi tidak ada yang saya simpan. Tambahkan dulu di Lainnya > Utang.'}
   if(!d)return`Bayar ${rp(p.amount)} untuk utang yang mana? ${act.map(x=>x.name).join(', ')}`;p.debtId=d.id;p.debtName=d.name}
  if(p.type==='expense'&&p.cat==='Lainnya'&&!p.key)return`${rp(p.amount)} itu untuk apa? (mis. makan, rokok, bensin)`}
 for(const d of D.debts){const sum=pend.filter(p=>p.debtId===d.id).reduce((s,p)=>s+p.amount,0);if(sum>d.total-d.paid)return`Pembayaran ${rp(sum)} melebihi sisa utang ${d.name} (${rp(d.total-d.paid)}). Tulis nominal yang benar.`}
 const sum=y=>pend.filter(p=>p.type===y).reduce((s,p)=>s+p.amount,0),out=pend.filter(p=>p.type!=='income').reduce((s,p)=>s+p.amount,0);
 const tot=[['income','Masuk'],['expense','Pengeluaran'],['saving','Tabungan'],['debt','Bayar utang']].filter(x=>sum(x[0])).map(x=>`${x[1]} ${rp(sum(x[0]))}`).join(' · ');
 const bal=stats(D).bal+sum('income')-out,warn=D.tx.length&&out&&bal<0?`\nPerhatian: saldo tercatat akan menjadi ${rp(bal)}.`:'';
 return pend.length===1?`Saya mendeteksi ${lbl(pend[0])}. Mau disimpan?${warn}`:`Saya menemukan ${pend.length} transaksi:\n${pend.map((p,i)=>`${i+1}. ${lbl(p)}`).join('\n')}\n${tot}\nTotal keluar: **${rp(out)}**.${warn}\nSimpan semua?`}
const valid=p=>Number.isSafeInteger(p.amount)&&p.amount>0&&p.amount<=1e12&&['income','expense','saving','debt'].includes(p.type)&&/^\d{4}-\d\d-\d\d$/.test(p.date)&&p.date<=today()&&!!p.cat;
async function commit(){
 const list=pend,msg=review();if(!pend)return msg;
 if(!/(Mau disimpan|Simpan semua)\?/.test(msg))return msg;
 if(!list.every(valid))return'Ada data yang tidak valid (nominal, kategori, atau tanggal). Belum ada yang disimpan.';
 const sig=JSON.stringify(list.map(p=>[p.note,p.amount,p.date]));
 if(lastSig.s===sig&&Date.now()-lastSig.t<3000){pend=null;return'Transaksi yang sama baru saja tersimpan; saya abaikan agar tidak ganda.'}
 list.forEach(p=>p.id=p.id||uid()); // id tetap: percobaan ulang tidak menggandakan
 const fail='Gagal menyimpan ke database. Daftarnya masih ada, ketik "simpan" untuk coba lagi.';
 try{const have=new Set((await DB.all('tx')).map(t=>t.id)),ops=[],debts={},fresh=await DB.all('debts');
  list.filter(p=>!have.has(p.id)).forEach((p,i)=>{let note=p.note;
   if(p.type==='debt'){const d=debts[p.debtId]||(debts[p.debtId]={...fresh.find(x=>x.id===p.debtId)});if(!d.id||d.paid+p.amount>d.total)throw new Error('utang berubah');d.paid+=p.amount;note='Bayar utang '+d.name}
   ops.push(['tx',{id:p.id,ts:Date.now()+i,date:p.date,amount:p.amount,type:p.type==='debt'?'expense':p.type,cat:p.cat,note,...(p.method&&{method:p.method})}])});
  Object.values(debts).forEach(d=>ops.push(['debts',d]));
  if(ops.length)await DB.putAll(ops);
  await load();
 }catch(e){console.error(e);return fail}
 if(!list.every(p=>D.tx.some(t=>t.id===p.id)))return fail;
 pend=null;lastSig={s:sig,t:Date.now()};lastTx=list[list.length-1];
 const add=list.filter(p=>p.learn);
 if(add.length)try{const map={...learned()};add.forEach(p=>map[p.learn]=p.cat);await DB.put('meta',{id:'learn',map});if(typeof loadMeta==='function')await loadMeta()}catch(e){console.error(e)}
 return`Berhasil disimpan ${list.length} transaksi:\n${list.map(p=>'- '+lbl(p)).join('\n')}\nSaldo sekarang ${rp(stats(D).bal)}.${list.q?'\n\n'+(answer2(list.q,list.q)||answer(list.q,D)):''}`}
// Jawaban lanjutan atau koreksi atas transaksi yang menunggu
function amend(n){
 const c=NLU.catOf(n,learned()),a=NLU.moneys(n).filter(x=>!x.amb),words=n.split(' ').length;
 if(/^(yang |transaksi )?(itu|tadi) (salah|hapus)$/.test(n)&&pend.length===1){pend.splice(0);return true}
 const ORD={pertama:0,kesatu:0,kedua:1,ketiga:2,keempat:3,terakhir:pend.length-1},om=n.match(/\b(pertama|kesatu|kedua|ketiga|keempat|terakhir)\b/),at=om?pend[ORD[om[1]]]:null;
 if(om&&!at)return false;
 n=n.replace(/\b([a-z]{4,})nya\b/g,'$1');
 const del=/\b(hapus|buang|coret)\b/.test(n);
 const fix=n.match(/bukan (.+?)[, ]+(?:itu |tapi |melainkan )(.+)/);
 const named=p=>p.key&&p.key.split(' ').some(w=>w.length>2&&n.split(/\W+/).includes(w));
 if(fix){const p=pend.find(x=>x.key.includes(fix[1].trim())||x.cat===NLU.catOf(fix[1]))||(pend.length===1&&pend[0]),nc=NLU.catOf(fix[2],learned());if(!p)return false;const k=NLU.keyword(fix[2]);Object.assign(p,{cat:nc||'Lainnya',key:k,note:k+' '+rp(p.amount||0)});return true}
 if(del){const t=at||pend.find(named)||(pend.length===1&&/\b(itu|tadi)\b/.test(n)?pend[0]:null);if(!t)return false;pend.splice(pend.indexOf(t),1);return true}
 // kalimat transaksi baru ditambahkan, bukan menimpa yang menunggu
 if(a.length&&!at&&/\b(beli|bayar|jajan|gaji|gajian|nabung|terima)\b/.test(n)&&!/ternyata|maksudnya|salah|koreksi|ganti|harusnya/.test(n)&&pend.every(p=>p.amount)){const more=NLU.parse(n,learned()).items.filter(p=>!BLOCK[p.type]);if(more.length){pend.push(...more);return true}}
 const need=pend.find(p=>!p.amount)||pend.find(p=>p.type==='debt'&&!p.debtId)||pend.find(p=>p.type==='expense'&&p.cat==='Lainnya'&&!p.key);
 const p=at||pend.find(named)||need||(pend.length===1?pend[0]:null);if(!p)return false;
 if(p.needDate){const d=NLU.dateOf(n);if(!d)return false;p.date=d;p.needDate=false;return true}
 if(p.type==='debt'&&!p.debtId){const d=D.debts.find(x=>n.includes(x.name.toLowerCase()));if(d){p.debtId=d.id;p.debtName=d.name;return true}}
 const marked=/ternyata|maksudnya|salah|koreksi|ganti|jadi|harusnya/.test(n);
 if(a.length===1&&(marked||words<=4)){p.amount=a[0].n;if(c)p.cat=c;return true}
 if(!a.length&&words<=3&&(c||need===p&&p.amount)){if(c&&p.cat==='Lainnya'&&/^[a-z]{4,}$/.test(p.key)){p.cat=c;p.learn=p.key;return true}p.cat=c||'Lainnya';p.key=NLU.keyword(n);p.note=p.key+' '+rp(p.amount||0);return true}
 return false}
const norm=s=>s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim();

/* ---------- Intent tambahan: semua dihitung dari data nyata ---------- */
function answer2(q,t){
  if(!D.tx.length)return null;
  const S=stats(D),mk=today().slice(0,7),day=new Date().getDate();
  if(/kategori/.test(t)&&!/hapus|ubah/.test(t)){if(!S.top.length)return'Belum ada pengeluaran bulan ini untuk dianalisis.';
    return`Kategori pengeluaran **bulan ini** (total ${rp(S.mExp)}):\n${S.top.slice(0,5).map(([k,v],i)=>`${i+1}. **${k}** ${rp(v)} (${Math.round(v/S.mExp*100)}%)`).join('\n')}\n\nPaling besar: **${S.top[0][0]}**.`}
  if(!/kurangi|mengurangi|hemat|irit|menekan/.test(t)&&/(pengeluaran|keluar|belanja|boros).*(bulan ini|sebulan|berjalan)|(bulan ini|sebulan).*(pengeluaran|keluar)|^(berapa )?(total )?pengeluaran( saya)?\??$/.test(t)){
    const n=D.tx.filter(x=>x.type==='expense'&&x.date.slice(0,7)===mk).length;
    let s=`Pengeluaran bulan ini: **${rp(S.mExp)}** dari ${n} transaksi.`;
    if(S.mInc)s+=`\nPemasukan bulan ini: **${rp(S.mInc)}**, selisih ${rp(S.mInc-S.mExp)}.`;
    if(S.top.length)s+=`\nTerbesar: ${S.top.slice(0,3).map(([k,v])=>`${k} ${rp(v)}`).join(', ')}.`;
    if(S.pExp){const d=S.mExp-S.pExp;s+=`\nBulan lalu: ${rp(S.pExp)} (${d>=0?'naik':'turun'} ${rp(Math.abs(d))}).\n_Catatan: bulan ini baru berjalan ${day} hari, jadi perbandingan ini belum sepadan._`}
    return s}
  if(/pemasukan|pendapatan/.test(t)&&/bulan ini|berapa/.test(t)&&!/catat/.test(t)){const n=D.tx.filter(x=>x.type==='income'&&x.date.slice(0,7)===mk).length;return S.mInc?`Pemasukan bulan ini: **${rp(S.mInc)}** dari ${n} transaksi. Total sepanjang data: ${rp(S.inc)}.`:'Belum ada pemasukan tercatat bulan ini.'}
  if(/sehat|kondisi keuangan|kesehatan keuangan|skor|keuangan saya (aman|bagus|baik)/.test(t)){
    const A=anData(30),H=health(S,A,30);if(H.score===undefined)return`Skor kesehatan keuangan belum bisa dihitung. ${H.why}`;
    return`Skor kesehatan keuangan 30 hari terakhir: **${H.score}/100** (${H.score>=75?'sehat':H.score>=50?'cukup':'perlu perhatian'}).\n${H.rows.map(r=>`- **${r[0]}** ${Math.round(r[1])}/100: ${r[2]}`).join('\n')}\n\nSkor adalah rata-rata komponen di atas, bukan nasihat keuangan profesional.`}
  if(/(bisa|mampu|sanggup|berapa|target|jumlah|total).*(tabung|menabung|nabung)|(tabung|menabung|tabungan).*(berapa|saya)/.test(t)&&amounts(q).length<2){
    const A=anData(30),net=A.inc-A.exp,n=D.tx.filter(x=>x.type==='expense').length;
    let s=`30 hari terakhir:\n- Arus kas bersih (pemasukan dikurangi pengeluaran tercatat): **${rp(net)}**\n- Saldo tersedia saat ini: **${rp(S.bal)}**\n- Tabungan yang benar-benar tercatat: **${rp(A.sav)}** (total ${rp(S.sav)})\n`;
    if(S.span>=30&&n>=10&&A.inc>0)s+=`- Potensi tabungan (estimasi): sekitar **${rp(Math.max(0,net-S.debtMonthly))}**, dengan asumsi catatanmu lengkap dan cicilan belum termasuk pengeluaran.`;
    else s+=`- Potensi tabungan: belum bisa dipastikan (riwayat ${S.span} hari, ${n} pengeluaran). Kebutuhan lain mungkin belum tercatat.`;
    if(A.inc>0){const g=Math.round(A.inc*.2);s+=`\nTarget umum 20% pemasukan = ${rp(g)}. ${A.sav>=g?'Tercapai menurut catatan tabunganmu.':'Belum tercapai menurut catatan tabunganmu.'}`}
    return s}
  if(/kurangi|mengurangi|hemat|irit|berhemat|menekan|tekan pengeluaran/.test(t)){
    if(!S.top.length)return'Belum ada pengeluaran bulan ini untuk dianalisis.';
    const [c,v]=S.top[0],tips=[`**${c}** adalah kategori terbesar (${rp(v)}, ${Math.round(v/S.mExp*100)}%). Memangkas 20% menghemat sekitar **${rp(Math.round(v*.2))}** per bulan.`];
    const rise=Object.keys(S.byCat).map(k=>[k,S.byCat[k]-(S.prevCat[k]||0)]).filter(x=>x[1]>0&&S.prevCat[x[0]]).sort((a,b)=>b[1]-a[1])[0];if(rise)tips.push(`**${rise[0]}** naik ${rp(rise[1])} dibanding bulan lalu. Cek apakah ada yang bisa ditunda.`);
    const big=D.tx.filter(x=>x.type==='expense'&&x.date.slice(0,7)===mk).sort((a,b)=>b.amount-a.amount)[0];if(big)tips.push(`Pengeluaran tunggal terbesar: "${big.note}" ${rp(big.amount)}.`);
    if(S.daily>0)tips.push(`Rata-rata ${rp(S.daily)}/hari. Menurunkannya 10% menghemat sekitar **${rp(Math.round(S.daily*.1*30))}** per bulan.`);
    return`Berdasarkan pengeluaranmu bulan ini:\n${tips.map(x=>'- '+x).join('\n')}\n\nIni simulasi dari data tercatat, bukan jaminan hasil.`}
  return null}

const DEL=/\b(hapus|hapuskan|hapusin|bersihkan|bersihin|kosongkan|kosongin|buang|clear|delete)\b/;
const ask_=(text,run)=>{cfm={run};return text+'\nJawab "ya" untuk menghapus atau "batal".'};
function delIntent(m){
 if(!DEL.test(m))return null;
 const all=/\b(semua|semuanya|seluruh)\b/.test(m),fin=/\b(data (keuangan|uang)|catatan (keuangan|uang))\b/.test(m),tx=/\btransaksi\b/.test(m),msg=/\b(pesan|chat|percakapan|obrolan|riwayat)\b/.test(m);
 if(fin)return ask_(`Hapus SEMUA data keuangan: ${D.tx.length} transaksi, ${D.debts.length} utang, ${D.goals.length} target? Riwayat chat tidak ikut terhapus. Tidak bisa dibatalkan, backup dulu.`,wipeFinance);
 if(tx&&all)return D.tx.length?ask_(`Hapus seluruh ${D.tx.length} transaksi? Saldo dan laporan akan berubah. Riwayat chat tidak ikut terhapus.`,()=>deleteTx(D.tx.slice())):'Tidak ada transaksi tersimpan.';
 if(msg&&!tx){
  if(/\bpesan\b/.test(m)&&!all){if(!/\b(tadi|terakhir|itu|ini)\b/.test(m))return'Mau hapus pesan terakhir atau semua pesan?';
   let i=chat.length-2;while(i>=0&&chat[i].a)i--;if(i<0)return'Tidak ada pesan sebelumnya.';const x=chat[i],y=chat[i+1]&&chat[i+1].a?chat[i+1]:null;
   return ask_(`Hapus pesan "${x.t.slice(0,60)}" beserta balasannya? Data keuangan tidak berubah.`,()=>{chat=chat.filter(z=>z!==x&&z!==y);redraw=true;return'Pesan dihapus.'})}
  return ask_('Anda yakin ingin menghapus seluruh riwayat chat? Data transaksi dan saldo tidak ikut terhapus.',clearChat)}
 if(pend)return null;
 if(all)return'Mau hapus yang mana: semua chat, semua transaksi, atau semua data keuangan?';
 const words=m.replace(DEL,'').replace(/\b(transaksi|yang|tadi|itu|ini|saya|dong|aja|terakhir|tersimpan)\b/g,'').trim().split(' ').filter(w=>w.length>2);
 const hit=words.length?D.tx.filter(t=>words.every(w=>(t.note+' '+t.cat).toLowerCase().includes(w))):/\b(terakhir|tadi)\b/.test(m)?D.tx.slice(0,1):[];
 if(!hit.length)return'Yang mana yang mau dihapus? Tulis mis. "hapus transaksi terakhir", "hapus transaksi rokok", atau "hapus chat".';
 if(hit.length>1)return`Ada ${hit.length} transaksi yang cocok:\n${hit.slice(0,5).map(t=>`- ${t.note} (${t.date})`).join('\n')}\nSebutkan lebih spesifik, atau hapus lewat menu Transaksi.`;
 return ask_(`Hapus transaksi "${hit[0].note}" ${rp(hit[0].amount)} (${hit[0].date})? Chat tidak ikut terhapus.`,()=>deleteTx(hit))}
function clearChat(){chat=[{a:1,t:GREET}];pend=null;lastTx=null;redraw=true;return'Riwayat chat sudah dibersihkan. Data keuangan tidak berubah.'}
async function deleteTx(list){try{await removeTx(list);await load()}catch(e){console.error(e);return'Gagal menghapus, data tidak berubah.'}
 if(list.some(x=>D.tx.some(t=>t.id===x.id)))return'Penghapusan belum terkonfirmasi database. Cek menu Transaksi.';lastTx=null;return`${list.length} transaksi dihapus. Saldo sekarang ${rp(stats(D).bal)}.`}
async function wipeFinance(){try{await DB.replaceAll({});await load()}catch(e){console.error(e);return'Gagal menghapus, data tidak berubah.'}pend=null;lastTx=null;return D.tx.length+D.debts.length+D.goals.length?'Penghapusan belum terkonfirmasi database.':'Semua data keuangan sudah dihapus. Riwayat chat tetap ada.'}

async function converse(q,n){
 const t=NLU.normalize(q),m=norm(t);
 const yes=/^(ya|iya|y|ok|oke|simpan|betul|benar|lanjut|sip|gas)( (ya|aja|dong|simpan|semua|deh|betul|benar))*$/.test(m),no=/^(batal|batalkan|tidak|jangan|cancel)( (jadi|usah|disimpan|semua|aja|deh|dulu))*$/.test(m);
 if(cfm){const c=cfm;cfm=null;if(/^(hapus|(ya|iya|y|ok|oke|betul|benar|lanjut)( (hapus|aja|dong|semua|semuanya))*)$/.test(m))return c.run();if(no||/^(tidak|jangan|batal)/.test(m))return'Penghapusan dibatalkan, tidak ada yang dihapus.'}
 const del=delIntent(m);if(del)return del;
 const isQ=/\?|\b(berapa|kenapa|apakah|kapan|bagaimana|gimana|cukup|aman|mampu)\b/.test(t),base=(pend&&pend[0])||lastTx;
 if(base&&base.amount&&!NLU.moneys(t).length&&/(setiap|tiap) hari|sebulan|per bulan/.test(m)&&/kalau|jika|berapa/.test(m))return`Jika ${lbl(base)} terjadi setiap hari: ${rp(base.amount)} x 30 = ${rp(base.amount*30)} per bulan (simulasi 30 hari, bukan data tercatat).`;
 if(/\bsemua(nya)? (hapus|batal)|^(hapus|batalkan) semua/.test(m)&&pend){pend=null;return'Dibatalkan, tidak ada yang disimpan.'}
 const forget=m.match(/^lupakan (\w+)/);if(forget){const map={...learned()};if(!map[forget[1]])return'Tidak ada preferensi untuk kata itu.';delete map[forget[1]];await DB.put('meta',{id:'learn',map});if(typeof loadMeta==='function')await loadMeta();return`Preferensi untuk "${forget[1]}" sudah dihapus. Transaksi lama tidak diubah.`}
 if(/^(lihat )?kamus( saya)?$/.test(m)){const e=Object.entries(learned());return e.length?e.map(([k,v])=>`- ${k} → ${v}`).join('\n')+'\nHapus dengan "lupakan <kata>".':'Belum ada preferensi kata tersimpan.'}
 if(no){const had=pend;pend=null;return had?'Dibatalkan, tidak ada yang disimpan.':'Tidak ada yang sedang menunggu konfirmasi.'}
 if(yes)return pend?commit():'Tidak ada transaksi yang menunggu konfirmasi.';
 const QR=/\?|\b(berapa|kenapa|apakah|kapan|bagaimana|gimana|cukup|aman|mampu)\b/;
 if(!pend&&isQ){const part=q.split(/,(?!\d)|\.(?!\d)/),ask=part.filter(x=>QR.test(NLU.normalize(x))),rest=part.filter(x=>!ask.includes(x)).join(', ');
  if(ask.length&&/\b(beli|bayar|gaji|gajian|dapat|terima|nabung)\b/.test(NLU.normalize(rest))){const g=NLU.parse(rest,learned()).items.filter(p=>!BLOCK[p.type]);if(g.length){pend=g;pend.q=NLU.normalize(ask.join(' '));return review()+'\nPertanyaanmu saya jawab setelah disimpan.'}}}
 if(pend&&!isQ){if(amend(t)){if(!pend.length){pend=null;return'Dibatalkan, tidak ada yang disimpan.'}return'Saya perbarui. '+review()}
  return`Masih ada yang menunggu konfirmasi. ${review()}\nJawab "batal" untuk membatalkan.`}
 if(/^(bantu|help|menu|bisa apa)/.test(m))return HELP;
 if(/^(halo|hai|hi|pagi|siang|sore|malam|assalamualaikum|makasih|terima kasih)\b/.test(m)&&!NLU.moneys(t).length)return'Halo! Mau catat transaksi atau cek keuangan?';
 if(/\b(hapus|edit|ubah)\b.*\btransaksi\b/.test(m))return'Untuk transaksi yang sudah tersimpan, ubah atau hapus lewat menu Transaksi agar tidak salah pilih.';
 if(isQ){const a=NLU.moneys(t);if(/\b(mampu|bisa)\b.*\bbeli\b/.test(t)&&a.length===1&&!a[0].amb){const S=stats(D),r=S.usable-a[0].n;return`Saldo tercatat ${rp(S.bal)}, cicilan bulanan ${rp(S.debtMonthly)}, estimasi dana tersedia ${rp(S.usable)}. Setelah membeli ${rp(a[0].n)}: ${rp(r)}. ${r<0?'Dananya belum cukup.':'Cukup menurut data tercatat, tapi sisakan untuk kebutuhan harian.'}`}}
 else{const{items,skipped}=NLU.parse(q,learned()),good=items.filter(p=>!BLOCK[p.type]),bad=items.filter(p=>BLOCK[p.type]);
  const info=[...new Set(bad.map(p=>BLOCK[p.type]))].map(x=>x+', jadi tidak saya catat.').join(' ');
  if(good.length){pend=good;return(info?info+'\n':'')+review()}
  if(info)return info;if(skipped.length)return'Itu terdengar seperti rencana atau pembatalan, jadi tidak saya catat.';
  if(/\b(tambah|catat)\b.*\b(pengeluaran|pemasukan)\b/.test(t)){const inc=/pemasukan/.test(t);pend=[{type:inc?'income':'expense',cat:inc?'Pendapatan':'Lainnya',amount:null,date:NLU.dateOf(t)||today(),key:'',note:inc?'pemasukan':'pengeluaran'}];return review()}}
 return answer2(t,t)||answer(t,D)}

/* ---------- Penyimpanan riwayat chat (IndexedDB, store meta) ---------- */
const saveChat=()=>DB.put('meta',{id:'chat',msgs:chat.slice(-60),pend,pq:pend&&pend.q}).catch(()=>{});
function initChat(){const m=META.find(x=>x.id==='chat');if(m&&Array.isArray(m.msgs)&&m.msgs.length)chat=m.msgs;if(m&&Array.isArray(m.pend)){pend=m.pend;pend.q=m.pq}}
function resetChat(silent){cfm=null;chat=[{a:1,t:GREET}];pend=null;lastTx=null;if(!silent)saveChat();else DB.del('meta','chat').catch(()=>{})}

/* ---------- Tampilan ---------- */
function md(t){const L=esc(t).split('\n');let o='',list=null;const close=()=>{if(list){o+='</'+list+'>';list=null}};
  const inl=s=>s.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/(^|[\s(])_(.+?)_(?=[\s).,]|$)/g,'$1<em>$2</em>').replace(/(-?Rp[\d.]+)/g,'<span class="amt">$1</span>');
  for(const l of L){const b=l.match(/^\s*[-•]\s+(.*)/),nn=l.match(/^\s*\d+[.)]\s+(.*)/);
    if(b){if(list!=='ul'){close();o+='<ul>';list='ul'}o+='<li>'+inl(b[1])+'</li>'}
    else if(nn){if(list!=='ol'){close();o+='<ol>';list='ol'}o+='<li>'+inl(nn[1])+'</li>'}
    else{close();if(l.trim())o+='<p>'+inl(l)+'</p>'}}
  close();return o}
const msgHtml=m=>m.a?`<div class="mr"><div class="av">${I('ai')}</div><div class="m a">${md(m.t)}</div></div>`:`<div class="mr u"><div class="m u">${esc(m.t)}</div></div>`;
const typingHtml=`<div class="mr" id="typ"><div class="av">${I('ai')}</div><div class="m a"><span class="dots" aria-label="RENZZ AI sedang mengetik"><i></i><i></i><i></i></span></div></div>`;
const welcome=()=>chat.length<=1;
function chatHtml(){return chat.map(msgHtml).join('')+(welcome()?`<div class="sugg stag">${QUICK.slice(0,5).map(q=>`<button data-a="ask" data-q="${esc(q)}">${I('ai')}<span>${esc(q)}</span></button>`).join('')}</div>`:'')}
const actionsHtml=()=>cfm?`<div class="chips" style="margin-bottom:8px"><button class="chip on" data-a="ask" data-q="ya">Ya, hapus</button><button class="chip" data-a="ask" data-q="batal">Batal</button></div>`:pend?`<div class="chips" id="pact" style="margin-bottom:8px"><button class="chip on" data-a="ask" data-q="ya">${I('check','sm')}Ya, simpan</button><button class="chip" data-a="ask" data-q="batal">Batal</button></div>`:'';
views.ai=()=>`<div class="ai"><header class="page-h" style="margin-bottom:12px"><div class="ttl"><div class="t-cap">Asisten keuangan lokal</div><h1>RENZZ AI</h1></div><span class="pill warn offline-pill">${I('wifi-off','sm')}Offline</span><button class="ib" data-a="newChat" aria-label="Percakapan baru">${I('refresh')}</button></header>
<div id="avatar-slot"></div>
<div class="msgs" id="ch" role="log" aria-live="polite">${chatHtml()}</div>
<div class="dock"><div id="pa">${actionsHtml()}</div>${welcome()?'':`<div class="chips" aria-label="Pertanyaan cepat">${QUICK.map(q=>`<button class="chip" data-a="ask" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>`}<form class="cmp" id="cf" autocomplete="off"><textarea id="qi" rows="1" maxlength="400" placeholder="Tanya atau catat transaksi…" aria-label="Pesan"></textarea><button class="send" type="submit" aria-label="Kirim" id="sb" disabled>${I('send')}</button></form></div></div>`;
inits.ai=anim=>{const i=$('#qi'),f=$('#cf'),b=$('#sb');if(!i)return;
  const fit=()=>{i.style.height='auto';i.style.height=Math.min(120,i.scrollHeight)+'px';b.disabled=!i.value.trim()||busy};
  i.oninput=fit;i.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();f.requestSubmit()}};
  f.onsubmit=e=>{e.preventDefault();ask()};if(typeof Avatar!=='undefined')Avatar.mount($('#avatar-slot'));bottom(true)};
const bottom=instant=>{const go=()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:instant||RM()?'auto':'smooth'});requestAnimationFrame(go)};
ACT.ask=d=>ask(d.q);
ACT.newChat=async()=>{if(chat.length>1&&!(await confirmBox('Percakapan baru?','Riwayat chat saat ini akan dihapus. Data keuanganmu tidak terpengaruh.','Mulai baru')))return;resetChat();render(true)};
async function ask(q){
  const i=$('#qi');q=(q!=null?q:(i?i.value:'')).trim();if(!q||busy)return;busy=true;
  const ch=$('#ch');if(i){i.value='';i.style.height='auto'}const sb=$('#sb');if(sb)sb.disabled=true;
  const wasWelcome=welcome();chat.push({t:q});
  if(ch){const s=ch.querySelector('.sugg');if(s)s.remove();ch.insertAdjacentHTML('beforeend',msgHtml(chat[chat.length-1])+typingHtml);bottom();const pa=$('#pa');if(pa)pa.innerHTML=''}
  const t0=performance.now();let a;
  try{a=await converse(q,norm(q))}catch(e){console.error(e);a='Terjadi kesalahan: '+e.message+'. Tidak ada data yang berubah.'}
  const w=(RM()?0:520)-(performance.now()-t0);if(w>0)await sleep(w);
  chat.push({a:1,t:a});saveChat();const full=redraw;redraw=false;busy=false;
  if($('#ch')){const ty=$('#typ');if(ty)ty.remove();if(full)$('#ch').innerHTML=chat.map(msgHtml).join('');else $('#ch').insertAdjacentHTML('beforeend',msgHtml(chat[chat.length-1]));const pa=$('#pa');if(pa)pa.innerHTML=actionsHtml();if(wasWelcome){const d=document.querySelector('.dock');if(d&&!d.querySelector('.chips[aria-label]'))d.querySelector('#pa').insertAdjacentHTML('afterend',`<div class="chips" aria-label="Pertanyaan cepat">${QUICK.map(x=>`<button class="chip" data-a="ask" data-q="${esc(x)}">${esc(x)}</button>`).join('')}</div>`)}const ii=$('#qi');if(ii&&ii.value.trim()){const s2=$('#sb');if(s2)s2.disabled=false}bottom()}
}
