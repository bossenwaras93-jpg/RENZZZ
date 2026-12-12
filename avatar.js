// Tampilan avatar 3D. Tidak membaca data keuangan atau chat.
// API publik untuk fitur suara nanti: Avatar.setSpeaking(bool), Avatar.setMouthLevel(0..1|null),
// Avatar.setMood('neutral'|'happy'|'calm',0..1), Avatar.attachUtterance(SpeechSynthesisUtterance)
const Avatar=(()=>{
let el=null,scene=null,loading=false;
const pend={speaking:false,mood:['neutral',1],level:null}; // perintah yang datang sebelum model siap dimuat
const get=()=>{try{return localStorage.getItem('avatar')==='1'}catch(e){return false}};
const set=v=>{try{localStorage.setItem('avatar',v?'1':'0')}catch(e){}};
function build(){el=document.createElement('div');el.className='av3d';
 el.innerHTML='<div class="av3d-view" hidden><canvas aria-label="Avatar RENZZ"></canvas></div><p class="av3d-msg" role="status" hidden></p><button type="button" class="chip av3d-btn"></button>';
 el.querySelector('button').onclick=()=>{set(!get());update()}}
const msg=t=>{const m=el.querySelector('.av3d-msg');m.textContent=t;m.hidden=!t};
async function update(){
 const on=get(),view=el.querySelector('.av3d-view'),btn=el.querySelector('button');
 view.hidden=!on;btn.textContent=on?'Sembunyikan avatar':'Tampilkan avatar (±22 MB sekali unduh)';
 if(!on){if(scene)scene.stop();msg('');return} // dimatikan → render loop berhenti total
 if(scene){scene.start();return}
 if(loading)return;loading=true;msg('Memuat avatar…');
 try{const m=await import('./avatar-scene.js');scene=await m.createScene(el.querySelector('canvas'),'renzz.vrm',p=>msg('Memuat avatar… '+p+'%'));
  scene.setMood(pend.mood[0],pend.mood[1]);scene.setSpeaking(pend.speaking);scene.setMouthLevel(pend.level);
  msg('');if(get())scene.start()}
 catch(e){console.error(e);view.hidden=true;btn.textContent='Coba muat lagi';set(false);msg('Avatar gagal dimuat: '+(e&&e.message||e)+'. Chat tetap bisa dipakai.')}
 loading=false}
const call=(f,...a)=>{if(scene)scene[f](...a)};
const api={mount(slot){if(!slot)return;if(!el)build();slot.appendChild(el);update()},
 setSpeaking(v){pend.speaking=!!v;call('setSpeaking',v)}, // true saat TTS mulai bicara, false saat selesai
 setMouthLevel(v){pend.level=v;call('setMouthLevel',v)}, // opsional: level suara 0..1 dari analyser; null = mulut otomatis
 setMood(n,k=1){pend.mood=[n,k];call('setMood',n,k)},
 attachUtterance(u){ // sambungkan ke SpeechSynthesisUtterance: mulut bergerak selama TTS berbicara
  u.addEventListener('start',()=>api.setSpeaking(true));u.addEventListener('resume',()=>api.setSpeaking(true));
  for(const ev of ['end','error','pause'])u.addEventListener(ev,()=>api.setSpeaking(false));return u}};
return api})();
