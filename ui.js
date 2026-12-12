// RENZZ AI — komponen UI bersama + halaman: Home, Transaksi, Lainnya, Utang, Target, Pengaturan.
// Semua angka berasal dari D (IndexedDB) dan stats() di engine.js. Tidak ada data contoh.

/* ===================== Komponen bersama ===================== */
const CAT={Makanan:['food','#f2b84b'],Rokok:['smoke','#f27474'],Transportasi:['car','#5ec8e5'],Hiburan:['game','#c48bf2'],Belanja:['bag','#f28bb5'],Tagihan:['bolt','#8da2ff'],Cicilan:['card','#f2955b'],Tabungan:['coins','#34d3a0'],Pendapatan:['income','#34d3a0'],Lainnya:['tag','#8d96a8']};
const catI=c=>CAT[c]||CAT.Lainnya;
const catCol=(c,i=0)=>CAT[c]?CAT[c][1]:['#8da2ff','#5ec8e5','#f2b84b','#c48bf2','#f28bb5'][i%5];
const tile=(c,cls='')=>{const[i,col]=catI(c);return`<div class="tile ${cls}" style="--c:${col}">${I(i)}</div>`};
const iconTile=(ic,col,cls='')=>`<div class="tile ${cls}" style="--c:${col}">${I(ic)}</div>`;
function rpc(n){const a=Math.abs(Math.round(n)),s=n<0?'-':'',f=(x,u)=>s+'Rp'+(Math.round(x*10)/10).toString().replace('.',',')+' '+u;if(a>=1e9)return f(a/1e9,'M');if(a>=1e6)return f(a/1e6,'jt');if(a>=1e4)return f(a/1e3,'rb');return rp(n)}
const empty=(ic,t,x,btn='')=>`<div class="empty"><div class="eic">${I(ic)}</div><h3>${t}</h3><p>${x}</p>${btn}</div>`;
const pbar=(p,cls='')=>`<div class="pbar ${cls}" role="progressbar" aria-valuenow="${Math.round(p)}" aria-valuemin="0" aria-valuemax="100"><i style="--w:${Math.max(0,Math.min(100,p))}%"></i></div>`;
const ring=(p,size,cls='',inner)=>{const v=Math.max(0,Math.min(100,p));return`<div class="ring ${cls}" style="width:${size}px;height:${size}px"><svg viewBox="0 0 36 36" width="${size}" height="${size}"><circle class="rb" cx="18" cy="18" r="15.9155" stroke-width="3.2"/><circle class="rf" cx="18" cy="18" r="15.9155" stroke-width="3.2" style="--d:${v}"/></svg><div class="rc" style="font-size:${Math.round(size/4.4)}px">${inner==null?Math.round(p)+'%':inner}</div></div>`};
const TL={income:'Pemasukan',expense:'Pengeluaran',saving:'Tabungan'};
const secH=(t,link)=>`<div class="sec-h"><h2>${t}</h2>${link||''}</div>`;
const more=(a,l,extra='')=>`<button class="lnk" data-a="${a}" ${extra}>${l}${I('chev-r','sm')}</button>`;
function txRow(t,withDate){const inc=t.type==='income';return`<div class="li" role="button" tabindex="0" data-a="editTx" data-id="${esc(t.id)}">${tile(t.cat)}<div class="mid"><div class="tt ell">${esc(t.note)}</div><div class="sb ell">${esc(t.cat)}${withDate?' · '+fd(t.date):''}</div></div><div class="rt"><span class="amtc ${inc?'pos':''}">${inc?'+':'−'}${rp(t.amount)}</span></div></div>`}
const back=(to,label)=>`<button class="back" data-a="nav" data-t="${to}">${I('chev-l','sm')}${label}</button>`;

/* ===================== HOME ===================== */
let HP='month';
ACT.hp=d=>{HP=d.p;render()};
ACT.goTx=d=>{TF={...TFD,type:d.type||'all',period:d.period||'all',cat:d.cat||''};go('tx')};
function flow14(){const days=[];for(let i=13;i>=0;i--)days.push({d:$d(i),inc:0,exp:0});const m=new Map(days.map(x=>[x.d,x]));D.tx.forEach(t=>{const b=m.get(t.date);if(!b)return;if(t.type==='income')b.inc+=t.amount;else if(t.type==='expense')b.exp+=t.amount});return days}
const dm=s=>s.slice(8,10)+'/'+s.slice(5,7);
function flowSvg(days){const W=340,H=112,L=2,B=16,T=6,n=days.length,mx=Math.max(1,...days.flatMap(d=>[d.inc,d.exp])),gw=(W-2*L)/n,bw=Math.max(3,gw*.3),ch=H-T-B;
  const bar=(v,x,c,j)=>{if(!v)return'';const h=Math.max(2,ch*v/mx);return`<rect class="fb" style="--j:${j}" x="${x.toFixed(1)}" y="${(H-B-h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${c}"/>`};
  const g=days.map((d,i)=>{const x0=L+i*gw+(gw-2*bw-2)/2;return`<g class="fg" data-i="${i}"><rect x="${(L+i*gw).toFixed(1)}" y="0" width="${gw.toFixed(1)}" height="${H}" fill="transparent"/>${bar(d.inc,x0,'var(--pos)',i)}${bar(d.exp,x0+bw+2,'var(--neg)',i)}</g>`}).join('');
  return`<svg viewBox="0 0 ${W} ${H}" class="cs" role="img" aria-label="Grafik arus kas 14 hari terakhir"><line x1="${L}" x2="${W-L}" y1="${H-B}" y2="${H-B}" class="gl"/>${g}<text x="${L}" y="${H-3}" class="al">${dm(days[0].d)}</text><text x="${W-L}" y="${H-3}" text-anchor="end" class="al">Hari ini</text></svg>`}
function flowInfo(days,i){if(i==null){const a=days.reduce((s,d)=>s+d.inc,0),b=days.reduce((s,d)=>s+d.exp,0);return`<span class="t-mut">Bersih 14 hari</span><b class="${a-b<0?'neg':'pos'}">${a-b>=0?'+':''}${rp(a-b)}</b>`}const d=days[i];return`<span class="t-mut">${fd(d.d)}</span><span><b class="pos">↑ ${rpc(d.inc)}</b> &nbsp;<b class="neg">↓ ${rpc(d.exp)}</b></span>`}
function homeInsights(S){const o=[];
  if(S.pExp&&S.mExp>S.pExp)o.push(['w','al',`Pengeluaran bulan ini naik <b>${rp(S.mExp-S.pExp)}</b> dari bulan lalu.`]);
  else if(S.pExp&&S.mExp>0&&S.mExp<=S.pExp)o.push(['p','ok',`Pengeluaran bulan ini <b>${rp(S.pExp-S.mExp)}</b> lebih rendah dari bulan lalu.`]);
  if(S.top.length)o.push(['n','inf',`Pengeluaran terbesar bulan ini: <b>${esc(S.top[0][0])}</b> (${rp(S.top[0][1])}, ${Math.round(S.top[0][1]/S.mExp*100)}%).`]);
  if(S.span>=7&&S.daily>0){if(S.bal<=0)o.push(['w','al','Saldo nol atau negatif. Periksa pencatatan atau tunda pengeluaran tidak wajib.']);else o.push(['t','bu',`Dengan pola 30 hari terakhir, saldo bertahan sekitar <b>${Math.floor(S.bal/S.daily)} hari</b> tanpa pemasukan baru.`])}
  if(!o.length)o.push(['n','bu','Mulai catat transaksi agar RENZZ AI bisa memberi insight dari datamu.']);
  return o.slice(0,3)}
const INS_IC={al:'alert',ok:'check-c',inf:'info',bu:'bulb'};
views.home=()=>{
  const S=stats(D),h=new Date().getHours(),g=h<11?'Selamat pagi':h<15?'Selamat siang':h<18?'Selamat sore':'Selamat malam',has=D.tx.length>0;
  const A=anData(30),H=health(S,A,30),inc=HP==='month'?S.mInc:S.inc,exp=HP==='month'?S.mExp:S.exp,net=inc-exp,per=HP==='month'?'month':'all';
  const st=!has?['Belum ada data','info']:H.score===undefined?['Skor belum dihitung','info']:H.score>=75?['Sehat','pos']:H.score>=50?['Cukup stabil','warn']:['Perlu perhatian','neg'];
  const sum=!has?'Catat transaksi pertamamu untuk melihat ringkasan kondisi keuanganmu.':`Bulan ini ${S.mInc>=S.mExp?'surplus':'defisit'} ${rp(Math.abs(S.mInc-S.mExp))}.${S.span>=7&&S.daily>0&&S.bal>0?` Saldo cukup ±${Math.floor(S.bal/S.daily)} hari pada pola belanja 30 hari terakhir.`:''}`;
  const days=flow14(),anyFlow=days.some(d=>d.inc||d.exp);
  const hero=`<section class="hero"><div class="hero-top"><span class="t-cap">Total saldo</span><div class="seg sm" role="group" aria-label="Periode ringkasan"><button class="${HP==='month'?'on':''}" data-a="hp" data-p="month">Bulan ini</button><button class="${HP==='all'?'on':''}" data-a="hp" data-p="all">Semua</button></div></div>
<div class="big num ${S.bal<0?'neg':''}">${cuS(S.bal)}</div><div class="t-mut">Bisa dipakai setelah cicilan bulanan <b style="color:var(--tx2)">${rp(S.usable)}</b></div>
<div class="stats"><button class="stat" data-a="goTx" data-type="income" data-period="${per}"><div class="t-cap pos">${I('down','sm')}Pemasukan</div><b class="pos num">${cuS(inc,'rpc')}</b></button><button class="stat" data-a="goTx" data-type="expense" data-period="${per}"><div class="t-cap neg">${I('up','sm')}Pengeluaran</div><b class="neg num">${cuS(exp,'rpc')}</b></button><button class="stat" data-a="nav" data-t="an"><div class="t-cap ${net<0?'neg':'pos'}">${I('trend','sm')}Bersih</div><b class="num ${net<0?'neg':'pos'}">${net>0?'+':''}${cuS(net,'rpc')}</b></button></div></section>`;
  const status=`<div class="grp" style="margin-top:12px"><div class="li" role="button" tabindex="0" data-a="nav" data-t="an">${iconTile('pulse',st[1]==='pos'?'#34d3a0':st[1]==='warn'?'#f2b84b':st[1]==='neg'?'#f27474':'#8da2ff')}<div class="mid"><div class="tt">Kondisi keuangan: <span class="${st[1]}">${st[0]}</span></div><div class="sb" style="white-space:normal">${sum}</div></div>${H.score!==undefined&&has?`<div class="rt"><span class="amtc">${H.score}</span><div class="sb">/100</div></div>`:I('chev-r','sm')}</div></div>`;
  const flow=`<section class="sec">${secH('Arus kas · 14 hari',more('nav','Analitik','data-t="an"'))}${anyFlow?`<div class="surf"><div class="fi" id="fi">${flowInfo(days)}</div>${flowSvg(days)}<div class="lgd"><span><i class="g"></i>Pemasukan</span><span><i class="r"></i>Pengeluaran</span></div></div>`:empty('trend','Belum ada arus kas',has?'Tidak ada transaksi dalam 14 hari terakhir.':'Catat pemasukan dan pengeluaran pertamamu untuk melihat grafik ini.',`<button class="btn" data-a="addTx">${I('plus','sm')}Tambah transaksi</button>`)}</section>`;
  const e=S.top.slice(0,4),cats=e.length?`<section class="sec">${secH('Kategori teratas · bulan ini',more('goTx','Semua','data-type="expense" data-period="month"'))}<div class="surf"><div class="stk">${e.map(([k,v],i)=>`<i style="--f:${v};--c:${catCol(k,i)}"></i>`).join('')}</div><div style="margin:10px -14px -12px">${e.slice(0,3).map(([k,v])=>`<div class="li" role="button" tabindex="0" data-a="goTx" data-type="expense" data-period="month" data-cat="${esc(k)}" style="min-height:52px">${tile(k)}<div class="mid"><div class="tt">${esc(k)}</div></div><div class="rt"><span class="amtc">${rp(v)}</span><div class="sb">${Math.round(v/S.mExp*100)}%</div></div></div>`).join('')}</div></div></section>`:'';
  const rec=has?`<section class="sec">${secH('Transaksi terbaru',more('nav','Lihat semua','data-t="tx"'))}<div class="grp">${[...D.tx].sort((a,b)=>b.date.localeCompare(a.date)||b.ts-a.ts).slice(0,5).map(t=>txRow(t,true)).join('')}</div></section>`:'';
  const act=D.debts.filter(d=>d.total>d.paid),dt=D.debts.reduce((a,d)=>a+d.total,0),dp=D.debts.reduce((a,d)=>a+d.paid,0);
  const debt=`<section class="sec">${secH('Utang',more('nav','Kelola','data-t="debts"'))}${D.debts.length?`<div class="grp"><div class="li" role="button" tabindex="0" data-a="nav" data-t="debts">${iconTile('card','#f2955b')}<div class="mid"><div class="tt">Sisa ${rp(S.debt)}</div><div class="sb">${act.length} aktif · cicilan ${rp(S.debtMonthly)}/bln</div><div style="margin-top:8px">${pbar(dt?dp/dt*100:0,'warn')}</div></div><div class="rt"><span class="pill ${S.debt?'warn':'pos'}">${dt?Math.round(dp/dt*100):0}%</span></div></div></div>`:`<div class="grp"><div class="li" role="button" tabindex="0" data-a="nav" data-t="debts">${iconTile('card','#8d96a8')}<div class="mid"><div class="tt">Tidak ada utang tercatat</div><div class="sb">Ketuk untuk menambah atau mengelola utang</div></div>${I('chev-r','sm')}</div></div>`}</section>`;
  const gl=D.goals.slice().sort((a,b)=>(a.saved>=a.target)-(b.saved>=b.target)||(b.saved/b.target)-(a.saved/a.target)).slice(0,2);
  const goals=`<section class="sec">${secH('Target tabungan',more('nav','Kelola','data-t="goals"'))}${gl.length?`<div class="grp">${gl.map(x=>{const p=Math.min(100,x.saved/x.target*100);return`<div class="li" role="button" tabindex="0" data-a="nav" data-t="goals">${iconTile('target','#34d3a0')}<div class="mid"><div class="tt ell">${esc(x.name)}</div><div class="sb ell">${rp(x.saved)} dari ${rp(x.target)}</div><div style="margin-top:8px">${pbar(p)}</div></div><div class="rt">${x.saved>=x.target?`<span class="pill pos">Tercapai</span>`:`<span class="amtc">${Math.round(p)}%</span>`}</div></div>`}).join('')}</div>`:`<div class="grp"><div class="li" role="button" tabindex="0" data-a="nav" data-t="goals">${iconTile('target','#8d96a8')}<div class="mid"><div class="tt">Belum ada target</div><div class="sb">Buat target tabungan pertamamu</div></div>${I('chev-r','sm')}</div></div>`}</section>`;
  const ins=homeInsights(S),insight=`<section class="sec">${secH('Insight RENZZ AI')}<div class="grp">${ins.map(x=>`<div class="ins ${x[0]}">${I(INS_IC[x[1]])}<div>${x[2]}</div></div>`).join('')}<div class="li" role="button" tabindex="0" data-a="nav" data-t="ai" style="min-height:52px">${iconTile('ai','#34d3a0')}<div class="mid"><div class="tt">Tanya RENZZ AI</div><div class="sb">Jawaban dihitung dari datamu</div></div>${I('chev-r','sm')}</div></div></section>`;
  return`<header class="page-h"><div class="ttl"><div class="t-cap ell">${g}${P.name?', '+esc(P.name):''}</div><h1>RENZZ AI</h1></div><div style="display:flex;gap:8px;align-items:center"><span class="pill warn offline-pill">${I('wifi-off','sm')}Offline</span><button class="ib" data-a="nav" data-t="set" aria-label="Pengaturan dan profil">${I('user')}</button></div></header><div class="stag">${hero}${status}</div>${flow}${cats}${rec}${debt}${goals}${insight}`};
inits.home=()=>{const days=flow14();$$('.fg').forEach(g=>g.onclick=()=>{const i=+g.dataset.i,was=g.classList.contains('sel');$$('.fg').forEach(x=>x.classList.remove('sel'));if(!was)g.classList.add('sel');$('#fi').innerHTML=flowInfo(days,was?null:i)})};

/* ===================== TRANSAKSI ===================== */
const TFD={q:'',type:'all',period:'all',from:'',to:'',cat:'',sort:'new',n:80};
let TF={...TFD};
const PER={all:'Semua waktu',today:'Hari ini','7':'7 hari','30':'30 hari',month:'Bulan ini',last:'Bulan lalu',custom:'Kustom'};
const SRT={new:'Terbaru',old:'Terlama',big:'Nominal terbesar',small:'Nominal terkecil'};
const TTY={all:'Semua',expense:'Keluar',income:'Masuk',saving:'Tabungan'};
function tfRange(){const n=today();switch(TF.period){case'today':return[n,n];case'7':return[$d(6),n];case'30':return[$d(29),n];case'month':return[n.slice(0,7)+'-01',n];case'last':{const x=new Date(),a=new Date(x.getFullYear(),x.getMonth()-1,1),b=new Date(x.getFullYear(),x.getMonth(),0);return[fmtD(a),fmtD(b)]}case'custom':return[TF.from,TF.to];default:return['','']}}
const tfCount=()=>(TF.type!=='all')+(TF.period!=='all')+!!TF.cat+(TF.sort!=='new');
function txFiltered(){const[from,to]=tfRange(),q=TF.q.trim().toLowerCase();let a=D.tx.filter(t=>(TF.type==='all'||t.type===TF.type)&&(!TF.cat||t.cat===TF.cat)&&(!from||t.date>=from)&&(!to||t.date<=to)&&(!q||(t.note+' '+t.cat).toLowerCase().includes(q)));
  const s=TF.sort;a.sort(s==='old'?(x,y)=>x.date.localeCompare(y.date)||x.ts-y.ts:s==='big'?(x,y)=>y.amount-x.amount:s==='small'?(x,y)=>x.amount-y.amount:(x,y)=>y.date.localeCompare(x.date)||y.ts-x.ts);return a}
function txListHtml(){
  if(!D.tx.length)return empty('tx','Belum ada transaksi','Catat pemasukan, pengeluaran, atau tabungan pertamamu. Semua tersimpan aman di perangkat ini.',`<button class="btn" data-a="addTx">${I('plus','sm')}Tambah transaksi</button>`);
  const a=txFiltered(),chips=[];
  if(TF.type!=='all')chips.push(['type',TTY[TF.type]]);if(TF.period!=='all')chips.push(['period',TF.period==='custom'?(TF.from?fds(TF.from):'…')+' – '+(TF.to?fds(TF.to):'…'):PER[TF.period]]);if(TF.cat)chips.push(['cat',TF.cat]);if(TF.sort!=='new')chips.push(['sort',SRT[TF.sort]]);
  const ch=chips.length?`<div class="chips" style="margin-top:12px">${chips.map(c=>`<button class="chip on" data-a="rmf" data-k="${c[0]}">${esc(c[1])}${I('x','x')}</button>`).join('')}</div>`:'';
  if(!a.length)return ch+`<div style="margin-top:16px">${empty('search','Tidak ada hasil','Coba ubah kata kunci atau filter.',`<button class="btn sec" data-a="resetTf">Reset filter</button>`)}</div>`;
  const inc=a.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0),exp=a.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0),sav=a.filter(t=>t.type==='saving').reduce((s,t)=>s+t.amount,0);
  const sum=`<div class="sumbar"><span>${a.length} transaksi</span><span>Masuk<b class="pos">${rp(inc)}</b></span><span>Keluar<b class="neg">${rp(exp)}</b></span>${sav?`<span>Tabungan<b>${rp(sav)}</b></span>`:''}</div>`;
  const vis=a.slice(0,TF.n);let body='';
  if(TF.sort==='new'||TF.sort==='old'){const g=[];vis.forEach(t=>{const l=g[g.length-1];if(l&&l.d===t.date)l.l.push(t);else g.push({d:t.date,l:[t]})});
    body=g.map(x=>{const n=x.l.reduce((s,t)=>s+(t.type==='income'?t.amount:t.type==='expense'?-t.amount:0),0);return`<div class="dh"><span>${fd(x.d)}</span><span class="num">${n>0?'+':''}${n?rp(n):''}</span></div><div class="grp">${x.l.map(t=>txRow(t,false)).join('')}</div>`}).join('')}
  else body=`<div class="grp" style="margin-top:16px">${vis.map(t=>txRow(t,true)).join('')}</div>`;
  return ch+sum+body+(a.length>vis.length?`<div style="text-align:center;margin-top:16px"><button class="btn sec sm" data-a="moreTx">Tampilkan lebih banyak (${a.length-vis.length})</button></div>`:'')}
views.tx=()=>`<header class="page-h"><div class="ttl"><div class="t-cap">Riwayat</div><h1>Transaksi</h1></div></header><div class="search"><div class="sf">${I('search')}<input class="in" id="tq" type="search" placeholder="Cari catatan atau kategori" value="${esc(TF.q)}" autocomplete="off" aria-label="Cari transaksi"></div><button class="ib fbtn" id="fbtn" data-a="filter" aria-label="Filter dan urutkan">${I('sliders')}${tfCount()?'<i class="dot"></i>':''}</button></div><div id="txl">${txListHtml()}</div>`;
function updateTx(){const l=$('#txl');if(l)l.innerHTML=txListHtml();const b=$('#fbtn');if(b){const d=b.querySelector('.dot');if(tfCount()&&!d)b.insertAdjacentHTML('beforeend','<i class="dot"></i>');if(!tfCount()&&d)d.remove()}}
inits.tx=()=>{const q=$('#tq');if(!q)return;let t;q.oninput=()=>{clearTimeout(t);t=setTimeout(()=>{TF.q=q.value;TF.n=TFD.n;updateTx()},120)}};
ACT.moreTx=()=>{TF.n+=80;updateTx()};
ACT.resetTf=()=>{TF={...TFD};const q=$('#tq');if(q)q.value='';updateTx()};
ACT.rmf=d=>{const k=d.k;if(k==='type')TF.type='all';if(k==='period'){TF.period='all';TF.from=TF.to=''}if(k==='cat')TF.cat='';if(k==='sort')TF.sort='new';TF.n=TFD.n;updateTx()};
ACT.filter=()=>{
  const h=openSheet({title:'Filter & urutkan',body:''});
  const cats=[...new Set(D.tx.map(t=>t.cat))].sort();
  const paint=()=>{const n=txFiltered().length;h.body.innerHTML=`<div class="fld" style="margin-top:4px"><label>Jenis</label><div class="seg full">${Object.entries(TTY).map(([k,v])=>`<button class="${TF.type===k?'on':''}" data-f="type" data-v="${k}">${v}</button>`).join('')}</div></div>
<div class="fld"><label>Periode</label><div style="display:flex;flex-wrap:wrap;gap:8px">${Object.entries(PER).map(([k,v])=>`<button class="chip ${TF.period===k?'on':''}" data-f="period" data-v="${k}">${v}</button>`).join('')}</div></div>
${TF.period==='custom'?`<div class="two c2" style="margin-top:12px"><div class="fld" style="margin:0"><label for="fdf">Dari</label><input type="date" class="in" id="fdf" value="${TF.from}"></div><div class="fld" style="margin:0"><label for="fdt">Sampai</label><input type="date" class="in" id="fdt" value="${TF.to}"></div></div>`:''}
<div class="fld"><label for="fcat">Kategori</label><select class="in" id="fcat"><option value="">Semua kategori</option>${cats.map(c=>`<option ${TF.cat===c?'selected':''}>${esc(c)}</option>`).join('')}</select></div>
<div class="fld"><label for="fsrt">Urutkan</label><select class="in" id="fsrt">${Object.entries(SRT).map(([k,v])=>`<option value="${k}" ${TF.sort===k?'selected':''}>${v}</option>`).join('')}</select></div>
<div class="row-btn"><button class="btn sec" data-r>Reset</button><button class="btn" data-ok>Lihat ${n} transaksi</button></div>`;
    h.body.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{TF[b.dataset.f]=b.dataset.v;TF.n=TFD.n;updateTx();paint()});
    const ff=h.body.querySelector('#fdf'),ft=h.body.querySelector('#fdt');if(ff)ff.onchange=()=>{TF.from=ff.value;updateTx();paint()};if(ft)ft.onchange=()=>{TF.to=ft.value;updateTx();paint()};
    h.body.querySelector('#fcat').onchange=e=>{TF.cat=e.target.value;updateTx();paint()};h.body.querySelector('#fsrt').onchange=e=>{TF.sort=e.target.value;updateTx();paint()};
    h.body.querySelector('[data-r]').onclick=()=>{TF={...TFD,q:TF.q};updateTx();paint()};h.body.querySelector('[data-ok]').onclick=()=>h.close()};
  paint()};

/* --- Form tambah / ubah transaksi --- */
ACT.addTx=()=>txSheet();ACT.editTx=d=>txSheet(d.id);
const CATS_BY={expense:['Makanan','Rokok','Transportasi','Hiburan','Belanja','Tagihan','Cicilan','Lainnya'],income:['Pendapatan','Lainnya'],saving:['Tabungan']};
function txSheet(id){
  const ed=id?D.tx.find(x=>x.id===id):null;if(id&&!ed)return;
  const st={type:ed?ed.type:'expense',cat:ed?ed.cat:''};
  const list=()=>{const l=[...CATS_BY[st.type]];if(ed&&ed.type===st.type&&!l.includes(ed.cat))l.push(ed.cat);return l};
  const defCat=()=>st.type==='income'?'Pendapatan':st.type==='saving'?'Tabungan':'';
  if(!st.cat)st.cat=defCat();
  const linked=ed&&((ed.cat==='Cicilan'&&ed.note.startsWith('Bayar utang '))||(ed.type==='saving'&&ed.note.startsWith('Target: ')));
  const h=openSheet({title:ed?'Ubah transaksi':'Tambah transaksi',body:`<form novalidate>
<div class="seg full tone" id="tty" style="margin-top:4px">${[['expense','Pengeluaran','neg'],['income','Pemasukan','pos'],['saving','Tabungan','info']].map(([k,l,t])=>`<button type="button" data-v="${k}" data-tone="${t}" class="${st.type===k?'on':''}">${l}</button>`).join('')}</div>
<div class="fld"><label for="tam">Nominal</label><div class="amt-w"><span>Rp</span><input class="in amt-in" id="tam" inputmode="numeric" autocomplete="off" placeholder="0" value="${ed?ed.amount.toLocaleString('id-ID'):''}"></div><div class="errm"></div></div>
${ed?'':`<div class="fld"><label for="tqt">Isi otomatis dari teks (opsional)</label><div style="display:flex;gap:8px"><input class="in" id="tqt" placeholder="mis. beli kopi 15 ribu" autocomplete="off"><button type="button" class="btn sec" id="tqb" style="min-height:50px">Isi</button></div></div>`}
<div class="fld"><label>Kategori</label><div class="cats" id="tcs"></div><div class="errm"></div></div>
<div class="fld"><label for="tdt">Tanggal</label><input type="date" class="in" id="tdt" value="${ed?ed.date:today()}"><div class="errm"></div></div>
<div class="fld"><label for="tnt">Catatan</label><input class="in" id="tnt" maxlength="120" placeholder="mis. makan siang" autocomplete="off" value="${ed?esc(ed.note):''}"></div>
${linked?`<div class="note-box">${I('info')}<div>Transaksi ini terhubung dengan ${ed.type==='saving'?'target tabungan':'utang'}. Mengubah nominal di sini <b>tidak</b> mengubah ${ed.type==='saving'?'dana terkumpul':'sisa utang'}.</div></div>`:''}
<div class="row-btn">${ed?`<button type="button" class="btn dng" data-del style="flex:0 0 auto">${I('trash','sm')}Hapus</button>`:''}<button type="submit" class="btn">Simpan</button></div></form>`});
  const B=h.box,am=B.querySelector('#tam'),cs=B.querySelector('#tcs');bindMoney(am);
  const paintCats=()=>{cs.innerHTML=list().map(c=>`<button type="button" class="cat ${st.cat===c?'on':''}" data-c="${esc(c)}">${tile(c)}<span>${esc(c)}</span></button>`).join('');cs.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{st.cat=b.dataset.c;clearErr(B);paintCats()})};paintCats();
  B.querySelectorAll('#tty button').forEach(b=>b.onclick=()=>{st.type=b.dataset.v;B.querySelectorAll('#tty button').forEach(x=>x.classList.toggle('on',x===b));if(!list().includes(st.cat))st.cat=defCat();paintCats()});
  const qb=B.querySelector('#tqb');if(qb)qb.onclick=()=>{const t=B.querySelector('#tqt').value,p=parseTx(t);if(!p)return toast('Nominal tidak terdeteksi. Contoh: beli rokok 25 ribu');if(p.unsupported)return toast(p.unsupported);
    st.type=p.type;B.querySelectorAll('#tty button').forEach(x=>x.classList.toggle('on',x.dataset.v===p.type));am.value=p.amount.toLocaleString('id-ID');st.cat=p.cat==='Lainnya'&&p.type==='expense'?'':p.cat;B.querySelector('#tdt').value=p.date;B.querySelector('#tnt').value=t.trim();paintCats()};
  const del=B.querySelector('[data-del]');if(del)del.onclick=()=>{h.close();delTx(ed.id)};
  B.querySelector('form').onsubmit=async e=>{e.preventDefault();clearErr(B);const amount=moneyVal(am),date=B.querySelector('#tdt').value;
    if(!(amount>0))return fieldErr(am,'Isi nominal lebih dari 0');if(!st.cat){const c=cs.closest('.fld');c.querySelector('.errm').textContent='Pilih kategori';c.classList.remove('shake');void c.offsetWidth;c.classList.add('shake');return}
    if(!isD(date))return fieldErr(B.querySelector('#tdt'),'Tanggal tidak valid');
    const btn=B.querySelector('[type=submit]');btn.disabled=true;
    try{const l=D.tx[0],note=B.querySelector('#tnt').value;if(!ed&&l&&l.note===(note.trim()||st.cat)&&l.amount===amount&&l.type===st.type&&Date.now()-l.ts<3000){h.close();return}
      await saveTx({id:ed&&ed.id,ts:ed&&ed.ts,amount,type:st.type,cat:st.cat,date,note});h.close();toast(ed?'Perubahan disimpan':'Tersimpan: '+st.cat+' '+rp(amount))}catch(x){console.error(x);toast('Gagal menyimpan. Coba lagi.');btn.disabled=false}};
  setTimeout(()=>{if(!ed)am.focus()},300)}

/* ===================== LAINNYA ===================== */
views.more=()=>{const S=stats(D),act=D.debts.filter(d=>d.total>d.paid).length,done=D.goals.filter(g=>g.saved>=g.target).length;
  const item=(t,ic,col,ti,sb)=>`<div class="li" role="button" tabindex="0" data-a="nav" data-t="${t}">${iconTile(ic,col,'lg')}<div class="mid"><div class="tt">${ti}</div><div class="sb">${sb}</div></div>${I('chev-r','sm')}</div>`;
  return`<header class="page-h"><div class="ttl"><div class="t-cap">Menu</div><h1>Lainnya</h1></div><span class="pill warn offline-pill">${I('wifi-off','sm')}Offline</span></header><div class="grp stag">${item('debts','card','#f2955b','Utang',D.debts.length?`Sisa ${rp(S.debt)} · ${act} aktif`:'Catat dan lunasi utang')}${item('goals','target','#34d3a0','Target tabungan',D.goals.length?`${D.goals.length} target · ${done} tercapai`:'Rencanakan tujuan keuanganmu')}${item('set','sliders','#8da2ff','Pengaturan','Profil, backup, ekspor, dan info aplikasi')}</div>
<div class="note-box" style="margin-top:20px">${I('shield')}<div>Data tersimpan hanya di perangkat ini dan tidak dikirim ke server. Aplikasi tetap berfungsi tanpa internet.</div></div>`};

/* ===================== UTANG ===================== */
let DF='active';
ACT.addDebt=addDebt;ACT.payDebt=d=>payDebt(d.id);ACT.editDebt=d=>editDebt(d.id);ACT.dflt=d=>{DF=d.f;render()};
ACT.debt=d=>debtSheet(d.id);
const dStat=d=>d.paid>=d.total?['Lunas','pos']:d.paid>0?['Berjalan','info']:['Belum dibayar','warn'];
views.debts=()=>{const rem=D.debts.reduce((a,d)=>a+Math.max(0,d.total-d.paid),0),tot=D.debts.reduce((a,d)=>a+d.total,0),paid=D.debts.reduce((a,d)=>a+d.paid,0),act=D.debts.filter(d=>d.total>d.paid),mo=act.filter(d=>d.monthly>0).reduce((a,d)=>a+d.monthly,0),ms=Math.max(0,...act.filter(d=>d.monthly>0).map(d=>Math.ceil((d.total-d.paid)/d.monthly))),pc=tot?Math.round(paid/tot*100):0;
  const list=D.debts.filter(d=>DF==='all'||(DF==='active'?d.total>d.paid:d.total<=d.paid)).sort((a,b)=>(a.total-a.paid)-(b.total-b.paid));
  const ds=[...act].sort((a,b)=>(a.total-a.paid)-(b.total-b.paid));
  return`<header class="page-h"><div class="ttl">${back('more','Lainnya')}<h1>Utang</h1></div><button class="btn sm" data-a="addDebt">${I('plus','sm')}Tambah</button></header>
${D.debts.length?`<section class="hero"><div class="t-cap">Sisa utang</div><div class="big num">${cuS(rem)}</div><div class="t-mut">${ms?`Estimasi lunas ±${ms} bulan jika cicilan lancar`:'Semua utang sudah lunas'}</div><div style="margin-top:16px">${pbar(pc,'warn lg')}</div><div class="kv t-xs" style="margin-top:8px"><span class="t-mut">${pc}% terbayar</span><span class="t-mut">${rp(paid)} dari ${rp(tot)}</span></div>
<div class="stats"><div class="stat"><div class="t-cap">Total</div><b class="num">${rpc(tot)}</b></div><div class="stat"><div class="t-cap">Dibayar</div><b class="pos num">${rpc(paid)}</b></div><div class="stat"><div class="t-cap">Cicilan/bln</div><b class="num">${rpc(mo)}</b></div></div></section>
<div class="seg full" style="margin-top:20px" role="group" aria-label="Filter status">${[['active','Aktif',act.length],['done','Lunas',D.debts.length-act.length],['all','Semua',D.debts.length]].map(([k,l,n])=>`<button class="${DF===k?'on':''}" data-a="dflt" data-f="${k}">${l} · ${n}</button>`).join('')}</div>
${list.length?`<div class="grp" style="margin-top:12px">${list.map(d=>{const s=dStat(d),p=d.total?d.paid/d.total*100:0;return`<div class="li" role="button" tabindex="0" data-a="debt" data-id="${esc(d.id)}">${iconTile('card',s[1]==='pos'?'#34d3a0':'#f2955b')}<div class="mid"><div class="tt ell">${esc(d.name)}</div><div class="sb ell">Cicilan ${rp(d.monthly)}/bln</div><div style="margin-top:8px">${pbar(p,s[1]==='pos'?'':'warn')}</div></div><div class="rt"><div class="amtc">${rp(Math.max(0,d.total-d.paid))}</div><span class="pill ${s[1]}" style="margin-top:4px">${s[0]}</span></div></div>`}).join('')}</div>`:`<div style="margin-top:12px">${empty('check-c',DF==='done'?'Belum ada yang lunas':'Tidak ada utang aktif','Daftar ini kosong untuk filter yang dipilih.')}</div>`}
${ds.length>1?`<section class="sec">${secH('Strategi pelunasan')}<div class="surf"><div class="t-mut" style="margin-bottom:10px">Urutan dari sisa terkecil, supaya satu per satu cepat lunas:</div>${ds.map((d,i)=>`<div class="kv" style="padding:6px 0"><span class="ell"><b>${i+1}.</b> ${esc(d.name)}</span><span class="t-mut">${d.monthly>0?'±'+Math.ceil((d.total-d.paid)/d.monthly)+' bln':'-'}</span></div>`).join('')}</div></section>`:''}`
  :empty('card','Belum ada utang','Catat utangmu untuk memantau sisa, cicilan, dan progres pelunasan. Pembayaran otomatis masuk ke transaksi.',`<button class="btn" data-a="addDebt">${I('plus','sm')}Tambah utang</button>`)}`};
function debtSheet(id){const d=D.debts.find(x=>x.id===id);if(!d)return;const s=dStat(d),left=Math.max(0,d.total-d.paid),p=d.total?d.paid/d.total*100:0,hist=debtHist(d);
  const h=openSheet({title:d.name,body:`<div style="display:flex;align-items:center;gap:16px;margin-top:4px">${ring(p,84,s[1]==='pos'?'':'warn')}<div style="min-width:0"><span class="pill ${s[1]}">${s[0]}</span><div class="big num" style="font-size:26px;margin:6px 0 2px">${rp(left)}</div><div class="t-mut">sisa dari ${rp(d.total)}</div></div></div>
<div class="grp" style="margin-top:16px"><div class="li static kv"><span class="t-mut">Sudah dibayar</span><b class="pos">${rp(d.paid)}</b></div><div class="li static kv"><span class="t-mut">Cicilan per bulan</span><b>${rp(d.monthly)}</b></div><div class="li static kv"><span class="t-mut">Estimasi lunas</span><b>${left&&d.monthly?'±'+Math.ceil(left/d.monthly)+' bulan':'-'}</b></div></div>
<div class="sec" style="margin-top:20px"><div class="sec-h"><h2>Riwayat pembayaran</h2></div>${hist.length?`<div class="grp">${hist.slice(0,30).map(t=>`<div class="li static" style="min-height:52px"><div class="mid"><div class="tt">${fds(t.date)}</div></div><b>${rp(t.amount)}</b></div>`).join('')}</div>`:'<p class="t-mut">Belum ada pembayaran tercatat.</p>'}</div>
<div class="row-btn"><button class="btn dng" data-d style="flex:0 0 auto">${I('trash','sm')}</button><button class="btn sec" data-e>${I('edit','sm')}Ubah</button>${left?`<button class="btn" data-p>Bayar</button>`:''}</div>`});
  const q=(sel,fn)=>{const b=h.box.querySelector(sel);if(b)b.onclick=fn};q('[data-p]',()=>{h.close();setTimeout(()=>payDebt(id),260)});q('[data-e]',()=>{h.close();setTimeout(()=>editDebt(id),260)});q('[data-d]',async()=>{if(await delItem('debts',id))h.close()})}

/* ===================== TARGET ===================== */
ACT.addGoal=addGoal;ACT.fundGoal=d=>fundGoal(d.id);ACT.goal=d=>goalSheet(d.id);
views.goals=()=>{const T=D.goals.reduce((a,g)=>a+g.target,0),Sv=D.goals.reduce((a,g)=>a+Math.min(g.saved,g.target),0),pc=T?Sv/T*100:0,done=D.goals.filter(g=>g.saved>=g.target).length;
  const gs=[...D.goals].sort((a,b)=>(a.saved>=a.target)-(b.saved>=b.target)||(b.saved/b.target)-(a.saved/a.target));
  return`<header class="page-h"><div class="ttl">${back('more','Lainnya')}<h1>Target</h1></div><button class="btn sm" data-a="addGoal">${I('plus','sm')}Tambah</button></header>
${D.goals.length?`<section class="hero" style="display:flex;gap:18px;align-items:center">${ring(pc,92,'',Math.round(pc)+'%')}<div style="min-width:0;flex:1"><div class="t-cap">Terkumpul</div><div class="big num" style="font-size:clamp(24px,7.4vw,32px);margin:6px 0 2px">${cuS(Sv)}</div><div class="t-mut">dari ${rp(T)} · ${done}/${D.goals.length} tercapai</div></div></section>
<div class="grp" style="margin-top:20px">${gs.map(g=>{const p=Math.min(100,g.saved/g.target*100),ok=g.saved>=g.target,pm=Math.max(0,g.target-g.saved)/g.months;return`<div class="li" role="button" tabindex="0" data-a="goal" data-id="${esc(g.id)}" style="padding:14px 16px">${ring(p,56,ok?'':'info')}<div class="mid"><div class="tt ell">${esc(g.name)}</div><div class="sb ell">${rp(g.saved)} / ${rp(g.target)}</div></div><div class="rt">${ok?`<span class="pill pos">${I('check','sm')}Tercapai</span>`:`<div class="amtc">${rpc(pm)}</div><div class="sb">per bulan</div>`}</div></div>`}).join('')}</div>`
  :empty('target','Belum ada target','Buat target tabungan seperti dana darurat atau liburan, lalu pantau progresnya.',`<button class="btn" data-a="addGoal">${I('plus','sm')}Buat target</button>`)}`};
function goalSheet(id){const g=D.goals.find(x=>x.id===id);if(!g)return;const p=Math.min(100,g.saved/g.target*100),ok=g.saved>=g.target,r=Math.max(0,g.target-g.saved),pm=r/g.months,hist=goalHist(g);
  const h=openSheet({title:g.name,body:`<div style="display:flex;align-items:center;gap:18px;margin-top:4px">${ring(p,104,ok?'':'info')}<div style="min-width:0">${ok?`<span class="pill pos">${I('check','sm')}Tercapai</span>`:`<span class="pill info">Berjalan</span>`}<div class="big num" style="font-size:26px;margin:8px 0 2px">${rp(g.saved)}</div><div class="t-mut">dari ${rp(g.target)}</div></div></div>
<div class="grp" style="margin-top:16px"><div class="li static kv"><span class="t-mut">Sisa dana</span><b>${rp(r)}</b></div><div class="li static kv"><span class="t-mut">Butuh per bulan</span><b>${ok?'-':rp(pm)}</b></div><div class="li static kv"><span class="t-mut">Butuh per minggu</span><b>${ok?'-':rp(pm/4.345)}</b></div><div class="li static kv"><span class="t-mut">Jangka waktu</span><b>${g.months} bulan</b></div></div>
<div class="sec" style="margin-top:20px"><div class="sec-h"><h2>Riwayat penambahan dana</h2></div>${hist.length?`<div class="grp">${hist.slice(0,30).map(t=>`<div class="li static" style="min-height:52px"><div class="mid"><div class="tt">${fds(t.date)}</div></div><b class="pos">+${rp(t.amount)}</b></div>`).join('')}</div>`:'<p class="t-mut">Belum ada dana yang ditambahkan.</p>'}</div>
<div class="row-btn"><button class="btn dng" data-d style="flex:0 0 auto">${I('trash','sm')}</button><button class="btn sec" data-e>${I('edit','sm')}Ubah</button><button class="btn" data-p>Tambah dana</button></div>`});
  const q=(sel,fn)=>{const b=h.box.querySelector(sel);if(b)b.onclick=fn};q('[data-p]',()=>{h.close();setTimeout(()=>fundGoal(id),260)});q('[data-e]',()=>{h.close();setTimeout(()=>editGoal(id),260)});q('[data-d]',async()=>{if(await delItem('goals',id))h.close()})}

/* ===================== PENGATURAN ===================== */
ACT.motion=()=>{P.motion=P.motion==='reduce'?'auto':'reduce';savePrefs();applyMotion();render()};
ACT.saveName=()=>{P.name=($('#pn').value||'').trim().slice(0,30);savePrefs();toast(P.name?'Profil disimpan':'Nama dihapus')};
ACT.bk=()=>{expJSON();toast('Backup diunduh')};ACT.csv=()=>{expCSV();toast('CSV diunduh')};ACT.rs=()=>$('#imp').click();ACT.rst=()=>resetAll();
views.set=()=>{const sw=!!(navigator.serviceWorker&&navigator.serviceWorker.controller),on=navigator.onLine,rmOS=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const row=(ic,col,t,s,a,extra='')=>`<div class="li" role="button" tabindex="0" data-a="${a}" ${extra}>${iconTile(ic,col)}<div class="mid"><div class="tt">${t}</div><div class="sb">${s}</div></div>${I('chev-r','sm')}</div>`;
  const info=(l,v)=>`<div class="li static kv" style="min-height:52px"><span class="t-mut">${l}</span><span class="v">${v}</span></div>`;
  return`<header class="page-h"><div class="ttl">${back('more','Lainnya')}<h1>Pengaturan</h1></div></header><div class="stag">
<section><div class="sec-h"><h2>Profil</h2></div><form class="surf" onsubmit="event.preventDefault();ACT.saveName()"><div class="fld" style="margin-top:0"><label for="pn">Nama panggilan</label><div style="display:flex;gap:8px"><input class="in" id="pn" maxlength="30" placeholder="mis. Renzz" value="${esc(P.name)}" autocomplete="off"><button class="btn sec" type="submit" style="min-height:50px">Simpan</button></div><div class="help">Dipakai untuk sapaan di Home. Tidak dikirim ke mana pun.</div></div></form></section>
<section class="sec"><div class="sec-h"><h2>Tampilan</h2></div><div class="grp"><div class="li" role="button" tabindex="0" data-a="motion">${iconTile('pulse','#8da2ff')}<div class="mid"><div class="tt">Kurangi animasi</div><div class="sb">${rmOS?'Sudah diminta oleh pengaturan sistem':'Matikan transisi dan gerakan grafik'}</div></div><div class="switch ${P.motion==='reduce'||rmOS?'on':''}"></div></div>${info('Mata uang','Rupiah (IDR)')}${info('Tema','Gelap')}</div></section>
<section class="sec"><div class="sec-h"><h2>Data</h2></div><div class="grp">${info('Tersimpan',`${D.tx.length} transaksi · ${D.debts.length} utang · ${D.goals.length} target`)}${row('download','#34d3a0','Backup data (JSON)','Simpan salinan lengkap ke file','bk')}${row('upload','#8da2ff','Restore dari backup','Mengganti data sekarang dengan isi file','rs')}${row('db','#f2b84b','Ekspor transaksi (CSV)','Untuk dibuka di spreadsheet','csv')}${row('trash','#f27474','Hapus semua data','Menghapus seluruh data di perangkat ini','rst')}</div><input type="file" id="imp" accept=".json,application/json" hidden></section>
<section class="sec"><div class="sec-h"><h2>Status</h2></div><div class="grp">${info('Koneksi',`<i class="sdot ${on?'':'off'}"></i>${on?'Online':'Offline'}`)}${info('Mode offline',sw?'<i class="sdot"></i>Siap digunakan':'<i class="sdot off"></i>Belum aktif · muat ulang sekali')}${info('Penyimpanan','<span id="stor">…</span>')}${installEv?row('install','#34d3a0','Pasang aplikasi','Tambahkan ke layar utama','install'):''}</div></section>
<section class="sec"><div class="sec-h"><h2>Tentang</h2></div><div class="grp">${info('Versi aplikasi',APP_VER)}${info('Asisten AI','Mesin aturan lokal (bukan LLM)')}${info('Privasi','Data hanya di perangkat ini')}</div></section></div>`};
inits.set=()=>{const f=$('#imp');if(f)f.onchange=e=>{impJSON(e.target.files[0]);e.target.value=''};const s=$('#stor');if(s){if(navigator.storage&&navigator.storage.estimate)navigator.storage.estimate().then(x=>{const mb=v=>(v/1048576).toFixed(v<1048576*10?2:1).replace('.',',')+' MB';s.textContent=mb(x.usage||0)+(x.quota?' dari '+Math.round(x.quota/1048576)+' MB':'')}).catch(()=>s.textContent='Tidak tersedia');else s.textContent='Tidak tersedia'}};
