// Scene Three.js + VRM (modul ES, dimuat hanya saat avatar dinyalakan)
// Avatar "hidup": napas, goyang badan, gerak kepala, kedip, tatapan, ekspresi, mulut (siap TTS),
// gestur (lambai, angguk, menguap, dll.) dan reaksi sentuhan. Semua di-update dari satu render loop
// dengan delta time, dibatasi 30 fps, dan berhenti sendiri saat tidak terlihat (hemat CPU & baterai Android).
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {VRMLoaderPlugin,VRMUtils} from '@pixiv/three-vrm';

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const rnd=(a,b)=>a+Math.random()*(b-a);
const ease=t=>t*t*(3-2*t);
const damp=(cur,tgt,k,dt)=>cur+(tgt-cur)*(1-Math.exp(-k*dt)); // smoothing yang konsisten di fps berapa pun

// Preset suasana hati → bobot ekspresi VRM (sengaja kecil agar halus, tidak berlebihan)
const MOODS={neutral:{},happy:{happy:.4,relaxed:.35},calm:{relaxed:.45},surprised:{Surprised:.55},sad:{sad:.45},annoyed:{angry:.3}};
const MKEYS=['happy','relaxed','Surprised','sad','angry'];
const ACT={wave:3.2,nod:1.2,shake:1.2,tilt:2.2,yawn:2.8,surprise:1.1,pat:2,poke:.9,annoy:2}; // aksi singkat → durasi (detik)
const VISEMES=['aa','ih','ou','ee','oh'];
const FRAME_MS=1000/30-2;
const WAVE={up:-.8,fore:2.1,fwd:-1.1}; // pose lambaian (rad)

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
  const b=nb(side+f+j);if(b)fingers.push([b,(side==='left'?1:-1)*s*c*(f==='Little'?1.25:1),side==='right'])}

 // Tatapan: bola-mata mengikuti target di dekat kamera (kontak mata) + gerak sakadik kecil
 const gaze=new THREE.Object3D();scene.add(gaze);
 if(vrm.lookAt)vrm.lookAt.target=gaze;
 const G={x:0,y:0,tx:0,ty:0,next:1};

 const look={yaw:0,pitch:0,roll:0,ty:0,tp:0,tr:0,next:1.5};
 const blink={on:false,start:0,dur:.16,next:rnd(1.2,3),again:false};
 const mood={name:'neutral',k:1,w:{}};for(const k of MKEYS)mood.w[k]=0;
 const idleSmile={v:0,t:0,next:rnd(6,14),until:0};
 const mouth={speaking:false,ext:null,w:{aa:0,ih:0,ou:0,ee:0,oh:0},vi:0,open:0,left:0,env:0,words:5};
 const acts=new Map(),ptr={on:false,x:0,y:0,until:0},fr={halfH:.3,halfW:.3}; // fr: ukuran bidang pandang di kamera (diisi scene)
 let t=0,phase=0,talk=0,lastInter=0,idleAct=rnd(15,30);

 function act(n){if(ACT[n]){acts.set(n,{t0:t,d:ACT[n],dir:Math.random()<.5?-1:1});if(n!=='yawn'&&n!=='tilt')lastInter=t}}
 const prog=n=>{const a=acts.get(n);if(!a)return -1;const p=(t-a.t0)/a.d;if(p>=1){acts.delete(n);return -1}return p};
 const win=p=>p<0?0:p<.15?ease(p/.15):p>.8?ease((1-p)/.2):1; // naik–tahan–turun
 const bump=p=>p<0?0:Math.sin(Math.PI*p);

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
  talk=damp(talk,speak,3,dt);

  // --- aksi acak saat didiamkan: miring kepala, angguk, kadang menguap kalau lama tidak disentuh ---
  if(t>=idleAct&&!speak&&!ptr.on){
   const r=Math.random();act(t-lastInter>45&&r<.4?'yawn':r<.65?'tilt':'nod');idleAct=t+rnd(18,40)}

  // --- kepala: pilih arah baru secara acak, atau ikuti jari saat disentuh ---
  const follow=ptr.on||t<ptr.until;
  if(ptr.on){look.ty=ptr.x*.4;look.tp=ptr.y*.22;look.tr=0;look.next=t+1.2;lastInter=t}
  else if(t>=look.next){
   if(Math.random()<.4){look.ty=0;look.tp=0;look.tr=0}
   else{look.ty=(Math.random()<.5?-1:1)*rnd(.06,.2);look.tp=rnd(-.05,.05);look.tr=rnd(-.04,.04)}
   look.next=t+rnd(1.8,5)}
  look.yaw=damp(look.yaw,look.ty,ptr.on?5:2.2,dt);look.pitch=damp(look.pitch,look.tp,ptr.on?5:2.2,dt);look.roll=damp(look.roll,look.tr,2.2,dt);

  // aksi → offset kepala / ekspresi / mata / mulut
  let ay=0,ap=0,ar=0,eyeShut=0,yawnOpen=0,ov={};
  let p;
  if((p=prog('nod'))>=0)ap-=.13*Math.pow(Math.sin(p*Math.PI*2),2);
  if((p=prog('shake'))>=0)ay+=.18*Math.sin(p*Math.PI*4)*(1-p);
  if((p=prog('tilt'))>=0){const a=acts.get('tilt');ar+=.13*a.dir*win(p);ay+=.04*a.dir*win(p)}
  if((p=prog('yawn'))>=0){const b=bump(p);yawnOpen=.85*Math.pow(b,.7);eyeShut=Math.max(eyeShut,.75*b);ap+=.09*b}
  if((p=prog('surprise'))>=0){ov.Surprised=.6*win(p);ap+=.06*win(p)}
  if((p=prog('poke'))>=0){ov.Surprised=.4*win(p);ap+=.05*win(p)}
  if((p=prog('pat'))>=0){const e=win(p);ov.happy=.5*e;ov.relaxed=.45*e;eyeShut=Math.max(eyeShut,.7*e);ap-=.07*e}
  if((p=prog('annoy'))>=0){ov.angry=.35*win(p);ay+=.08*Math.sin(p*Math.PI*6)*(1-p)}
  const gw=win(prog('wave')); // 0..1 bobot lambaian
  if(gw>0){ov.happy=Math.max(ov.happy||0,.35*gw);ar+=.06*gw}

  const nod=speak*Math.sin(t*5.1)*.018*mouth.env; // angguk kecil saat bicara
  const hy=(look.yaw+ay+Math.sin(t*.6)*.012)*amp;
  const hp=(look.pitch+ap+Math.sin(t*.45+2)*.01+nod+br*.004)*amp; // hp = arah ATAS positif
  const hr=(look.roll+ar+Math.sin(t*.37+1)*.01+sw2*.01)*amp;
  const by=base.yaw+Math.sin(t*.23)*.03*amp; // badan agak serong ke kamera, kepala mengimbangi

  if(B.hips){B.hips.position.set(hipsPos.x+sw*.006,hipsPos.y+br*.0016,hipsPos.z);B.hips.rotation.set(0,by,sw2*.014)}
  if(B.spine)B.spine.rotation.set(br*.006*amp,0,-sw2*.01);
  const ch=B.upperChest||B.chest;
  if(B.chest&&B.upperChest)B.chest.rotation.set(br*.008*amp,0,0);
  if(ch)ch.rotation.set(br*.014*amp*(1+yawnOpen),0,sw*.006);
  if(B.neck)B.neck.rotation.set(s*hp*.35,hy*.35-by*.4,hr*.35);
  if(B.head)B.head.rotation.set(s*hp*.65,hy*.65-by*.6,hr*.65);
  // bahu naik-turun saat bernapas, lengan ikut turun-naik sedikit
  const lift=inh*.022*amp;
  if(B.leftShoulder)B.leftShoulder.rotation.z=-s*lift;
  if(B.rightShoulder)B.rightShoulder.rotation.z=s*lift*(1-gw);
  // lengan kiri diam + gestur bicara kecil; lengan kanan bisa melambai
  const tk=talk*(.08+.1*(.5+.5*Math.sin(t*2.3+1)));
  if(B.leftUpperArm)B.leftUpperArm.rotation.set(0,0,s*(base.arm+sw*.01));
  if(B.leftLowerArm)B.leftLowerArm.rotation.set(0,-(base.elbow+tk),0);
  if(B.rightUpperArm){const rz=-s*(base.arm-sw*.01);B.rightUpperArm.rotation.set(0,s*WAVE.fwd*gw,rz+(s*WAVE.up-rz)*gw)}
  if(B.rightLowerArm)B.rightLowerArm.rotation.set(0,(base.elbow+tk*.8)*(1-gw),s*WAVE.fore*gw);
  if(B.rightHand)B.rightHand.rotation.set(0,0,s*Math.sin(t*11)*.5*gw);
  for(const [b,a,right] of fingers)b.rotation.z=right?a*(1-.85*gw):a;

  // --- tatapan ---
  if(ptr.on){G.tx=ptr.x*fr.halfW;G.ty=ptr.y*fr.halfH}
  else if(t>=G.next){
   if(Math.random()<.3){G.tx=rnd(-.4,.4);G.ty=rnd(-.2,.15);G.next=t+rnd(.4,1)} // melirik sebentar
   else{G.tx=rnd(-.04,.04);G.ty=rnd(-.03,.03);G.next=t+rnd(.8,3)}}
  G.x=damp(G.x,G.tx,ptr.on?18:14,dt);G.y=damp(G.y,G.ty,ptr.on?18:14,dt);
  gaze.position.set(camera.position.x+G.x,camera.position.y+G.y,camera.position.z);

  // --- kedip otomatis: bentuk dihitung dari waktu, jadi pasti terbuka lagi ---
  let bl=0;
  if(!blink.on&&t>=blink.next){blink.on=true;blink.start=t;blink.dur=rnd(.14,.2)}
  if(blink.on){
   const q=(t-blink.start)/blink.dur;
   if(q>=1){blink.on=false;
    if(!blink.again&&Math.random()<.15){blink.again=true;blink.next=t+.12}
    else{blink.again=false;blink.next=t+rnd(2.2,6)}}
   else bl=q<.4?ease(q/.4):ease((1-q)/.6)}

  // --- ekspresi halus ---
  if(t>=idleSmile.next&&mood.name==='neutral'){idleSmile.until=t+rnd(1.8,3.5);idleSmile.next=idleSmile.until+rnd(8,20)}
  idleSmile.t=t<idleSmile.until?1:0;
  idleSmile.v=damp(idleSmile.v,idleSmile.t*.45,2.5,dt);
  const tgt=MOODS[mood.name]||MOODS.neutral;
  for(const k of MKEYS){
   let w=(tgt[k]||0)*mood.k;
   if(k==='happy')w+=speak*.08;
   if(k==='relaxed')w+=idleSmile.v;
   w=Math.max(w,ov[k]||0);
   mood.w[k]=damp(mood.w[k],w,k==='Surprised'?12:5,dt);set(k,mood.w[k])}
  // kedip dikurangi bila ekspresi sudah menyipitkan mata, agar tidak menumpuk
  set('blink',Math.max(bl*(1-clamp(mood.w.happy*1.2,0,.7)),eyeShut));

  // --- mulut (TTS): suku kata acak yang dihaluskan; atau level eksternal 0..1 dari audio ---
  if(mouth.speaking){
   mouth.left-=dt;
   if(mouth.left<=0){
    if(--mouth.words<=0||Math.random()<.14){mouth.open=0;mouth.left=rnd(.12,.3);mouth.words=Math.floor(rnd(4,8))} // jeda antar kata
    else{mouth.open=rnd(.25,.65);mouth.vi=Math.floor(Math.random()*VISEMES.length);mouth.left=rnd(.08,.17)}}
  }else mouth.open=0;
  const lvl=mouth.speaking&&mouth.ext!=null?clamp(mouth.ext,0,1)*.65:mouth.open;
  mouth.env=damp(mouth.env,lvl,10,dt);
  for(let i=0;i<5;i++){const n=VISEMES[i];mouth.w[n]=damp(mouth.w[n],i===mouth.vi?lvl:0,mouth.speaking?22:14,dt);set(n,n==='aa'?Math.max(mouth.w[n],yawnOpen):mouth.w[n])}
 }

 return{update,act,fr,
  setMood(n,k=1){if(MOODS[n]){mood.name=n;mood.k=clamp(k,0,1)}},
  setSpeaking(v){mouth.speaking=!!v;if(!v)mouth.ext=null},
  setMouthLevel(v){mouth.ext=v==null?null:+v},
  setPointer(x,y){ptr.on=true;ptr.x=clamp(x,-1,1);ptr.y=clamp(y,-1,1)}, // posisi jari (NDC -1..1)
  clearPointer(){ptr.on=false;ptr.until=t+1.5}}}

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
 let full=false;

 // Framing: kepala (dengan ruang di atas) sampai dada. Panel pendek/lebar → lebih rapat ke wajah,
 // panel sempit → melebar agar bahu tidak terpotong. Mode layar penuh → separuh badan ke atas.
 function fit(){
  const a=camera.aspect,half=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
  const frac=full?clamp(.78-Math.max(0,a-.5)*.4,.5,.78):clamp(.46-(a-1.4)*.12,.27,.46);
  const ext=Math.max(H*frac,shoulderW*(full?.9:1.2)/a);
  const top=topY+H*.035,cy=top-ext/2,dist=ext/2/half;
  camera.position.set(head.x,cy+(head.y-cy)*.5,dist); // setinggi mata → sedikit menunduk, lebih natural
  camera.lookAt(head.x,cy,0);
  life.fr.halfH=dist*half;life.fr.halfW=life.fr.halfH*a}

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

 // ---- sentuhan: geser = avatar mengikuti jari; ketuk kepala = diusap; ketuk badan = kaget; ketuk berkali-kali = kesal ----
 const pk=[],ndc=e=>{const r=canvas.getBoundingClientRect();return[(e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1),r]};
 let down=null;
 function onHead(x,y,r){ // apakah titik (NDC) ada di area kepala?
  const c=head.clone();c.y+=.08;const a=c.clone().project(camera),b=c.clone().add(new THREE.Vector3(.15,0,0)).project(camera);
  const rad=Math.abs(b.x-a.x)*r.width/2;return Math.hypot((x-a.x)*r.width/2,(y-a.y)*r.height/2)<rad*1.1}
 canvas.addEventListener('pointerdown',e=>{if(!want)return;const[x,y,r]=ndc(e);down={x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId};
  try{canvas.setPointerCapture(e.pointerId)}catch(_){}life.setPointer(x,y);
  down.head=onHead(x,y,r)});
 canvas.addEventListener('pointermove',e=>{if(down&&e.pointerId===down.id){const[x,y]=ndc(e);life.setPointer(x,y)}});
 const end=e=>{if(!down||e.pointerId!==down.id)return;
  const tap=performance.now()-down.t<400&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<12;
  life.clearPointer();
  if(tap&&e.type==='pointerup'){
   const now=performance.now();pk.push(now);while(pk.length&&now-pk[0]>4000)pk.shift();
   if(pk.length>=5){pk.length=0;life.act('annoy')}else life.act(down.head?'pat':'poke')}
  down=null};
 canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);

 new ResizeObserver(()=>{if(resize())renderer.render(scene,camera);sync()}).observe(canvas);
 new IntersectionObserver(e=>{inView=e[e.length-1].isIntersecting;sync()}).observe(canvas);
 document.addEventListener('visibilitychange',sync);
 canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
 canvas.addEventListener('webglcontextrestored',draw);
 return{draw,
  start(){want=true;draw()},
  stop(){want=false;down=null;life.clearPointer();sync()},
  setFull(v){full=!!v;draw()}, // framing layar penuh
  play:life.act, // 'wave'|'nod'|'shake'|'tilt'|'yawn'|'surprise'|'pat'|'poke'|'annoy'
  setMood:life.setMood,setSpeaking:life.setSpeaking,setMouthLevel:life.setMouthLevel,
  dispose(){want=false;sync();VRMUtils.deepDispose(vrm.scene);renderer.dispose()}}}
