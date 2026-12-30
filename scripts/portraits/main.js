import {courier as oldCourier} from '../../.build/portraits/v22/src/firenze/courier.ts'
import {courier} from '../../src/firenze/courier.ts'
import * as T from 'three'
import {streetLife as previous} from '../../.build/portraits/v22/src/firenze/life.ts'
import {preloadSurfaces as loadPrevious} from '../../.build/portraits/v22/src/firenze/surfaces.ts'
import {preloadSurfaces,clothAtlas,portraitAtlas,silkAtlas} from '../../src/firenze/surfaces.ts'
import {streetLife} from '../../src/firenze/life.ts'
import {center,level,makeRoute} from '../../src/firenze/course.ts'

const $=id=>document.getElementById(id)
const canvas=document.querySelector('canvas'),stage=$('stage')
const frames=[
 // Station, village seed, scene clock, lateral position, heading offset, label.
 [0,1,0,0,.25,'Le messager'],
 [222,1,1.23,4.54,.21,'Le marchand'],
 [222,1,1.23,5.54,-.22,'La Florentine'],
 [0,1,0,0,Math.PI+.2,'La cape du messager']
]
const phone=matchMedia('(max-width:710px)')
async function openStudio(){
 T.DefaultLoadingManager.setURLModifier(u=>globalThis.localFirenze[u.split('/').pop()]||u)
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
 renderer.setClearColor(0,0)
 const runners=await Promise.all([oldCourier(loadPrevious()),courier(preloadSurfaces())])
 if(!runners.every(r=>r.study)||!clothAtlas||!portraitAtlas||!silkAtlas)throw new Error('Données des personnages incomplètes')
 const views=[previous,streetLife].map((render,i)=>{
   const scene=new T.Scene()
   const light=new T.DirectionalLight(0xffeddb,3.52)
   const sky=new T.HemisphereLight(0xfffaff,0xffddb4,1.46)
   const rim=new T.DirectionalLight(0xffe1b5,2.52)
   const floor=new T.Mesh(new T.PlaneGeometry(200,200).rotateX(-Math.PI/2),new T.MeshLambertMaterial({color:0x725f4a}))
   scene.add(sky,light,rim,floor)
   const runner=runners[i]
   scene.add(runner.hero.root)
   const show=render(scene,runner.study)
   return {scene,show,light,rim,floor,runner}
 })
 const heads=views[1].scene.children.find(x=>x.geometry?.attributes.likeness)
 const camera=new T.PerspectiveCamera(26,1,.022,30)
 const target=new T.Vector3(),q=new T.Quaternion(),m=new T.Matrix4(),scale=new T.Vector3(),lightAxis=new T.Vector3(0,1,0)
 let w=1,h=1,index=0,frozen=true,portrait=true,active=1,spin=0,rotation=0,cursor=0
 let station,seed,elapsed,start,lateral,offset,name,route
 function pose(dt=0){
   for(const v of views){
     v.runner.hero.root.visible=!station
     for(const group of v.scene.children)if(group.isInstancedMesh)group.visible=!!station
     if(station)v.show(station,elapsed,center(station),[],seed,12,route)
     else{
       v.runner.hero.update(dt,'idle',0,0,elapsed)
       v.runner.flutter(elapsed,.12,0,0)
     }
   }
 }
 // Compare one person at a time. Cull neighbouring draw instances in
 // both versions without changing their simulation, poses or lighting.
 const away=new T.Matrix4().makeTranslation(0,-200,0)
 function isolate(){
   if(!station)return
   focus()
   for(const {scene} of views){
     for(const group of scene.children){
       if(!group.isInstancedMesh||group===heads&&group.count===1)continue
       for(let j=0;j<group.count;j++){
         group.getMatrixAt(j,m)
         const dx=m.elements[12]-target.x,dz=m.elements[14]-target.z
         if(dx*dx+dz*dz>.72*.72)group.setMatrixAt(j,away)
       }
     }
   }
 }
 function focus(){
   if(!station){
     target.set(0,1.69,0);scale.setScalar(1)
     q.setFromAxisAngle(lightAxis,Math.PI)
     return
   }
   heads.getMatrixAt(cursor,m)
   m.decompose(target,q,scale)
 }
 function select(i){
   index=(i+frames.length)%frames.length
   ;[station,seed,start,lateral,offset,name]=frames[index]
   route=makeRoute(0,seed)
   elapsed=start
   spin=0
   portrait=index!==3;pair('portrait','full',portrait)
   $('number').textContent='Portrait '+String(index+1).padStart(2,'0')+' / '+String(frames.length).padStart(2,'0')
   $('name').textContent=name
   pose()
   let best=station?Infinity:0
   for(let j=0;station&&j<heads.count;j++){
     heads.getMatrixAt(j,m)
     const gap=Math.hypot(m.elements[12]-center(station)-lateral,m.elements[14]+station)
     if(gap<best){cursor=j;best=gap}
   }
   if(best>1)throw new Error('Personnage hors cadre')
   focus()
   isolate()
   rotation=new T.Euler().setFromQuaternion(q,'YXZ').y
   for(const v of views){
     v.floor.position.set(center(station),station?level(station):0,-station)
     v.floor.rotation.x=station?Math.atan(level(station+.5)-level(station-.5)):0
     v.light.position.set(-4.3,5.7,5.1).applyAxisAngle(lightAxis,rotation)
     v.rim.position.set(3.2,3.1,-3.9).applyAxisAngle(lightAxis,rotation)
   }
   draw()
 }
 function draw(){
   focus()
   const mobile=phone.matches
   const width=mobile?w:w/2,ratio=width/h,angle=rotation+offset+spin
   camera.aspect=ratio;camera.updateProjectionMatrix()
   const seated=station===2135
   // The two scenes share a single camera and the exact simulation clock.
   const depth=portrait?Math.max(mobile?1.9:1.76,1.21/ratio):Math.max(seated?3.96:5.04,2.1/ratio)
   const dist=scale.y*depth
   target.y-=scale.y*(portrait?(mobile?.136:.113):(seated?.44:.737))
   camera.position.copy(target).add(new T.Vector3(dist*Math.sin(angle),portrait?.046:.16,dist*Math.cos(angle)))
   camera.lookAt(target)
   renderer.setScissorTest(true)
   for(let j=0;j<views.length;j++){
     if(mobile&&j!==active)continue
     const {scene,floor}=views[j]
     floor.visible=!portrait
     const left=mobile?0:width*j
     renderer.setViewport(left,0,width,h);renderer.setScissor(left,0,width,h)
     renderer.render(scene,camera)
   }
   renderer.setScissorTest(false)
 }
 function resize(){
   w=stage.clientWidth;h=stage.clientHeight
   renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(2350000/(w*h))))
   renderer.setSize(w,h,false)
   draw()
 }
 let last,raf
 function animate(time){
   if(frozen)return
   if(!last||time-last>=1000/36){
     const dt=last?Math.min(.07,(time-last)/1000):0
     elapsed+=dt;last=time;pose(dt);isolate();draw()
   }
   raf=requestAnimationFrame(animate)
 }
 function play(){
   frozen=!frozen
   $('play').setAttribute('aria-pressed',String(!frozen))
   $('play').querySelector('span').textContent=frozen?'Animer':'Pause'
   last=0
   if(!frozen)raf=requestAnimationFrame(animate)
   else cancelAnimationFrame(raf)
 }
 function pair(a,b,value){
   $(a).setAttribute('aria-pressed',String(value));$(b).setAttribute('aria-pressed',String(!value))
 }
 function frame(close){
   portrait=close;pair('portrait','full',portrait);draw()
 }
 function version(i){
   active=i;pair('before','after',!active);draw()
 }
 $('before').onclick=()=>version(0)
 $('after').onclick=()=>version(1)
 $('portrait').onclick=()=>frame(true)
 $('full').onclick=()=>frame(false)
 $('prev').onclick=()=>select(index-1)
 $('next').onclick=()=>select(index+1)
 $('reset').onclick=()=>{if(!frozen)play();select(index)}
 $('play').onclick=play
 let finger=null,origin=0,anchor=0
 canvas.onpointerdown=e=>{
   if(finger!==null)return
   finger=e.pointerId
   origin=e.clientX;anchor=spin
   canvas.setPointerCapture(finger)
   stage.classList.add('dragging')
 }
 canvas.onpointermove=e=>{
   if(finger!==e.pointerId)return
   spin=anchor-(e.clientX-origin)/Math.max(260,Math.min(w,h))*3.6
   draw()
 }
 canvas.onlostpointercapture=()=>{finger=null;stage.classList.remove('dragging')}
 window.addEventListener('keydown',e=>{
   if(e.key==='ArrowRight')select(index+1)
   if(e.key==='ArrowLeft')select(index-1)
   if(e.code==='Space'&&document.activeElement===document.body){e.preventDefault();play()}
 })
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&!frozen)play()})
 select(0);resize()
 new ResizeObserver(resize).observe(stage)
 $('status').hidden=true
}
openStudio().catch(e=>{
 console.error(e)
 $('status').textContent='Affichage 3D indisponible. Recharge la page avec WebGL activé.'
})
