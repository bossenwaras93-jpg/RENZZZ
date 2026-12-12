// Scene Three.js + VRM (modul ES, dimuat hanya saat avatar dinyalakan)
// Avatar "hidup": napas, goyang badan, gerak kepala, kedip, tatapan, ekspresi, dan mulut (siap TTS).
// Semua animasi di-update dari satu render loop dengan delta time. Loop dibatasi 30 fps dan
// berhenti sendiri saat tab tersembunyi / avatar di luar layar / dimatikan (hemat CPU & baterai Android).
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {VRMLoaderPlugin,VRMUtils} from '@pixiv/three-vrm';

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const rnd=(a,b)=>a+Math.random()*(b-a);
const ease=t=>t*t*(3-2*t);
const damp=(cur,tgt,k,dt)=>cur+(tgt-cur)*(1-Math.exp(-k*dt)); // smoothing yang konsisten di fps berapa pun

// Preset suasana hati → bobot ekspresi VRM (sengaja kecil agar halus, tidak berlebihan)
const MOODS={neutral:{},happy:{happy:.4,relaxed:.35},calm:{relaxed:.45}};
const VISEMES=['aa','ih','ou','ee','oh'];
const FRAME_MS=1000/30-2;

// ---------- Animasi karakter ----------
function createLife(vrm,camera,scene,base){
 const nb=n=>vrm.humanoid.getNormalizedBoneNode(n);
 const B={};for(const n of ['hips','spine','chest','upperChest','neck','head','leftShoulder','rightShoulder','leftUpperArm','rightUpperArm','leftLowerArm','rightLowerArm','leftHand','rightHand'])B[n]=nb(n);
 const s=base.s; // model VRM 0.x & 1.0 beda arah sumbu
 const hipsPos=B.hips?B.hips.position.clone():new THREE.Vector3();
 const em=vrm.expressionManager;
 const has=n=>!!(em&&em.getExpression(n));
 const set=(n,v)=>{if(em&&has(n))em.setValue(n,v)};
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const amp=reduce?.35:1;

 // Jari sedikit menekuk supaya tangan tidak kaku seperti patung
 const fingers=[];
 for(const side of ['left','right'])for(const f of ['Index','Middle','Ring','Little'])for(const [j,c] of [['Proximal',.22],['Intermediate',.32],['Distal',.18]]){
  const b=nb(side+f+j);if(b)fingers.push([b,(side==='left'?1:-1)*s*c*(f==='Little'?1.25:1)])}

 // Tatapan: bola-mata mengikuti target di dekat kamera (kontak mata) + gerak sakadik kecil
 const gaze=new THREE.Object3D();scene.add(gaze);
 if(vrm.lookAt)vrm.lookAt.target=gaze;
 const G={x:0,y:0,tx:0,ty:0,next:1};

 const look={yaw:0,pitch:0,roll:0,ty:0,tp:0,tr:0,next:1.5};
 const blink={on:false,start:0,dur:.16,next:rnd(1.2,3),again:false};
 const mood={name:'neutral',k:1,w:{happy:0,relaxed:0}};
 const idleSmile={v:0,t:0,next:rnd(6,14),until:0};
 const mouth={speaking:false,ext:null,w:{aa:0,ih:0,ou:0,ee:0,oh:0},vi:0,open:0,left:0,env:0,words:5};
 let t=0,phase=0;

 function update(dt){
  t+=dt;
  // --- napas (siklus ±4 dtk, sedikit tidak beraturan) ---
  phase+=dt*Math.PI*2*(.24+.03*Math.sin(t*.11));
  const br=Math.sin(phase)*.85+Math.sin(phase*2+1)*.15; // -1..1
  const inh=br*.5+.5;
  // --- goyang badan pelan (dua gelombang tak sebanding → tidak monoton) ---
  const sw=(Math.sin(t*.31)*.6+Math.sin(t*.19+1.3)*.4)*amp;
  const sw2=(Math.sin(t*.23+.7)*.6+Math.sin(t*.13)*.4)*amp;
  const speak=mouth.speaking?1:0;

  // --- kepala: pilih arah baru secara acak, bergerak halus, sesekali kembali ke tengah ---
  if(t>=look.next){
   if(Math.random()<.4){look.ty=0;look.tp=0;look.tr=0}
   else{look.ty=(Math.random()<.5?-1:1)*rnd(.06,.2);look.tp=rnd(-.05,.05);look.tr=rnd(-.04,.04)}
   look.next=t+rnd(1.8,5)}
  look.yaw=damp(look.yaw,look.ty,2.2,dt);look.pitch=damp(look.pitch,look.tp,2.2,dt);look.roll=damp(look.roll,look.tr,2.2,dt);
  const nod=speak*Math.sin(t*5.1)*.018*mouth.env; // angguk kecil saat bicara
  const hy=(look.yaw+Math.sin(t*.6)*.012)*amp, hp=(look.pitch+Math.sin(t*.45+2)*.01+nod+br*.004)*amp, hr=(look.roll+Math.sin(t*.37+1)*.01+sw2*.01)*amp;
  const by=base.yaw+Math.sin(t*.23)*.03*amp; // badan agak serong ke kamera, kepala mengimbangi

  if(B.hips){B.hips.position.set(hipsPos.x+sw*.006,hipsPos.y+br*.0016,hipsPos.z);B.hips.rotation.set(0,by,sw2*.014)}
  if(B.spine)B.spine.rotation.set(br*.006*amp,0,-sw2*.01);
  const ch=B.upperChest||B.chest;
  if(B.chest&&B.upperChest)B.chest.rotation.set(br*.008*amp,0,0);
  if(ch)ch.rotation.set(br*.014*amp,0,sw*.006);
  if(B.neck)B.neck.rotation.set(hp*.35,hy*.35-by*.4,hr*.35);
  if(B.head)B.head.rotation.set(hp*.65,hy*.65-by*.6,hr*.65);
  // bahu naik-turun saat bernapas, lengan ikut turun-naik sedikit
  const lift=inh*.022*amp;
  if(B.leftShoulder)B.leftShoulder.rotation.z=-s*lift;
  if(B.rightShoulder)B.rightShoulder.rotation.z=s*lift;
  if(B.leftUpperArm)B.leftUpperArm.rotation.set(0,0,s*(base.arm+sw*.01));
  if(B.rightUpperArm)B.rightUpperArm.rotation.set(0,0,-s*(base.arm-sw*.01));
  if(B.leftLowerArm)B.leftLowerArm.rotation.set(0,-base.elbow,0);
  if(B.rightLowerArm)B.rightLowerArm.rotation.set(0,base.elbow,0);
  for(const [b,a] of fingers)b.rotation.z=a;

  // --- tatapan ---
  if(t>=G.next){
   if(Math.random()<.3){G.tx=rnd(-.4,.4);G.ty=rnd(-.2,.15);G.next=t+rnd(.4,1)} // melirik sebentar
   else{G.tx=rnd(-.04,.04);G.ty=rnd(-.03,.03);G.next=t+rnd(.8,3)}}
  G.x=damp(G.x,G.tx,14,dt);G.y=damp(G.y,G.ty,14,dt);
  gaze.position.set(camera.position.x+G.x,camera.position.y+G.y,camera.position.z);

  // --- kedip otomatis: bentuk dihitung dari waktu, jadi pasti terbuka lagi ---
  let bl=0;
  if(!blink.on&&t>=blink.next){blink.on=true;blink.start=t;blink.dur=rnd(.14,.2)}
  if(blink.on){
   const p=(t-blink.start)/blink.dur;
   if(p>=1){blink.on=false;
    if(!blink.again&&Math.random()<.15){blink.again=true;blink.next=t+.12}
    else{blink.again=false;blink.next=t+rnd(2.2,6)}}
   else bl=p<.4?ease(p/.4):ease((1-p)/.6)}

  // --- ekspresi halus ---
  if(t>=idleSmile.next&&mood.name==='neutral'){idleSmile.until=t+rnd(1.8,3.5);idleSmile.next=idleSmile.until+rnd(8,20)}
  idleSmile.t=t<idleSmile.until?1:0;
  idleSmile.v=damp(idleSmile.v,idleSmile.t*.45,2.5,dt);
  const tgt=MOODS[mood.name]||MOODS.neutral;
  mood.w.happy=damp(mood.w.happy,(tgt.happy||0)*mood.k+(speak?.08:0),5,dt);
  mood.w.relaxed=damp(mood.w.relaxed,(tgt.relaxed||0)*mood.k+idleSmile.v,5,dt);
  set('happy',mood.w.happy);set('relaxed',mood.w.relaxed);
  // kedip dikurangi bila ekspresi sudah menyipitkan mata, agar tidak menumpuk
  set('blink',bl*(1-clamp(mood.w.happy*1.2,0,.7)));

  // --- mulut (TTS): suku kata acak yang dihaluskan; atau level eksternal 0..1 dari audio ---
  if(mouth.speaking){
   mouth.left-=dt;
   if(mouth.left<=0){
    if(--mouth.words<=0||Math.random()<.14){mouth.open=0;mouth.left=rnd(.12,.3);mouth.words=Math.floor(rnd(4,8))} // jeda antar kata
    else{mouth.open=rnd(.25,.65);mouth.vi=Math.floor(Math.random()*VISEMES.length);mouth.left=rnd(.08,.17)}}
  }else mouth.open=0;
  const lvl=mouth.speaking&&mouth.ext!=null?clamp(mouth.ext,0,1)*.65:mouth.open;
  mouth.env=damp(mouth.env,lvl,10,dt);
  for(let i=0;i<5;i++){const n=VISEMES[i];mouth.w[n]=damp(mouth.w[n],i===mouth.vi?lvl:0,mouth.speaking?22:14,dt);set(n,mouth.w[n])}
 }
 return{update,
  setMood(n,k=1){if(MOODS[n]){mood.name=n;mood.k=clamp(k,0,1)}},
  setSpeaking(v){mouth.speaking=!!v;if(!v)mouth.ext=null},
  setMouthLevel(v){mouth.ext=v==null?null:+v}}}

export async function createScene(canvas,url,onProgress){
 const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
 let dpr=Math.min(devicePixelRatio,1.5);renderer.setPixelRatio(dpr);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(28,1,0.1,20);
 const sun=new THREE.DirectionalLight(0xffffff,1.6);sun.position.set(0.5,1,1.5);
 scene.add(sun,new THREE.AmbientLight(0xffffff,1.1));
 const loader=new GLTFLoader();loader.register(p=>new VRMLoaderPlugin(p));
 let gltf;
 try{gltf=await loader.loadAsync(url,e=>{if(e.total)onProgress(Math.round(e.loaded/e.total*100))})}
 catch(e){renderer.dispose();throw e}
 const vrm=gltf.userData.vrm;
 VRMUtils.rotateVRM0(vrm); // model 0.x menghadap belakang
 const s=vrm.meta.metaVersion==='0'?1:-1,bone=n=>vrm.humanoid.getNormalizedBoneNode(n);
 scene.add(vrm.scene);
 const life=createLife(vrm,camera,scene,{s,arm:1.25,elbow:.12,yaw:.1}); // arm 1.25 = tangan turun (nilai asli)
 life.update(0);vrm.update(0);vrm.scene.updateMatrixWorld(true);

 // ---- ukuran badan untuk framing kamera ----
 const box=new THREE.Box3().setFromObject(vrm.scene),H=box.max.y-box.min.y,topY=box.max.y;
 const pos=n=>bone(n).getWorldPosition(new THREE.Vector3());
 const head=pos('head'),shoulderW=Math.abs(pos('leftUpperArm').x-pos('rightUpperArm').x)+.2;

 // Framing bust-up: kepala (dengan ruang di atas) sampai dada. Panel pendek/lebar → lebih rapat ke wajah,
 // panel sempit → melebar agar bahu tidak terpotong.
 function fit(){
  const a=camera.aspect,half=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
  const frac=clamp(.46-(a-1.4)*.12,.27,.46);
  const ext=Math.max(H*frac,shoulderW*1.2/a);
  const top=topY+H*.035,cy=top-ext/2,dist=ext/2/half;
  camera.position.set(head.x,cy+(head.y-cy)*.5,dist); // setinggi mata → sedikit menunduk, lebih natural
  camera.lookAt(head.x,cy,0)}

 // ---- render loop ----
 const MIN=()=>dpr<=1&&slow?1000/24-2:FRAME_MS;
 let want=false,inView=true,raf=0,last=0,slow=false,cost=0,slowN=0;
 const live=()=>want&&inView&&!document.hidden&&canvas.clientWidth>0&&canvas.clientHeight>0;
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return false;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();fit();return true}
 function frame(now){
  raf=requestAnimationFrame(frame);
  if(last&&now-last<MIN())return;
  const dt=last?Math.min((now-last)/1000,.1):1/30;last=now; // delta time (dibatasi agar tidak melompat setelah jeda)
  const c0=performance.now();
  life.update(dt);vrm.update(dt);renderer.render(scene,camera);
  // Perangkat lambat: turunkan resolusi & fps sekali saja
  cost=cost*.9+(performance.now()-c0)*.1;
  if(!slow&&cost>20&&++slowN>90){slow=true;dpr=1;renderer.setPixelRatio(1);resize()}else if(cost<=20)slowN=0}
 function sync(){
  if(live()){if(!raf){last=0;resize();raf=requestAnimationFrame(frame)}}
  else if(raf){cancelAnimationFrame(raf);raf=0;last=0}}
 function draw(){ // gambar satu frame segera (mis. setelah resize)
  if(resize()){life.update(0);vrm.update(0);renderer.render(scene,camera)}sync()}

 new ResizeObserver(()=>{if(resize())renderer.render(scene,camera);sync()}).observe(canvas);
 new IntersectionObserver(e=>{inView=e[e.length-1].isIntersecting;sync()}).observe(canvas);
 document.addEventListener('visibilitychange',sync);
 canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
 canvas.addEventListener('webglcontextrestored',draw);
 return{draw,
  start(){want=true;draw()},
  stop(){want=false;sync()},
  setMood:life.setMood,setSpeaking:life.setSpeaking,setMouthLevel:life.setMouthLevel,
  dispose(){want=false;sync();VRMUtils.deepDispose(vrm.scene);renderer.dispose()}}}
