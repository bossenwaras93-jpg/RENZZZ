// Tampilan avatar 3D. Tidak membaca data keuangan atau chat.
// API publik untuk fitur suara/chat nanti:
//   Avatar.setSpeaking(bool)   Avatar.setMouthLevel(0..1|null)   Avatar.attachUtterance(SpeechSynthesisUtterance)
//   Avatar.setMood('neutral'|'happy'|'calm'|'surprised'|'sad'|'annoyed',0..1)
//   Avatar.play('wave'|'nod'|'shake'|'tilt'|'yawn'|'surprise'|'pat'|'poke'|'annoy')
//   Avatar.enterFull() / Avatar.exitFull()
const Avatar=(()=>{
let el=null,slotEl=null,scene=null,loading=false,full=false,fsReq=false,moodTimer=0;
const pend={speaking:false,mood:['neutral',1],level:null}; // perintah yang datang sebelum model siap dimuat
const get=()=>{try{return localStorage.getItem('avatar')==='1'}catch(e){return false}};
const set=v=>{try{localStorage.setItem('avatar',v?'1':'0')}catch(e){}};
const q=s=>el.querySelector(s);
function build(){el=document.createElement('div');el.className='av3d';
 el.innerHTML='<div class="av3d-view" hidden><div class="av3d-bg" aria-hidden="true"><span class="av3d-halo"></span><span class="av3d-ring"></span><i></i><i></i><i></i><i></i><i></i><span class="av3d-floor"></span></div><canvas aria-label="Avatar RENZZ"></canvas>'
  +'<div class="av3d-tag"><span class="av3d-dot"></span><b>RENZZ</b><small>Online</small></div>'
  +'<button type="button" class="av3d-fs" aria-label="Layar penuh">⤢</button><button type="button" class="av3d-x" aria-label="Sembunyikan avatar">✕</button>'
  +'<p class="av3d-hint">Sentuh &amp; geser layar, aku mengikuti jarimu ✨</p>'
  +'<div class="av3d-bar"><button type="button" data-a="wave">👋 Sapa</button><button type="button" data-a="happy">😊 Senang</button><button type="button" data-a="talk">🎤 Bicara</button></div></div>'
  +'<p class="av3d-msg" role="status" hidden></p><button type="button" class="chip av3d-btn"></button>';
 q('.av3d-btn').onclick=()=>{set(true);update()};
 q('.av3d-x').onclick=()=>{if(full)exitFull();else{set(false);update()}};
 q('.av3d-fs').onclick=()=>enterFull();
 q('.av3d-bar').onclick=e=>{const a=e.target.closest('button');if(!a)return;
  if(a.dataset.a==='wave')api.play('wave');
  else if(a.dataset.a==='happy'){api.setMood('happy',1);api.play('pat');clearTimeout(moodTimer);moodTimer=setTimeout(()=>api.setMood('neutral'),4000)}
  else demoSpeak()}}
const msg=t=>{const m=q('.av3d-msg');m.textContent=t;m.hidden=!t};
async function update(){
 const on=get(),view=q('.av3d-view'),btn=q('.av3d-btn');
 view.hidden=!on;btn.hidden=on; // tombol bawah hanya saat avatar mati; saat nyala pakai ✕ di pojok
 btn.textContent='Tampilkan avatar (±22 MB sekali unduh)';
 if(!on){if(full)exitFull();if(scene)scene.stop();msg('');return} // dimatikan → render loop berhenti total
 if(scene){scene.start();return}
 if(loading)return;loading=true;msg('Memuat avatar…');
 try{const m=await import('./avatar-scene.js');scene=await m.createScene(q('canvas'),'renzz.vrm',p=>msg('Memuat avatar… '+p+'%'));
  scene.setMood(pend.mood[0],pend.mood[1]);scene.setSpeaking(pend.speaking);scene.setMouthLevel(pend.level);
  msg('');if(get())scene.start()}
 catch(e){console.error(e);view.hidden=true;btn.hidden=false;btn.textContent='Coba muat lagi';set(false);msg('Avatar gagal dimuat: '+(e&&e.message||e)+'. Chat tetap bisa dipakai.')}
 loading=false}

/* ---------- Layar penuh ---------- */
function enterFull(){
 if(full||!scene)return;full=true;
 q('.av3d-view').classList.add('is-full');document.body.classList.add('av-full');
 document.body.appendChild(el); // pindah ke <body> agar benar-benar di atas menu navigasi (lepas dari stacking context slot)
 scene.setFull(true);
 try{history.pushState({avfull:1},'')}catch(e){} // tombol Back Android menutup layar penuh, bukan keluar aplikasi
 try{const r=document.documentElement.requestFullscreen;if(r)r.call(document.documentElement,{navigationUI:'hide'}).then(()=>{fsReq=true}).catch(()=>{})}catch(e){}
 setTimeout(()=>{if(full)scene.play('wave')},700)}
function exitFull(fromPop){
 if(!full)return;full=false;
 q('.av3d-view').classList.remove('is-full');document.body.classList.remove('av-full');
 if(slotEl&&slotEl.isConnected)slotEl.appendChild(el);else el.remove();
 if(scene)scene.setFull(false);
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 fsReq=false;
 if(!fromPop&&history.state&&history.state.avfull)history.back()}
addEventListener('popstate',()=>{if(full)exitFull(true)});
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&full&&fsReq)exitFull()});

/* ---------- Demo bicara (TTS bawaan perangkat, gratis). Sistem suara sungguhan menyusul. ---------- */
function demoSpeak(){
 const txt='Halo! Aku RENZZ, asisten keuanganmu. Yuk, atur uangmu bareng-bareng!';
 let started=false;api.setMood('happy',.7);
 const done=()=>{api.setSpeaking(false);api.setMood('neutral')};
 if(!('speechSynthesis' in window)){api.setSpeaking(true);setTimeout(done,3500);return}
 try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(txt);u.lang='id-ID';u.pitch=1.15;
  api.attachUtterance(u);u.addEventListener('start',()=>{started=true});u.addEventListener('end',done);u.addEventListener('error',done);
  speechSynthesis.speak(u);
  setTimeout(()=>{if(!started){api.setSpeaking(true);setTimeout(done,3500)}},1500)} // tanpa suara pun mulut tetap bergerak
 catch(e){api.setSpeaking(true);setTimeout(done,3500)}}

const call=(f,...a)=>{if(scene)scene[f](...a)};
const api={mount(slot){if(!slot)return;slotEl=slot;if(!el)build();if(!full)slot.appendChild(el);update()}, // saat layar penuh, avatar tetap di <body>
 setSpeaking(v){pend.speaking=!!v;call('setSpeaking',v);
  if(el){q('.av3d-view').classList.toggle('is-speaking',!!v);q('.av3d-tag small').textContent=v?'Berbicara…':'Online'}},
 setMouthLevel(v){pend.level=v;call('setMouthLevel',v)}, // opsional: level suara 0..1 dari analyser; null = mulut otomatis
 setMood(n,k=1){pend.mood=[n,k];call('setMood',n,k)},
 play(n){call('play',n)},
 enterFull,exitFull,
 attachUtterance(u){ // sambungkan ke SpeechSynthesisUtterance: mulut bergerak selama TTS berbicara
  u.addEventListener('start',()=>api.setSpeaking(true));u.addEventListener('resume',()=>api.setSpeaking(true));
  for(const ev of ['end','error','pause'])u.addEventListener(ev,()=>api.setSpeaking(false));return u}};
return api})();
