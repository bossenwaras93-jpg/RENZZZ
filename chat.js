// RENZZ AI — asisten keuangan LOKAL (aturan + kata kunci, bukan LLM).
// Semua jawaban dihitung dari data yang tersimpan (D). Jika data tidak ada, asisten berkata jujur, tidak mengarang.
let pend=null,lastTx=null,busy=false,chat=[{a:1,t:'Halo, saya asisten lokal RENZZ AI. Jawaban saya **dihitung dari data di HP ini**. Tanya saja, atau catat transaksi lewat chat.'}];
const GREET=chat[0].t;
const HELP='Saya bisa:\n- **Mencatat** ("beli rokok 12 ribu", "gaji 1,5 juta", "nabung 200 ribu"). Setiap catatan saya konfirmasi dulu.\n- **Menjawab** soal saldo, pengeluaran bulan ini, kategori terbesar, kondisi keuangan, kemampuan menabung, dan cara berhemat.\n- **Menghitung** prediksi saldo dan simulasi menabung.\n\nSaya mesin lokal berbasis aturan, bukan LLM.';
const QUICK=['Berapa pengeluaran saya bulan ini?','Kategori apa yang paling banyak menghabiskan uang?','Apakah kondisi keuangan saya sehat?','Berapa uang yang bisa saya tabung?','Bagaimana cara mengurangi pengeluaran?','Cukup sampai akhir bulan?','Prediksi 7 hari'];

/* ---------- Parser & percakapan (logika lama dipertahankan) ---------- */
function pick(q){const r=[];for(const m of q.toLowerCase().matchAll(/(\d{1,3}(?:\.\d{3})+|\d+(?:,\d+)?)\s*(juta|jt|ribu|rb|k)?\b/g)){const s=m[1];let n=s.includes('.')?+s.replace(/\./g,''):parseFloat(s.replace(',','.'));if(m[2]==='juta'||m[2]==='jt')n*=1e6;else if(m[2])n*=1e3;n=Math.round(n);if(n>0)r.push({n,u:!!m[2]})}
const w=r.filter(x=>x.u);return w.length?w[0].n:r.length?r[r.length-1].n:null}
function catOf(t){for(const k in CATS)if(CATS[k].some(w=>t.includes(w)))return k;return null}
function parseTx(text){const t=text.toLowerCase(),a=pick(text);if(!a||a>1e12)return null;
let date=today();if(/kemarin/.test(t))date=new Date(Date.now()-864e5-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
if(/transfer|pindah/.test(t))return{unsupported:'Transfer antar dompet belum tersedia di versi ini, jadi tidak saya catat agar saldo tidak salah.'};
if(/bayar\s+(utang|hutang|cicilan)/.test(t))return{unsupported:'Pembayaran utang dicatat lewat tombol Bayar di Lainnya > Utang agar sisa utang ikut berkurang.'};
let type='expense',cat=catOf(t)||'Lainnya';
if((/\b(gaji|gajian|bonus|honor|komisi|pendapatan|untung)\b|uang masuk|terima/.test(t))&&!/\b(beli|belanja|bayar)\b/.test(t)){type='income';cat='Pendapatan'}
else if(/nabung|menabung|tabung/.test(t)){type='saving';cat='Tabungan'}
return{amount:a,type,cat,date,note:text.trim()}}
const lbl=p=>`${p.type==='income'?'pemasukan':p.type==='saving'?'tabungan':'pengeluaran'} ${p.cat.toLowerCase()} ${rp(p.amount)}${p.date!==today()?' ('+p.date+')':''}`;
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
  if(/(bisa|mampu|sanggup).*(tabung|menabung|nabung)|berapa.*(tabung|menabung)|(tabung|menabung).*berapa/.test(t)&&!(pick(q)&&amounts(q).length>1)){
    const A=anData(30);if(A.inc<=0)return'Belum ada pemasukan tercatat dalam 30 hari terakhir, jadi saya belum bisa menghitung kemampuan menabung. Catat pemasukan dulu.';
    const left=A.inc-A.exp,g20=Math.round(A.inc*.2);
    let s=`30 hari terakhir: pemasukan **${rp(A.inc)}**, pengeluaran **${rp(A.exp)}**, sisa **${rp(left)}**.`;
    if(left>0)s+=`\nArtinya kamu bisa menabung hingga **${rp(left)}** per bulan jika pola ini berlanjut. Patokan umum 20% pemasukan = ${rp(g20)}${left>=g20?' (tercapai)':' (belum tercapai)'}.`;
    else s+='\nPengeluaran melebihi pemasukan, jadi belum ada ruang menabung. Kurangi pengeluaran dulu.';
    if(S.debtMonthly)s+=`\nCicilan aktif tercatat ${rp(S.debtMonthly)}/bulan; pastikan sudah termasuk dalam pengeluaran.`;return s}
  if(/kurangi|mengurangi|hemat|irit|berhemat|menekan|tekan pengeluaran/.test(t)){
    if(!S.top.length)return'Belum ada pengeluaran bulan ini untuk dianalisis.';
    const [c,v]=S.top[0],tips=[`**${c}** adalah kategori terbesar (${rp(v)}, ${Math.round(v/S.mExp*100)}%). Memangkas 20% menghemat sekitar **${rp(Math.round(v*.2))}** per bulan.`];
    const rise=Object.keys(S.byCat).map(k=>[k,S.byCat[k]-(S.prevCat[k]||0)]).filter(x=>x[1]>0&&S.prevCat[x[0]]).sort((a,b)=>b[1]-a[1])[0];if(rise)tips.push(`**${rise[0]}** naik ${rp(rise[1])} dibanding bulan lalu. Cek apakah ada yang bisa ditunda.`);
    const big=D.tx.filter(x=>x.type==='expense'&&x.date.slice(0,7)===mk).sort((a,b)=>b.amount-a.amount)[0];if(big)tips.push(`Pengeluaran tunggal terbesar: "${big.note}" ${rp(big.amount)}.`);
    if(S.daily>0)tips.push(`Rata-rata ${rp(S.daily)}/hari. Menurunkannya 10% menghemat sekitar **${rp(Math.round(S.daily*.1*30))}** per bulan.`);
    return`Berdasarkan pengeluaranmu bulan ini:\n${tips.map(x=>'- '+x).join('\n')}\n\nIni simulasi dari data tercatat, bukan jaminan hasil.`}
  return null}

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
return answer2(q,q.toLowerCase())||answer(q,D)}

/* ---------- Penyimpanan riwayat chat (IndexedDB, store meta) ---------- */
const saveChat=()=>DB.put('meta',{id:'chat',msgs:chat.slice(-60)}).catch(()=>{});
function initChat(){const m=META.find(x=>x.id==='chat');if(m&&Array.isArray(m.msgs)&&m.msgs.length)chat=m.msgs}
function resetChat(silent){chat=[{a:1,t:GREET}];pend=null;lastTx=null;if(!silent)saveChat();else DB.del('meta','chat').catch(()=>{})}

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
const actionsHtml=()=>pend?`<div class="chips" id="pact" style="margin-bottom:8px"><button class="chip on" data-a="ask" data-q="ya">${I('check','sm')}Ya, simpan</button><button class="chip" data-a="ask" data-q="batal">Batal</button></div>`:'';
views.ai=()=>`<div class="ai"><header class="page-h" style="margin-bottom:12px"><div class="ttl"><div class="t-cap">Asisten keuangan lokal</div><h1>RENZZ AI</h1></div><span class="pill warn offline-pill">${I('wifi-off','sm')}Offline</span><button class="ib" data-a="newChat" aria-label="Percakapan baru">${I('refresh')}</button></header>
<div class="msgs" id="ch" role="log" aria-live="polite">${chatHtml()}</div>
<div class="dock"><div id="pa">${actionsHtml()}</div>${welcome()?'':`<div class="chips" aria-label="Pertanyaan cepat">${QUICK.map(q=>`<button class="chip" data-a="ask" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>`}<form class="cmp" id="cf" autocomplete="off"><textarea id="qi" rows="1" maxlength="400" placeholder="Tanya atau catat transaksi…" aria-label="Pesan"></textarea><button class="send" type="submit" aria-label="Kirim" id="sb" disabled>${I('send')}</button></form></div></div>`;
inits.ai=anim=>{const i=$('#qi'),f=$('#cf'),b=$('#sb');if(!i)return;
  const fit=()=>{i.style.height='auto';i.style.height=Math.min(120,i.scrollHeight)+'px';b.disabled=!i.value.trim()||busy};
  i.oninput=fit;i.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();f.requestSubmit()}};
  f.onsubmit=e=>{e.preventDefault();ask()};bottom(true)};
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
  chat.push({a:1,t:a});saveChat();busy=false;
  if($('#ch')){const ty=$('#typ');if(ty)ty.remove();$('#ch').insertAdjacentHTML('beforeend',msgHtml(chat[chat.length-1]));const pa=$('#pa');if(pa)pa.innerHTML=actionsHtml();if(wasWelcome){const d=document.querySelector('.dock');if(d&&!d.querySelector('.chips[aria-label]'))d.querySelector('#pa').insertAdjacentHTML('afterend',`<div class="chips" aria-label="Pertanyaan cepat">${QUICK.map(x=>`<button class="chip" data-a="ask" data-q="${esc(x)}">${esc(x)}</button>`).join('')}</div>`)}const ii=$('#qi');if(ii&&ii.value.trim()){const s2=$('#sb');if(s2)s2.disabled=false}bottom()}
}
