import {portrait} from './portrait'
import {hairFibre} from '../firenze/anatomy'
import * as T from 'three'
import {footfall,knee,bendArm} from '../firenze/stride'
import type {Anatomy} from '../firenze/anatomy'
import {Parts,cube,flat,matte} from './geometry'
import {location,residents,type Resident} from './residents'
import type {Run} from './course'
import {touch} from '../config'

const cloth=new T.MeshLambertMaterial({vertexColors:true})
const simple=new T.SphereGeometry(.5,6,4)
const limbShape=new T.CylinderGeometry(.56,.42,1,7)
const line=new T.CylinderGeometry(.5,.5,1,6)
const white=0xe7e6da,black=0x202231

// Cut a fitted pattern, retaining the silhouette at medium distances.
function garment(rows:number[][]){
 const xyz:number[]=[],tint:number[]=[],indices:number[]=[],n=12
 for(const [j,[y,w,d,b]] of rows.entries()){
   for(let i=0;i<n;i++){
     const a=i*Math.PI*2/n
     const wrinkle=1+.026*Math.cos(a*5+j*.35)
     xyz.push(Math.sin(a)*w*wrinkle,y,Math.cos(a)*d*wrinkle)
     const t=b*(1+.07*Math.sin(a*5+j*.48))
     tint.push(t,t,t)
     if(j){
       const u=(j-1)*n+i,v=(j-1)*n+(i+1)%n
       indices.push(u,v,u+n,v,v+n,u+n)
     }
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
 g.setIndex(indices);g.computeVertexNormals()
 return g
}
const tops=[0,1,2,3,4].map(i=>garment([
 [i===2?.73:.9,i===2?.252:.207,i===2?.18:.135,.62],
 [i===2?.78:.93,i===2?.247:.216,.153,1],
 [1.052,i===3?.167:.193,.141,.87],[1.086,i===3?.157:.196,.145,.98],
 [1.31,i===1?.242:.213,.155,1],[1.397,.222,.122,.94],
 [1.448,.167,.089,.96],[1.46,.061,.061,.78]
]))
const skirt=garment([[.49,.272,.236,.85],[.52,.263,.23,1],[.85,.218,.153,.95],[1.02,.163,.123,.93]])
const shoes=garment([[.013,.079,.139,.61],[.044,.08,.14,1],[.087,.071,.118,.98],[.122,.048,.077,.79]])
const trousers=garment([[.13,.052,.082,.86],[.27,.064,.083,1],[.55,.085,.097,.94],[.91,.094,.115,.89]])
const tau=2*Math.PI
export function crowd(body:Anatomy,atlas:T.Texture){
 const face=new T.MeshStandardMaterial({roughness:.72,vertexColors:true})
 portrait(face,atlas)
 const hair=hairFibre()
 const ids=new T.InstancedBufferAttribute(new Float32Array(4*128),4).setUsage(T.DynamicDrawUsage)
 body.head.setAttribute('portraitId',ids)
 const clip=new T.Frustum(),vp=new T.Matrix4(),bounds=new T.Sphere(new T.Vector3(),1.24)
 let seed=-1,population:Resident[]=[]
 return (p:Parts,shade:T.Material,g:Run,camera:T.PerspectiveCamera)=>{
   if(g.distance>417)return
   camera.updateMatrixWorld()
   clip.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   if(seed!==g.seed){seed=g.seed;population=residents(seed)}
   for(const a of population){
     const d=a.s-g.distance
     if(d< -15||d>68)continue
     const v=location(a,g.distance,g.seed),distance=v.station-g.distance
     if(distance< -5||distance>(touch?46:57))continue
     bounds.center.set(v.x,.92,-v.z)
     if(!clip.intersectsSphere(bounds))continue
     const near=distance<(touch?13:15),mid=distance<(touch?19:24)
     const size=a.scale,phase=v.cycle*tau,walk=v.walk,sw=Math.sin(phase),t=g.time+a.phase
     const bob=walk*.017*Math.cos(2*phase-.45)+.003*Math.sin(t*2.4)
     const hip=.939+bob,shoulder=1.38+bob,head=1.614+bob-(a.older?.026:0)
     const sway=walk*.025*sw,coat=a.top,skin=a.skin
     const yaw=v.yaw
     const person=(geo:T.BufferGeometry,c:number,x:number,y:number,z:number,w:number,h:number,l:number,rx=0,ry=0,rz=0)=>{
       p.put(geo,geo.hasAttribute('color')?cloth:matte,c,x*size,y*size,z*size,w*size,h*size,l*size,rx,ry,rz)
     }
     const joint=(c:number,x:number,y:number,z:number,w:number,h:number,l:number,rx=0,ry=0,rz=0)=>
       person(simple,c,x,y,z,w,h,l,rx,ry,rz)
     const segment=(c:number,x:number,y:number,z:number,X:number,Y:number,Z:number,w:number,shape=limbShape)=>{
       const dx=x-X,dy=y-Y,dz=Z-z
       const len=Math.hypot(dx,dy,dz)
       person(shape,c,(x+X)/2,(y+Y)/2,(z+Z)/2,w,len+.032,w,Math.atan2(dz,dy),0,-Math.atan2(dx,Math.hypot(dy,dz)))
     }
     p.frame(v.x,v.z,yaw)
     p.put(flat,shade,0xffffff,0,.022,0,1.08,1.16,1,-Math.PI/2)
     if(!mid){
       joint(coat,0,1.19,0,.47,.77,.34)
       joint(skin,0,head,0,.233,.297,.25)
       joint(a.hairColor,0,head+.088,0,.248,.18,.264)
       for(const k of [-1,1]){
         person(trousers,a.base,k*.109,0,0,1,1,1,.21*walk*sw*k)
         joint(coat,k*.22,1.144,0,.132,.57,.155,-.33*walk*sw*k)
       }
       continue
     }
     const listen=a.role==='chat'||a.role==='pair'
     const glance=listen?(a.role==='pair'?.38*a.partner*Math.sign(a.x)*Math.cos(a.heading):.1)*(.78+.36*v.gaze):
       a.role==='phone'?-.145:Math.sin(t*.73)*.13
     const crouch=a.older?.079:a.role==='phone'?.05:0
     const pitch=a.role==='phone'?.32:crouch+.033*Math.sin(t*(v.talking?6:1.75))
     const lean=.047*walk+crouch
     person(tops[a.cut],coat,sway,bob,-lean,a.width,1,1,-lean,.087*sw*walk,.029*sw*walk)
     joint(a.base,0,hip,.004,.377,.214,.276)
     if(a.female&&(a.cut===3||a.cut===4))person(skirt,a.base,0,bob,0,1,1,1,0,.065*sw*walk)
     if(near){
       segment(skin,sway,head-.054,lean*.71,sway,shoulder+.025,lean*.36,.124)
       if(a.cut===1||a.cut===2){
         joint(a.cut===1?coat:white,sway,shoulder+.052,-.057,.288,.167,.21)
         person(cube,a.cut===1?black:white,sway,1.208+bob,.147+lean*.2,.018,.423,.013,-lean)
       }else{
         joint(white,sway,1.445+bob,lean*.48,.194,.064,.178)
         if(a.cut===4)person(cube,white,sway+.098,1.297+bob,.139,.082,.069,.015)
       }
       if(a.style<.26){
         joint(a.bag,0,1.154+bob,-.204,.397,.512,.225)
         for(const k of [-1,1])joint(a.bag,k*.153,1.283+bob,0,.053,.384,.323)
       }
     }
     // Local +z runs down the road, so the positive-Z bind face needs a half turn.
     const faceZ=lean*.87
     if(near){
       const width=(a.female?.94:1.02)*(.97+a.style*.085)
       const h=a.female?.96:1
       const id=p.put(body.head,face,skin,sway*size,head*size,faceZ*size,width*size,h*size,.986*size,pitch,Math.PI-glance)
       ids.setXYZW(id,a.tile,T.MathUtils.smoothstep(Math.sin(t*1.64),.993,1),
         v.talking?.36+.32*Math.sin(t*18):0,a.style-.5)
       p.put(body.locks,hair,a.hairColor,sway*size,head*size,faceZ*size,width*1.09*size,h*(a.hair===3?.94:1.04)*size,1.06*size,pitch,Math.PI-glance)
       const hx=v.x+Math.cos(yaw)*size*sway+Math.sin(yaw)*faceZ*size
       const hz=v.z-Math.sin(yaw)*size*sway+Math.cos(yaw)*faceZ*size
       p.frame(hx,hz,yaw+glance)
       for(const k of [-1,1]){
         const x=k*.039*width
         if(a.style>.81){
           for(const j of [-1,1]){
             person(cube,black,x,head+.008+j*.018-.105*pitch,.107,.068,.004,.005)
             person(cube,black,x+j*.032,head+.008-.105*pitch,.107,.004,.036,.005)
           }
           person(cube,black,k*.077,head+.015-.105*pitch,.061,.006,.007,.096)
         }
       }
       p.frame(v.x,v.z,yaw)
     }else{
       joint(skin,sway,head,faceZ,.225,.289,.24)
       joint(a.hairColor,sway,head+.073,faceZ-.015,.246,.176,.26)
     }
     if(a.hair===1)joint(a.hairColor,sway,head-.042,faceZ-.088,.248,.354,.165)
     if(a.hair===2)joint(a.hairColor,sway+.04*Math.sin(t*5)*walk,head-.025,faceZ-.146,.097,.271,.13,.31)
     if(a.hair===3&&a.style>.53)joint(a.bag,sway,head+.061,faceZ+.054,.27,.052,.321)
     for(const k of [-1,1]){
       const f=footfall(v.cycle,a.length/size,walk,k)
       const x=k*.097,y=.098+f.lift,z=f.z
       const leg=knee(hip,y,z)
       const pants=a.female&&a.cut===4?skin:a.base
       segment(a.base,x,hip,0,x,leg.y,leg.z,.173)
       segment(pants,x,leg.y,leg.z,x,y,z,.139)
       joint(pants,x,leg.y,leg.z,.149,.16,.152)
       person(shoes,a.shoes,x,f.lift,z+.044,1,1,1,-f.pitch)
       if(near)person(cube,white,x,f.lift+.022,z+.046,.13,.029,.223,-f.pitch)
       const point=v.talking&&k===1,phone=a.role==='phone'&&k===1,cup=a.role==='coffee'&&k===-1
       const hx=phone?.092:k*(point?.321:.255)
       const hy=phone?1.298:cup?1.137:point?1.22+.104*Math.sin(t*4.4):.876+.052*sw*sw
       const hz=phone?.349:cup?.327:point?.351+.054*Math.sin(t*3.1):.051-k*.211*walk*sw
       const sx=k*.199*a.width+sway
       const arm=bendArm(sx,shoulder,k*.257,1.101,-.112,hx,hy,hz)
       const {ex,ey,ez}=arm
       segment(coat,sx,shoulder,0,ex,ey,ez,.137)
       joint(coat,sx,shoulder-.034,0,.155,.16,.161)
       segment(a.cut===0||a.cut===4?skin:coat,ex,ey,ez,arm.hx,arm.hy,arm.hz,.104)
       if(distance<7&&near&&!touch)person(k===1?body.right:body.left,skin,arm.hx,arm.hy,arm.hz,.83,.68,.89,phone||point?.99:.21,Math.PI)
       else joint(skin,arm.hx,arm.hy,arm.hz,.088,.138,.081)
       if(phone)person(cube,black,arm.hx,arm.hy+.035,arm.hz+.04,.089,.16,.017,-.37)
       if(cup){
         person(line,0xc08652,arm.hx,arm.hy+.026,arm.hz+.045,.089,.14,.089)
         person(line,white,arm.hx,arm.hy+.094,arm.hz+.045,.102,.018,.102)
       }
       if(k<0&&a.style>.62&&!cup&&a.role!=='chat'){
         const bag=arm.hx-.036
         person(cube,a.bag,bag,arm.hy-.257,arm.hz,.175,.321,.274,.14*sw*walk)
         for(const l of [-1,1])segment(black,bag,arm.hy,arm.hz,bag,arm.hy-.133,arm.hz+l*.089,.014,line)
       }
     }
   }
   ids.needsUpdate=true
 }
}
