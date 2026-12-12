// Tampilan avatar 3D. Tidak membaca data keuangan atau chat.
const Avatar=(()=>{
let el=null,scene=null,loading=false;
const get=()=>{try{return localStorage.getItem('avatar')==='1'}catch(e){return false}};
const set=v=>{try{localStorage.setItem('avatar',v?'1':'0')}catch(e){}};
function build(){el=document.createElement('div');el.className='av3d';
 el.innerHTML='<div class="av3d-view" hidden><canvas aria-label="Avatar RENZZ"></canvas></div><p class="av3d-msg" role="status" hidden></p><button type="button" class="chip av3d-btn"></button>';
 el.querySelector('button').onclick=()=>{set(!get());update()}}
const msg=t=>{const m=el.querySelector('.av3d-msg');m.textContent=t;m.hidden=!t};
async function update(){
 const on=get(),view=el.querySelector('.av3d-view'),btn=el.querySelector('button');
 view.hidden=!on;btn.textContent=on?'Sembunyikan avatar':'Tampilkan avatar (±22 MB sekali unduh)';
 if(!on){msg('');return}
 if(scene){scene.draw();return}
 if(loading)return;loading=true;msg('Memuat avatar…');
 try{const m=await import('./avatar-scene.js');scene=await m.createScene(el.querySelector('canvas'),'renzz.vrm',p=>msg('Memuat avatar… '+p+'%'));msg('');scene.draw()}
 catch(e){console.error(e);view.hidden=true;btn.textContent='Coba muat lagi';set(false);msg('Avatar gagal dimuat: '+(e&&e.message||e)+'. Chat tetap bisa dipakai.')}
 loading=false}
return{mount(slot){if(!slot)return;if(!el)build();slot.appendChild(el);update()}}})();
