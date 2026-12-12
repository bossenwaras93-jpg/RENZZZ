// RENZZ NLU: normalisasi, parser uang/tanggal/multi-transaksi. Berbasis aturan, 100% offline.
const NLU=(()=>{
const MAP={ane:'saya',guweh:'saya',ente:'kamu',belom:'belum',nyimpen:'nabung',sisihin:'nabung',simpen:'simpan',dapet:'dapat',boncos:'boros',tekor:'boros',gua:'saya',gue:'saya',gw:'saya',aku:'saya',lu:'kamu',lo:'kamu',elu:'kamu',duit:'uang',doit:'uang',fulus:'uang',gak:'tidak',nggak:'tidak',ngga:'tidak',enggak:'tidak',ga:'tidak',kagak:'tidak',gk:'tidak',udah:'sudah',udh:'sudah',dah:'sudah',blom:'belum',blm:'belum',ajah:'aja',bgt:'banget',gmn:'gimana',knp:'kenapa',brp:'berapa',brapa:'berapa',krn:'karena',dgn:'dengan',utk:'untuk',rebu:'ribu',rebuu:'ribu',jeti:'juta',kmrn:'kemarin',kemaren:'kemarin',trs:'terus',trus:'terus',byr:'bayar',beliin:'beli',bli:'beli',mkn:'makan',bnsin:'bensin',rkk:'rokok',gajian:'gajian',tf:'transfer',ilangin:'hapus'};
const SLANG={ceban:'10000',goceng:'5000',gocap:'50000',cepek:'100000',sejuta:'1 juta',seribu:'1000','setengah juta':'500000'};
const VOCAB='pengeluaran pemasukan transaksi tabungan bensin rokok makan minum belanja saldo utang cicilan bayar gajian kategori kemarin listrik pulsa parkir sarapan pertalite pertamax nabung'.split(' ');
const SAFE=new Set('pertama belanda minuman makanan hutang tabung bayaran transaki'.split(' '));
function near(a,b){if(Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;const x=a.slice(i),y=b.slice(i);return x.slice(1)===y.slice(1)||x.slice(1)===y||x===y.slice(1)||(x[0]===y[1]&&x[1]===y[0]&&x.slice(2)===y.slice(2))}
const NUM={se:1,satu:1,dua:2,tiga:3,empat:4,lima:5,enam:6,tujuh:7,delapan:8,sembilan:9};
// "dua puluh lima ribu" -> "25000"; hanya jika berakhiran satuan uang
function words(t){return t.replace(/\bse(puluh|belas|ratus|ribu)\b/g,'se $1').replace(/\b(?:(?:se|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|puluh|belas|ratus|ribu|juta)\b ?)+/g,m=>{const w=m.trim().split(' ');if(!/(puluh|belas|ratus|ribu|juta)$/.test(w[w.length-1])||!(w[0]in NUM))return m;let tot=0,g=0,d=0;for(const x of w){if(x in NUM)d=NUM[x];else if(x==='belas'){g+=10+d;d=0}else if(x==='puluh'){g+=d*10;d=0}else if(x==='ratus'){g+=d*100;d=0}else{tot+=((g+d)||1)*(x==='ribu'?1e3:1e6);g=d=0}}return(tot+g+d)+(m.endsWith(' ')?' ':'')})}
function normalize(s){let t=String(s).toLowerCase().replace(/\brp\.?\s*(?=\d)/g,'').replace(/([a-z]{3,})(\d)/g,'$1 $2').replace(/\bsaldoku\b/g,'saldo saya');
for(const k in SLANG)t=t.replace(new RegExp('\\b'+k+'\\b','g'),SLANG[k]);
return words(t).replace(/[a-z]+/g,w=>{if(MAP[w])return MAP[w];if(w.length<6||SAFE.has(w)||VOCAB.includes(w))return w;return VOCAB.find(v=>v.length>=5&&near(w,v))||w})}

const DATE=/\b(?:tanggal|tgl)\s*(\d{1,2})(?:\s+(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember))?\b|\b(\d{1,2})\s+(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)\b|\b(kemarin lusa|minggu (?:kemarin|lalu)|kemarin(?: malam)?|hari ini|tadi(?: pagi| siang| sore| malam)?|barusan)\b/;
const MONTH='januari februari maret april mei juni juli agustus september oktober november desember'.split(' ');
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function dateOf(t){const m=t.match(DATE);if(!m)return null;const n=new Date(),d=new Date(n.getFullYear(),n.getMonth(),n.getDate());
if(m[5]){const w=m[5];d.setDate(d.getDate()-(w==='kemarin lusa'?2:w.startsWith('minggu')?7:w.startsWith('kemarin')?1:0))}
else{const day=+(m[1]||m[3]),mo=m[2]||m[4];if(mo)d.setMonth(MONTH.indexOf(mo),day);else d.setDate(day);
if(d.getDate()!==day)return null;if(d>n){if(mo)d.setFullYear(d.getFullYear()-1);else{d.setMonth(d.getMonth()-1,day);if(d.getDate()!==day)return null}}}
return iso(d)}

const MONEY=/(?:rp\.?\s*)?\b(\d+(?:[.,]\d+)*)\s*(?:(juta|jt)(?:\s*(\d{1,3})(?![\d.,])(?!\s*(?:rb|ribu|k|juta|jt)\b))?|(ribu|rb|k))?(?![a-z\d])/g;
const UNIT=/^\s*(bungkus|bks|buah|porsi|liter|kg|biji|pcs|hari|bulan|tahun|minggu|kali|x\b|orang|gelas|botol|%)/;
function moneys(t){const out=[];for(const m of t.matchAll(MONEY)){let s=m[1],suf=m[2]||m[4],amb=false,n;
if(/^\s*(x\s*\d|%|persen)/.test(t.slice(m.index+m[0].length))){if(!suf)continue;amb=true}
if(!suf&&(UNIT.test(t.slice(m.index+m[0].length))||/(jam|pukul|ke)\s*$/.test(t.slice(0,m.index))))continue;
if(/^\d{1,3}([.,]\d{3})+$/.test(s))n=+s.replace(/[.,]/g,'');else n=parseFloat(s.replace(',','.'));
if(m[2]){n*=1e6;const x=m[3];if(x){if(x.length===3)n+=x*1e3;else if(x.length===1)n+=x*1e5;else amb=true}}else if(suf)n*=1e3;else if(n<1000)amb=true;
n=Math.round(n);const p=out[out.length-1];
if(p&&p.mil&&m[4]&&n<1e6&&!t.slice(p.end,m.index).trim()){p.n+=n;p.end=m.index+m[0].length;p.mil=false;continue}
if(n>0&&n<=1e12)out.push({n,amb,mil:!!m[2],i:m.index,end:m.index+m[0].length})}return out}

const EXTRA={Transportasi:['pertalite','pertamax','solar'],Rokok:['kretek'],Makanan:['mie ayam'],Tagihan:['token','pln']};
for(const k in EXTRA)CATS[k].push(...EXTRA[k]);
const has=(t,w)=>new RegExp('\\b'+w+'(an|nya)?\\b').test(t);
function catOf(t,learn={}){for(const w in learn)if(has(t,w))return learn[w];for(const k in CATS)if(k!=='Belanja'&&CATS[k].some(w=>has(t,w)))return k;return CATS.Belanja.some(w=>w!=='beli'&&has(t,w))?'Belanja':null}
const FILL=/\b(saya|kamu|tadi|barusan|pagi|siang|sore|malam|kemarin|hari|ini|beli|bayar|buat|untuk|catat|tambah|keluar|abis|habis|sudah|aja|dong|ya|terus|harganya|sebesar|senilai|rp|pengeluaran|pemasukan|nominal|tanggal|tgl)\b/g;
const keyword=t=>t.replace(DATE,' ').replace(/[^a-z\s]/g,' ').replace(FILL,' ').trim().replace(/\s+/g,' ');

function typeOf(t){
if(/\b(bayar|nyicil|lunasin)\b.*\b(utang|hutang|cicilan)\b/.test(t))return'debt';
if(/\b(pinjam|pinjem|minjam|ngutang|utang|hutang|pinjol)\b/.test(t))return'loan';
if(/transfer ke|\bpindah/.test(t))return'transfer';
if(/\b(gaji|gajian|bonus|honor|upah|komisi|pendapatan|pemasukan|untung|cuan|terima|diterima|dibayar|dikasih|cair)\b|uang masuk|dapat uang/.test(t)&&!/\b(beli|belanja|bayar)\b/.test(t))return'income';
if(/\b(nabung|menabung|tabung|tabungan)\b|^simpan \d/.test(t))return'saving';
return'expense'}

function split(t){return t.split(/[;+\n]|\.(?!\d)|,(?!\d)|\b(?:terus|(?<!bulan |minggu )lalu|kemudian|sama|dan|plus)\b/).map(s=>s.trim()).filter(Boolean)}

function parse(text,learn){const t=normalize(text),items=[],skipped=[];let carry='',date=null;
for(const seg of split(t)){const s=(carry+' '+seg).trim();
 if(/\b(tidak jadi|batal beli|mau|pengen|rencana|kalau|andai)\b/.test(s)){skipped.push(s);carry='';continue}
 const a=moneys(s.replace(DATE,x=>' '.repeat(x.length)));date=dateOf(s)||date;
 if(!a.length){carry=s;continue}carry='';
 const gaps=a.map((x,i)=>s.slice(i?a[i-1].end:0,x.i)),tail=s.slice(a[a.length-1].end),prefix=!keyword(gaps[0])&&keyword(a.length>1?gaps[1]:tail)!=='';
 a.forEach((x,i)=>{let d=prefix?(i?'':gaps[0]+' ')+(i<a.length-1?gaps[i+1]:tail):gaps[i]+(i===a.length-1?' '+tail:'');
  const type=typeOf(d),c=type==='income'?'Pendapatan':type==='saving'?'Tabungan':type==='debt'?'Cicilan':catOf(d,learn)||'Lainnya';
  const pay=(d.match(/\b(tunai|cash|qris|gopay|ovo|shopeepay|transfer|debit)\b/)||[])[1];
  items.push({needDate:/\b(bulan lalu|awal bulan|akhir bulan)\b/.test(s),type,cat:c,amount:x.amb?null:x.n,raw:x.n,date:date||today(),key:keyword(d),note:(d.replace(DATE,' ').replace(/\s+/g,' ').trim()||c)+' '+rp(x.n),...(pay&&{method:pay})})})}
return{items,skipped}}
return{normalize,moneys,dateOf,catOf,parse,keyword}})();
