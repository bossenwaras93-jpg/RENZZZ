// Scene Three.js + VRM (modul ES, dimuat hanya saat avatar dinyalakan)
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {VRMLoaderPlugin,VRMUtils} from '@pixiv/three-vrm';

export async function createScene(canvas,url,onProgress){
 const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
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
 bone('leftUpperArm').rotation.z=s*1.25;bone('rightUpperArm').rotation.z=-s*1.25; // tangan turun
 scene.add(vrm.scene);vrm.update(0);vrm.scene.updateMatrixWorld(true);
 const head=bone('head').getWorldPosition(new THREE.Vector3());
 camera.position.set(0,head.y-0.12,1.35);camera.lookAt(0,head.y-0.12,0);
 function draw(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.render(scene,camera)}
 new ResizeObserver(draw).observe(canvas); // gambar ulang hanya bila perlu, hemat baterai
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)draw()});
 canvas.addEventListener('webglcontextrestored',draw);
 return{draw}}
