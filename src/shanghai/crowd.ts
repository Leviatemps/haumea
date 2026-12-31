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
function garment(rows:number[][],cut=-1){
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
 g.setAttribute('cut',new T.BufferAttribute(new Float32Array(xyz.length/3).fill(cut),1))
 g.setIndex(indices);g.computeVertexNormals()
 return g
}
// Fabric stays in garment coordinates as the shoulders roll. A single
// shader covers all patterns, including the plain shoes.
cloth.onBeforeCompile=shader=>{
 const inputs='varying vec3 textile; varying float design;\n'
 shader.vertexShader=inputs+'attribute float cut;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>','#include <begin_vertex>\ntextile=position;design=cut;')
 shader.fragmentShader=inputs+shader.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 if(design>-.5){
   vec3 cotton=vec3(.86,.814,.718);
   vec3 fabric=diffuseColor.rgb;
   float x=abs(textile.x),y=textile.y,z=textile.z;
   float aa=clamp(fwidth(y)+fwidth(x),.002,.08);
   float crisp=1.-smoothstep(.012,.046,aa);
   float front=1.-step(0.,z);
   float seam=front*(1.-smoothstep(.004,.004+aa,x));
   int style=int(design+.5);
   if(style==0 || style==2){
     float v=(y-(style==0?1.18:1.26))*.43;
     if(front>.5 && x<v)fabric=cotton;
     else if(front>.5 && x<v+.036 && y>1.17)fabric*=1.53;
     if(style==2 && abs(y-1.09)<.028)fabric*=.49;
     float button=length(vec2(x-(style==0?0.:.064),mod(y+.022,.097)-.0485));
     if(y<1.244 && y>.939 && front>.5 && button<.011)fabric=mix(fabric,vec3(.53,.37,.18),crisp);
   }else if(style==1){
     if(y<.923 || (front>.5 && y<1.113 && y>.944 && x<.157-(y-.944)*.34))fabric*=.68;
     if(y>1.24 && abs(x-.051)<.005)fabric=mix(fabric,cotton,front*crisp);
   }else if(style==3){
     vec2 cell=vec2(textile.x+z*.52,y)*14.;
     cell.x+=floor(cell.y)*.5;
     vec2 u=fract(cell)-.5;
     float petal=length(u)-.058*cos(5.*atan(u.y,u.x+.00001));
     if(petal<.189)fabric=mix(fabric,cotton,.72*crisp);
     if(abs(y-1.074)<.025)fabric*=.52;
   }else if(style==4){
     fabric*=1.-.33*seam;
     if(front>.5 && x<.009 && mod(y,.082)<.016)fabric*=.53;
   }else if(style==5){
     float stripe=smoothstep(-.2,.2,cos(y*83.));
     fabric=mix(fabric,cotton,mix(.42,stripe,crisp));
   }else if(style==6){
     if(abs(y-1.256-.31*x)<.034)fabric=cotton;
     fabric=mix(fabric,cotton,.8*seam);
   }else if(style==7){
     vec2 plaid=cos(87.*vec2(textile.x+.68*z,y));
     fabric*=.96+.38*crisp*(plaid.x+plaid.y);
     if(max(plaid.x,plaid.y)>.96)fabric=mix(fabric,cotton,.33*crisp);
   }else if(style==8){
     fabric*=1.+.21*crisp*sin(83.*y+4.*x)-.64*seam;
   }else{
     fabric*=.95+.09*crisp*cos(173.*(textile.x+z*.5));
     if(y<.97)fabric*=.76;
   }
   diffuseColor.rgb=fabric;
 }`)
}
const tops=Array.from({length:10},(_,i)=>{
 const coat=i===2,loose=i===1||i===8,waist=i===3?.16:loose?.209:.186
 const hem=[.844,.861,.62,.912,.91,.917,.895,.859,.894,.902][i]
 return garment([
   [hem,coat?.276:loose?.204:.214,coat?.202:.145,.66],
   [hem+.05,coat?.27:loose?.228:.213,coat?.19:.158,1],
   [1.052,waist,.137,.88],[1.086,waist+.004,.143,.98],
   [1.31,loose?.239:.211,.158,1],[1.397,.222,.122,.94],
   [1.448,.167,.089,.96],[1.46,.061,.061,.78]
 ],i)
})
const dress=garment([[.416,.304,.283,.78],[.455,.291,.275,1],[.79,.248,.199,.96],[1.04,.17,.126,.93]],3)
const skirt=garment([[.526,.267,.247,.85],[.552,.264,.245,1],[.83,.22,.186,.95],[1.02,.163,.123,.93]])
const shoes=garment([[.013,.079,.139,.61],[.044,.08,.14,1],[.087,.071,.118,.98],[.122,.048,.077,.79]])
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
     const near=distance<(touch?13:15),mid=distance<((a.visit||a.staff)?32:touch?19:24)
     const size=a.scale,phase=v.cycle*tau,walk=v.walk,sw=Math.sin(phase),t=g.time+a.phase
     const bob=walk*.017*Math.cos(2*phase-.45)+.003*Math.sin(t*2.4)
     const hip=.966-.027*walk+bob,shoulder=1.38+bob,head=1.614+bob-(a.older?.026:0)
     const sway=walk*.025*sw+.022*(1-walk)*Math.sin(t*.85),coat=a.top,skin=a.skin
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
       joint(coat,0,1.19,0,.47*a.width,.77,.34)
       if(a.skirt||a.cut===2)joint(a.skirt?a.base:coat,0,.792,0,.504,a.cut===3?.764:.48,.428)
       joint(skin,0,head,0,.233,.297,.25)
       joint(a.hairColor,0,head+.088,0,.248,.18,.264)
       for(const k of [-1,1]){
         segment(a.shorts||a.skirt?skin:a.base,k*.097,.954,0,k*.105,.078,.243*walk*sw*k,.167)
         if(a.shorts)joint(a.base,k*.104,.772,0,.194,.483,.202)
         joint(coat,k*.22,1.144,0,.132,.57,.155,-.33*walk*sw*k)
       }
       continue
     }
     const listen=a.role==='chat'||a.role==='pair'||a.staff||a.role==='shop'&&a.partner!==0
     const glance=listen?(a.role==='pair'?.38*a.partner*Math.sign(a.x)*Math.cos(a.heading):.1)*(.78+.36*v.gaze):
       a.role==='phone'?-.145:Math.sin(t*.73)*.13
     const crouch=a.older?.079:a.role==='phone'?.05:0
     const pitch=a.role==='phone'?.32:crouch+.033*Math.sin(t*(v.talking?6:1.75))
     const lean=.04*walk+crouch
     person(tops[a.cut],coat,sway,bob,-lean*.98,a.width,1,1,-lean,.087*sw*walk,.029*sw*walk)
     joint(a.base,0,hip,.004,.377,.214,.276)
     if(a.skirt)person(a.cut===3?dress:skirt,a.base,0,bob,.049*walk,1,1,1,-.037*sw*walk,.065*sw*walk)
     if(near){
       segment(skin,sway,head-.054,lean*.71,sway,shoulder+.025,lean*.36,.124)
       if(a.cut===1)joint(coat,sway,shoulder+.047,-.103,.309,.173,.238)
       else joint(a.cut===0||a.cut===4?white:coat,sway,1.445+bob,lean*.48,.194,.064,.178)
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
       if(a.hat){
         joint(a.bag,0,head+.095,0,.269,.163,.292)
         if(a.cut===6)joint(a.bag,0,head+.067,.11,.235,.029,.223,.09)
       }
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
     if(a.hair===2&&a.style>.53)joint(a.hairColor,sway+.04*Math.sin(t*5)*walk,head-.025,faceZ-.146,.097,.271,.13,.31)
     if(a.hair===2&&a.style<=.53)joint(a.hairColor,sway,head+.063,faceZ-.136,.135,.139,.133)
     for(const k of [-1,1]){
       const f=footfall(v.cycle,a.length/size,walk,k)
       const x=k*.097,y=.098+f.lift,z=f.z
       const leg=knee(hip,y,z)
       const pants=a.shorts||a.skirt?skin:a.base
       segment(a.skirt?skin:a.base,x,hip,0,x,leg.y,leg.z,a.shorts?.19:.173)
       segment(pants,x,leg.y,leg.z,x,y,z,a.shorts||a.skirt?.108:.139)
       joint(pants,x,leg.y,leg.z,.149,.16,.152)
       person(shoes,a.shoes,x,f.lift,z+.044,1,1,1,-f.pitch)
       if(near)person(cube,white,x,f.lift+.022,z+.046,.13,.029,.223,-f.pitch)
       // Blend the speaking hand in and out instead of snapping at turn-taking.
       const salon=a.staff&&a.partner===6
       const working=a.staff?.66+.25*Math.sin(t*(1.9+a.phase*.23)+k*1.1):0
       const emphasis=a.staff?working:listen&&k===(a.style>.48?1:-1)?T.MathUtils.smoothstep(a.partner*v.gaze,.12,.75):0
       const phone=a.role==='phone'&&k===1,cup=a.role==='coffee'&&k===-1
       const reach=.203*a.swing*walk*(a.older?.69:1)
       const hx=phone?.092:k*(.249*a.width+.073*emphasis)
       const hy=salon?1.69+.089*Math.sin(t*5+k):phone?1.298:cup?1.137:.87+.045*sw*sw*walk+emphasis*(.326+.085*Math.sin(t*4.4))
       const hz=salon?.36:phone?.349:cup?.327:.064-k*reach*sw+emphasis*(.281+.054*Math.sin(t*3.1))
       const sx=k*.193*a.width+sway
       const arm=bendArm(sx,shoulder,k*.257,1.101,-.112,hx,hy,hz)
       const {ex,ey,ez}=arm
       const sleeve=a.cut===8?white:coat
       segment(sleeve,sx,shoulder,0,ex,ey,ez,.137)
       joint(sleeve,sx,shoulder-.034,0,.155,.16,.161)
       segment(a.cut===3||a.cut===4?skin:sleeve,ex,ey,ez,arm.hx,arm.hy,arm.hz,.104)
       if(distance<7&&near&&!touch)person(k===1?body.right:body.left,skin,arm.hx,arm.hy,arm.hz,.83,.68,.89,phone?.99:.21+.78*emphasis,Math.PI)
       else joint(skin,arm.hx,arm.hy,arm.hz,.088,.138,.081)
       if(salon)person(line,0xc0c4c6,arm.hx,arm.hy+.041,arm.hz+.077,.021,.154,.021,.24*Math.sin(t*9))
       if(a.visit?.delivery&&k===1){
         person(cube,0x956742,arm.hx+.053,arm.hy-.116,arm.hz,.216,.279,.265)
         person(cube,0xeed4a1,arm.hx+.053,arm.hy-.116,arm.hz,.054,.285,.271)
       }
       if(phone)person(cube,black,arm.hx,arm.hy+.035,arm.hz+.04,.089,.16,.017,-.37)
       if(cup){
         person(line,0xc08652,arm.hx,arm.hy+.026,arm.hz+.045,.089,.14,.089)
         person(line,white,arm.hx,arm.hy+.094,arm.hz+.045,.102,.018,.102)
       }
       if(k<0&&a.style>.62&&!cup&&!listen){
         const bag=arm.hx-.036
         person(cube,a.bag,bag,arm.hy-.257,arm.hz,.175,.321,.274,.14*sw*walk)
         for(const l of [-1,1])segment(black,bag,arm.hy,arm.hz,bag,arm.hy-.133,arm.hz+l*.089,.014,line)
       }
     }
   }
   ids.needsUpdate=true
 }
}
