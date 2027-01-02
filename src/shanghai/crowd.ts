import {trainShift} from './lineTwo'
import {visiblePassenger} from './passengers'
import {metroY} from './metroPath'
import {reflections} from './mirrors'
import {gesture} from './errands'
import {couriers} from './couriers'
import type {WalkCycle} from './walk'
import {limbs} from './limbs'
import type {Cast} from './portrait'
import {portrait} from './portrait'
import {hairFibre} from '../firenze/anatomy'
import * as T from 'three'
import {acting,carriage,stepPose,pickup} from './acting'
import {knee,bendArm} from '../firenze/stride'
import type {Anatomy} from '../firenze/anatomy'
import {Parts,cube,flat,glow,matte} from './geometry'
import {location,residents,type Resident} from './residents'
import {front,collection,inShop} from './shops'
import {travelPack,threadMap} from './tailor'
import {at,pace} from './avenue'
import {smooth,entry,exit,alight,unload,type Run} from './course'
import {bund} from './transfer'
import {touch} from '../config'

const smoke=new T.MeshBasicMaterial({transparent:true,opacity:.078,depthWrite:false})
const cloth=new T.MeshLambertMaterial({vertexColors:true})
const silhouette=new T.SphereGeometry(.5,5,3)
const simple=new T.SphereGeometry(.5,6,4)
const round=new T.SphereGeometry(.5,12,9)
const limbShape=new T.CylinderGeometry(.56,.42,1,7)
const line=new T.CylinderGeometry(.5,.5,1,6)
const white=0xe7e6da,black=0x202231

// Cut a fitted pattern, retaining the silhouette at medium distances.
function garment(rows:number[][],cut=-1){
 const xyz:number[]=[],tint:number[]=[],indices:number[]=[],n=cut<0?12:16
 for(const [j,[y,w,d,b]] of rows.entries()){
   for(let i=0;i<n;i++){
     const a=i*Math.PI*2/n
     const fold=Math.sin(a*5+j*.48)+.47*Math.cos(a*7-j*.66)
     const wrinkle=1+.021*fold
     const hem=cut>=0&&j<3?.008*Math.cos(a*3+cut):0
     const chest=cut>=0&&y>1.17&&y<1.38?.014:0
     xyz.push(Math.sin(a)*w*wrinkle,y+hem,Math.cos(a)*d*wrinkle-chest)
     const t=b*(1+.106*fold)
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
 shader.uniforms.textiles={value:threadMap()}
 const inputs='varying vec3 textile; varying float design; varying float dye;\n'
 shader.vertexShader=inputs+'attribute float cut;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>','#include <begin_vertex>\ntextile=position;design=cut;dye=fract(dot(instanceColor,vec3(7.23,11.43,4.87)));')
 shader.fragmentShader=inputs+'uniform sampler2D textiles;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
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
     if(style==0 && dye>.62)fabric*=1.+.135*crisp*cos(192.*textile.x);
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
     float stripe=smoothstep(.35,.67,cos((y-.014*sin(21.*x+z))*(79.+dye*58.)));
     fabric=mix(fabric,cotton,mix(.23,stripe*.76,crisp));
   }else if(style==6){
     if(dye<.45){
       if(y>1.272+.24*x)fabric*=.42;
       if(abs(y-1.19)<.012)fabric=mix(fabric,cotton,.65*crisp);
     }else if(abs(y-1.256-.31*x)<.034)fabric=cotton;
     fabric=mix(fabric,cotton,.8*seam);
   }else if(style==7){
     vec2 plaid=cos((55.+56.*dye)*vec2(textile.x+.68*z,y));
     fabric*=.96+.38*crisp*(plaid.x+plaid.y);
     if(max(plaid.x,plaid.y)>.96)fabric=mix(fabric,cotton,.33*crisp);
   }else if(style==8){
     fabric*=1.+.21*crisp*sin(83.*y+4.*x)-.64*seam;
   }else{
     fabric*=.95+.09*crisp*cos(173.*(textile.x+z*.5));
     if(y<.97)fabric*=.76;
   }
   if((style==0 || style==2 || style==4 || style==7) && front>.5){
     float collar=abs(x-.064-.27*(y-1.355));
     float point=smoothstep(.0,.018,y-1.362-1.37*collar)*(1.-smoothstep(.021,.029,collar));
     vec3 turned=style==4?mix(cotton,fabric,.56):fabric*1.35;
     fabric=mix(fabric,turned,point);
     fabric*=1.-.44*point*smoothstep(.017,.027,collar);
   }
   float band=1.-smoothstep(.001,.0035+aa,abs(x-.122));
   float welts=band*(1.-smoothstep(.047,.063,abs(y-1.071)));
   if(style==0 || style==2 || style==6 || style==8)fabric*=1.-.44*front*welts*crisp;
   float flute=sin(y*103.+6.*x+sin(28.*x)+.5*sin(z*55.));
   float tension=1.-smoothstep(.036,.16,abs(y-1.023));
   fabric*=1.+crisp*tension*(flute*.145+.058*cos(177.*y+15.*z));
   fabric*=1.-.22*smoothstep(1.36,1.46,y)*(1.-smoothstep(.072,.16,x));
   fabric*=1.-.19*smoothstep(.158,.214,x)*smoothstep(1.08,1.31,y);
   vec3 fibre=texture2D(textiles,vec2(textile.x+z*.74,y)*1.6+vec2(dye,.2)).rgb;
   float weave=style==1 || style==9?fibre.g:style==8?fibre.b:fibre.r;
   fabric*=.61+.74*weave;
   if(style==7)fabric*=.87+.28*crisp*sin(365.*y);
   if(style==4 || style==9){
     float pocket=abs(max(abs(x-.095)-.047,abs(y-1.232)-.051));
     fabric*=1.-.39*front*(1.-smoothstep(.001,.002+aa,pocket))*crisp*step(.54,dye);
   }
   // Attenuate highlights along seams and let sun catch the tops of folds.
   fabric*=1.+crisp*(.049*flute+.12*smoothstep(1.27,1.48,y)*smoothstep(.07,.17,x));
   diffuseColor.rgb=fabric;
 }`)
}
const tops=Array.from({length:10},(_,i)=>{
 const coat=i===2,loose=i===1||i===8,waist=i===3?.16:loose?.206:i===0?.178:.187
 const hem=[.827,.851,.615,.902,.89,.906,.883,.828,.871,.903][i]
 const w=coat?.269:loose?.224:.211,d=coat?.221:.174
 return garment([
   [hem,w,d,.67],[hem+.014,w+.006,d+.006,.96],[hem+.036,w,d,.91],
   [hem+.069,w-.008,d-.006,.84],[1.028,waist+.008,.152,.83],
   [1.052,waist,.138,.96],[1.086,waist+.005,.144,.92],
   [1.162,waist+.008,.146,1],[1.271,loose?.225:.207,.153,1],
   [1.354,.219,.138,.96],[1.396,.207,.121,.94],[1.421,.176,.105,.94],
   [1.443,.104,.082,.88],[1.458,.082,.075,.77],[1.475,.063,.059,.67]
 ],i)
})
const dress=garment([[.416,.304,.283,.78],[.455,.291,.275,1],[.79,.248,.199,.96],[.912,.205,.152,.94],[1.04,.156,.121,.93]],3)
const skirt=garment([[.526,.267,.247,.85],[.552,.264,.245,1],[.83,.22,.186,.95],[1.02,.163,.123,.93]])
const shoes=garment([[.006,.068,.134,.45],[.038,.073,.138,1],[.078,.065,.114,.95],[.123,.046,.069,.76]])
const leather=new T.MeshLambertMaterial({vertexColors:true})
const tau=2*Math.PI

export function crowd(body:Anatomy,atlas:Cast,walkCycle:WalkCycle){
 const rig=limbs()
 // A separate low-poly head retains the same face atlas all the way to
 // the silhouette tier, including the guests on rooftop terraces.
 const distantHead=new T.SphereGeometry(1,10,8)
 const pos=distantHead.attributes.position
 const tint=new Float32Array(pos.count*3).fill(1)
 for(let i=0;i<pos.count;i++){
   const h=pos.getY(i)
   pos.setXYZ(i,pos.getX(i)*.096*(1+.14*h),.125*h,.106*pos.getZ(i))
 }
 distantHead.setAttribute('color',new T.BufferAttribute(tint,3))
 distantHead.computeVertexNormals()
 const face=new T.MeshStandardMaterial({roughness:.72,vertexColors:true})
 portrait(face,atlas)
 const mirror=reflections()
 const hair=hairFibre()
 hair.roughness=.49
 hair.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     float sheen=1.-abs(dot(normal,normalize(vViewPosition)));
     outgoingLight+=vec3(.039,.032,.026)*sheen*sheen*texture2D(map,vMapUv).g;
     #include <opaque_fragment>
   `)
 }
 const ids=new T.InstancedBufferAttribute(new Float32Array(4*128),4).setUsage(T.DynamicDrawUsage)
 const looks=new T.InstancedBufferAttribute(new Float32Array(2*128),2).setUsage(T.DynamicDrawUsage)
 body.head.setAttribute('portraitId',ids)
 body.head.setAttribute('eyeMotion',looks)
 const midIds=ids.clone(),midLooks=looks.clone()
 distantHead.setAttribute('portraitId',midIds)
 distantHead.setAttribute('eyeMotion',midLooks)
 const clip=new T.Frustum(),vp=new T.Matrix4(),bounds=new T.Sphere(new T.Vector3(),1.24)
 // Index by track position once per course. A run can seek backwards and
 // revisit the same cell, so no mutable spawn or despawn cursor is needed.
 const cellSize=32
 function buckets(people:Resident[]){
   const groups=new Map<number,Resident[]>()
   for(const a of people){
     const key=Math.floor(a.s/cellSize)
     let group=groups.get(key)
     if(!group)groups.set(key,group=[])
     group.push(a)
   }
   return groups
 }
 const empty:Resident[]=[]
 let seed=-1,population=buckets(empty),guests=buckets(empty)
 return (p:Parts,shade:T.Material,g:Run,camera:T.PerspectiveCamera)=>{
   g.conversation=undefined
   const upstairs=g.distance>=exit
   if((g.distance>entry+1&&!upstairs)||g.airborne)return
   camera.updateMatrixWorld()
   clip.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   if(seed!==g.seed){
     seed=g.seed;population=buckets(residents(seed,g.obstacles));guests=buckets(residents(seed,g.obstacles,true))
   }
   const runnerX=g.pathX(g.distance,g.x),shift=trainShift(g.distance)
   const cast=upstairs?guests:population
   const first=Math.floor((g.distance-15)/cellSize),last=Math.floor((g.distance+68)/cellSize)
   for(let cell=first;cell<=last;cell++)for(const a of cast.get(cell)??empty){
     if(upstairs&&(a.s>bund)!==(g.distance>=bund))continue
     const d=a.s-g.distance
     if(d< -15||d>68)continue
     // The seed cache can outlive a Run. Match the encounter by station
     // and actor index, not object identity or whichever face is visible.
     if(g.bump&&a.encounter?.hazard.s===g.bump.hazard.s&&a.encounter.index===g.bump.index)g.bump.female=a.female
     if(a.journey&&!visiblePassenger(a.x,a.s,camera.position.x,-camera.position.z))continue
     const taxi=a.encounter?.hazard.scene==='door'?alight(a.encounter.hazard,g.distance):undefined
     if(taxi&&!taxi.visible)continue
     const v=location(a,g.distance,g.seed)
     if(a.patio&&a.patio.s>bund){
       const q=at(a.patio.z,v.x),dz=v.z-a.patio.z
       v.x=q.x+dz*Math.sin(q.a);v.z=q.z+dz*Math.cos(q.a);v.yaw+=q.a
     }
     if(a.journey&&a.x>3){v.station+=shift;v.z+=shift}
     const distance=v.station-g.distance
     if(distance< -5||distance>(touch?46:57))continue
     if(distance>=12&&distance<25&&a.voicePair&&Math.abs(v.side-runnerX)<7&&
       (!g.conversation||a.meeting<g.conversation.meeting)&&(!a.encounter||!g.isAlternate(a.s))){
       g.conversation={meeting:a.meeting,x:v.side-runnerX,s:g.distance}
     }
     const y=a.s>=3160?((a.s<3450||a.s>=4510)&&Math.abs(v.side)>3.8?.102:0):a.patio?.y??metroY(a.s)
     bounds.center.set(v.x,y+.92,-v.z)
     if(!clip.intersectsSphere(bounds))continue
     const near=distance<(a.journey?(touch&&a.seat?5.4:touch?7:10):a.s>=3450&&touch?7:upstairs?11:touch?12:15)
     const seated=!!a.seat,inTrain=seated&&y<0
     const detailed=a.job||a.visit||a.staff||a.service||a.activity!=='walk'
     const mid=a.journey?distance<(touch?15:21):seated||!!a.visit?.delivery||distance<(a.s>=3450&&!a.encounter?(touch?18:25):upstairs?33:a.job==='visitor'?44:detailed?34:touch?19:24)
     const size=a.scale,phase=v.cycle*tau,walk=v.walk,sw=Math.sin(phase),t=g.time+a.phase
     // A cheap seated silhouette beyond the detailed area keeps knees bent
     // at the tier boundary. The near rig retains the animated portrait.
     if(a.journey&&!mid){
       p.frame(v.x,v.z,v.yaw,y)
       const shape=(c:number,x:number,h:number,z:number,w:number,b:number,d:number,tilt=0)=>
         p.put(silhouette,matte,c,x,h,z,w,b,d,tilt)
       const hip=seated?a.seat+.094:.957*size
       shape(a.top,0,hip+.246*size,0,.49*a.width*size,.68*size,.344*size)
       shape(a.skin,0,hip+.65*size,.018,.232*size,.298*size,.25*size)
       shape(a.hairColor,0,hip+.724*size,-.014,.251*size,.195*size,.273*size)
       for(const k of [-1,1]){
         if(seated)shape(a.base,k*.104,hip-.017,.18,.17,.176,.52)
         const z=seated?.34:k*.18*walk*Math.cos(phase)
         shape(a.base,k*.104,hip*.53,z,.153,hip,.168)
         shape(a.top,k*.214,hip+.245,.035,.122,.52,.148,seated?-.38:0)
       }
       continue
     }
     const sample=walkCycle(v.cycle)
     const posture=carriage(a,v,g.time,sample)
     const move=gesture(a,v.elapsed,g.time)
     const parcel=a.visit?.delivery?collection((g.distance-a.visit.at)/pace(a.visit.shop.s),a.visit.pace):undefined
     const tipsy=a.activity==='reveler',dance=a.activity==='dance'
     const beat=t*(1.9+a.focus),groove=dance?Math.sin(6.11*g.time+a.phase):0
     const wobble=tipsy?Math.sin(beat)+.33*Math.sin(beat*1.68):0
     const sway=posture.sway+.056*wobble+.04*groove
     const roll=posture.roll+.147*wobble+.098*groove
     const action=acting(a,v,distance,g.time,a.encounter&&a.s>=380&&a.s<450?(g.isAlternate(a.s)?9:g.x):runnerX)
     const pushing=a.job==='handler'?unload(a.encounter!.hazard,g.distance,g.seed).push:0
     const cameraUser=a.activity==='photo'||a.job==='visitor'
     const stoop=taxi?.crouch??0
     const lean=posture.lean+(a.activity==='roll'?.56*(1-smooth(g.distance-a.s,-25,-14)):a.activity==='repair'?.21+.092*Math.cos(t*3):a.activity==='mahjong'?.12:0)+(tipsy?.139+.062*Math.cos(beat):0)+(a.activity==='embrace'?.115:0)+(a.job==='cleaner'?.064+.07*walk:0)+.143*pushing+.42*stoop-(.062+.089*a.focus)*action.startle+(move.serve?.reach??0)*.188
     const bob=posture.bob-.047*Math.abs(groove)-.345*stoop+(seated?(a.seat+.094)/size-.957:0)
     const hip=.957-.029*walk+bob,shoulder=1.376+bob,head=1.608+bob-(a.older?.012:0)
     const coat=a.top,skin=a.skin,yaw=v.yaw
     const courier=a.encounter?.hazard.scene==='crossing'&&a.encounter.index===0
     const uniform=a.job==='cleaner'||a.job==='handler'||courier||parcel||move.serve||a.activity==='cook'
     if(!upstairs&&!seated&&!y&&distance<22&&distance>0&&Math.abs(v.side)>3.4)
       mirror(p,camera,v.station,v.side,size,bob,coat)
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
     p.frame(v.x,v.z,yaw,y)
     p.put(flat,shade,0xffffff,0,.022,0,1.08,1.16,1,-Math.PI/2)
     if(!mid){
       joint(coat,0,1.19,0,.47*a.width,.77,.34)
       if(a.skirt||a.cut===2)joint(a.skirt?a.base:coat,0,.792,0,.504,a.cut===3?.764:.48,.428)
       joint(skin,0,head,0,.233,.297,.25)
       joint(a.hairColor,0,head+.088,0,.248,.18,.264)
       for(const k of [-1,1]){
         segment(a.shorts||a.skirt?skin:a.base,k*.097,.954,0,k*.105,.078,.26*walk*Math.cos(phase)*k,.167)
         if(a.shorts)joint(a.base,k*.104,.772,0,.194,.483,.202)
         joint(coat,k*.22,1.144,0,.132,.57,.155,-.33*walk*Math.cos(phase)*k)
       }
       continue
     }
     const glance=action.yaw*(1-move.photo)*(1-move.watch)-move.watch*.17+move.hail*.31*Math.sign(a.x)
     const pitch=action.pitch+move.pitch+(tipsy?.12*Math.cos(g.time*3+a.phase):0)
     const listen=a.role==='chat'||a.role==='pair'||a.staff||!!a.service
     const rotation=posture.turn-action.twist-.18*action.startle*Math.sign(v.side-runnerX)
     const delivery=a.service?pickup(v.elapsed):undefined
     const torsoX=sway-roll*.46,torsoZ=lean*.49
     const shoulderWidth=.171*a.width
     const frontShift=lean*.91
     person(tops[parcel||courier?6:uniform?4:seated&&(a.cut===2||a.cut===3)?9:a.cut],coat,sway+roll*.936+lean*rotation,bob,-lean*.922,a.width,1,a.bulk,-lean,rotation,roll)
     joint(a.base,sway,hip+.005,0,.343*a.width,.142,.257*a.bulk,0,posture.pelvis)
     if(a.skirt&&!seated&&!uniform)person(a.cut===3?dress:skirt,a.base,sway,bob,.032*walk,a.width,1,a.bulk,-posture.drag,.065*sw*walk+.035*posture.lag)
     segment(skin,torsoX,head-.051,frontShift-.012,torsoX,shoulder+.018,torsoZ,.104)
     if(a.job==='handler'||a.job==='cleaner'){
       for(const k of [-1,1])person(cube,0xeff5ca,torsoX+k*.098,1.261+bob,torsoZ+.143,.044,.329,.024,-lean,rotation)
       person(cube,0xf5c73e,torsoX,1.153+bob,torsoZ+.143,.325,.043,.028,-lean,rotation)
     }
     if(a.job==='office'){
       segment(0x244980,torsoX-.076,shoulder,torsoZ+.107,torsoX,1.234+bob,torsoZ+.165,.013)
       segment(0x244980,torsoX+.076,shoulder,torsoZ+.107,torsoX,1.234+bob,torsoZ+.165,.013)
       person(cube,white,torsoX,1.185+bob,torsoZ+.17,.074,.105,.012,-lean)
     }
     if(courier){
       const h=1.114+bob
       if(a.focus>.35){
         person(cube,0xebe4cd,torsoX+.031,h+.188,.312,.301,.095,.244)
         person(cube,0xb67037,torsoX+.053,h+.189,.312,.041,.096,.245)
       }
       person(cube,0xc99862,torsoX,h,.309,.401,.276,.281)
       person(cube,0x976633,torsoX,h,.309,.059,.279,.285)
       person(cube,0xfff1d8,torsoX-.096,h+.027,.452,.114,.079,.004)
       if(near)for(let i=0;i<6;i++)person(cube,black,torsoX-.136+i*.011,h+.03,.455,.004,.039,.003)
     }
     if(a.activity==='map'){
       // Folded metro plan, held at both ends.
       for(const k of [-1,1]){
         person(cube,0xf0e9ce,.093*k,1.22+bob,.339,.193,.233,.009,-.61,k*.21)
         for(let j=0;j<3;j++)person(cube,[0x117963,0xb74a36,0x5076a7][j],.092*k,1.153+bob+j*.062,.309+j*.042,.155,.012,.014,-.61,k*.21,.19*k)
       }
     }
     if(parcel){
       const side=Math.sign(a.x)
       // Shelf and bag are in the shop frame while the courier turns away.
       const pos=inShop(a.visit!.shop,a.s+side*.405,side*(front+1.723))
       p.frame(pos.x,pos.z,pos.a)
       p.box(0x754028,0,.331,0,.419,.662,.312)
       p.box(0xdea968,0,.652,0,.429,.016,.321)
       if(!parcel.held){
         p.box(0xc48d53,0,.792,0,.228,.255,.189)
         p.box(0x963b2a,0,.817,0,.232,.05,.193)
         for(const l of [-1,1])p.rod(0x563623,l*.037,.948,0,.013,.126,.013,-l*.66)
       }
       p.frame(v.x,v.z,yaw,y)
     }
     if(a.activity==='cook'||move.serve){
       person(cube,a.activity==='cook'?0x394251:0x5d2925,torsoX,1.099+bob,torsoZ+.143,.285,.464,.033,-lean,rotation)
       for(const k of [-1,1])segment(black,sway+k*.105,1.28+bob,torsoZ+.142,torsoX+k*.092,1.416+bob,torsoZ+.063,.027)

     }
     if(seated&&!inTrain&&a.activity!=='diner'&&a.activity!=='mahjong'){
       person(line,0xb88e54,0,(a.seat-.478)/size,.379,.052,.452,.052,0,0,Math.PI/2)
       segment(black,0,(a.seat-.478)/size,.379,0,a.seat/size,0,.033)
     }
     if(move.serve){
       // The edge of the bowl rests 29 cm inside the server's standing line.
       const f=move.serve
       const by=f.bowlY/size,bz=f.bowlZ/size
       person(line,white,0,by,bz,.244,.104,.244)
       person(line,0xc37629,0,by+.054,bz,.214,.008,.214)
       for(let i=-1;i<=1;i++)joint(0x447235,i*.042,by+.06,bz+.024*i,.042,.015,.047)
     }
     if(near){
       if(uniform)joint(coat,torsoX,1.445+bob,torsoZ,.183,.068,.168)
       else if(a.cut===1)joint(coat,torsoX,shoulder+.042,torsoZ-.11,.316,.172,.226)
       else joint(a.cut===0||a.cut===4?white:coat,torsoX,1.445+bob,torsoZ,.183,.068,.168)
       if(a.collar>.53&&(a.cut===8||a.cut===9||a.cut===5)){
         person(line,a.layer>.6?white:coat,torsoX,shoulder+.081,torsoZ,.153,.045,.147,-lean,rotation,roll)
       }
       if(!uniform&&a.cut===1)for(const k of [-1,1]){
         segment(white,torsoX+k*.067,shoulder+.051,torsoZ+.076+k*.067*rotation,
           torsoX+k*.043,shoulder-.135-.043*a.layer,torsoZ+.178+k*.043*rotation,.009,line)
       }
       if(!inTrain&&a.style<.196&&!a.staff&&!a.service&&(!a.encounter||a.encounter.index===1)){
         person(travelPack,a.bag,sway+roll*.936+lean*rotation+.013*posture.lag,
           bob+.014*posture.rebound,-lean*.922,a.width,1,a.bulk,-lean,rotation-.036*posture.lag,roll)
       }
     }
     // Local +z runs down the road, so the positive-Z bind face needs a half turn.
     if(inTrain&&a.journey==='read'){
       const by=hip+.252+.009*Math.sin(t*1.72)
       for(const k of [-1,1]){
         person(cube,a.bag,k*.073,by,.362,.151,.197,.019,-.64,k*.22)
         person(cube,0xf5ebd7,k*.073,by+.012,.346,.144,.186,.014,-.64,k*.22)
       }
     }
     if(inTrain&&a.journey==='ride'&&a.style>.49){
       person(round,a.bag,0,hip+.17,.225,.324,.255,.17)
       person(cube,0xbc9553,0,hip+.188,.312,.063,.041,.018)
     }
     const faceZ=frontShift+(sample(14)-.076)*walk
     if(a.activity==='cook'){
       person(line,white,torsoX,head+.134,faceZ,.237,.125,.253)
       person(round,white,torsoX,head+.193,faceZ,.282,.112,.29)
     }else if(parcel&&!near)person(round,a.bag,torsoX,head+.102,faceZ,.252,.144,.264)
     if(near){
       const growth=a.activity==='child'?1.16:1
       const width=growth*(a.female?.947:1.003)*(.918+a.style*.078+.087*a.silhouette)
       const h=growth*(a.female?.967:1)*(.977+.05*a.part)
       const id=p.put(body.head,face,skin,torsoX*size,head*size,faceZ*size,width*size,h*size,.986*size*growth,pitch,Math.PI-glance)
       ids.setXYZW(id,a.tile,action.blink,action.mouth,a.style-.5)
       looks.setXY(id,action.eyes,action.nod)
       p.put(body.locks,hair,a.hairColor,torsoX*size,head*size,faceZ*size,width*(a.hat?1:1.055)*size,h*(a.hat?.92:.964+.024*(a.hair%5))*size,1.047*size*growth,pitch,Math.PI-glance,(a.part-.5)*.11)
       const hx=v.x+Math.cos(yaw)*size*torsoX+Math.sin(yaw)*faceZ*size
       const hz=v.z-Math.sin(yaw)*size*torsoX+Math.cos(yaw)*faceZ*size
       p.frame(hx,hz,yaw+glance,y)
       if(!a.hat){
         const cut=a.hair%10,part=cut%2?1:-1
         const colour=a.hairColor
         if(cut===7&&a.part>.36){
           // Soft curls at the crown, with a different part on each side.
           for(let j=0;j<6;j++){
             const theta=j*1.047+a.part
             person(simple,colour,.075*Math.sin(theta),head+.103+.014*Math.sin(theta*3),
               .074*Math.cos(theta),.103,.094,.109)
           }
         }
         if(!a.female&&(cut===0||cut===4||cut===8)){
           person(round,colour,0,head+.062,-.026,.218,.14+.012*cut,.216)
         }
         if(cut===1||cut===2||cut>=6){
           person(round,colour,part*.035,head+.082,.042,.162,.076+.008*(cut%3),.15,-.15,0,-.22*part)
         }
         if(a.female||cut===3||cut===5){
           const long=a.female&&cut>=5
           person(round,colour,0,head+.006, -.077,.234,long?.32:.216,.162)
           if(a.female&&(cut===0||cut===3))person(round,colour,0,head+(cut?.108:.038),-.12,.129,.124,.13)
           if(a.female&&(cut===1||cut===4||cut===5)){
             const length=cut===4?.33:.215
             person(round,colour,.041*posture.lag,head+.079-length*.5+.013*posture.rebound,-.159,
               .103,length,.115,.22+.18*posture.lag,0,-.17*posture.lag)
           }
           if(long)for(const k of [-1,1]){
             person(round,colour,k*.096+.012*posture.lag,head-.034,-.018+.016*posture.rebound,.065,cut===9?.36:.249,.143,.097,0,.067*k)
           }
         }
       }
       if(a.hat||parcel){
         person(round,a.bag,0,head+.101,0,.251,.142,.272,pitch)
         if(a.cut===6||parcel)person(round,a.bag,0,head+.068-.11*pitch,.112,.235,.022,.206,.09+pitch)
       }
       for(const k of [-1,1]){
         const x=k*.039*width
         if(a.earphones){
           joint(white,k*.099,head-.007,.007,.024,.027,.025)
           person(line,white,k*.099,head-.019,.007,.009,.034,.009)
         }
         if(a.style>.81){
           for(const j of [-1,1]){
             person(cube,black,x,head+.008+j*.018-.105*pitch,.107,.068,.004,.005)
             person(cube,black,x+j*.032,head+.008-.105*pitch,.107,.004,.036,.005)
           }
           person(cube,black,k*.077,head+.015-.105*pitch,.061,.006,.007,.096)
         }
       }
       p.frame(v.x,v.z,yaw,y)
     }else{
       const scale=size*(a.activity==='child'?1.16:1)
       const id=p.put(distantHead,face,skin,torsoX*size,head*size,faceZ*size,scale,scale,scale,pitch,Math.PI-glance)
       midIds.setXYZW(id,a.tile,action.blink,action.mouth,a.style-.5)
       midLooks.setXY(id,action.eyes,action.nod)
       joint(a.hairColor,torsoX,head+.087,faceZ-.015,.226,.139,.249)
       if(a.female)joint(a.hairColor,torsoX+.016*walk*Math.sin(phase-.73),head+.009,faceZ-.069,.212,.232,.124)
     }
     for(const k of [-1,1]){
       const f=stepPose(v.cycle,a.length/size,walk,k,a.gait)
       const x=k*a.gait.stance*a.width,lift=f.lift
       const y=inTrain?.095:seated?Math.max(.093,(a.seat-.381)/size):.093+lift
       const z=inTrain?.265+.068*a.focus+.041*k*a.gait.bias:seated?.379+.031*k:f.z
       if(near&&!seated&&lift<.19){
         const weight=(1-lift/.19)**2*(.9+.13*a.bulk)
         p.put(flat,shade,0xffffff,x*size,.027,(z+.052)*size,.255*weight*size,.422*weight*size,1,-Math.PI/2,-f.out)
       }
       const hipZ=k*posture.pelvis*.092
       const leg=seated?{y:hip-.023,z:.433}:knee(hip,y,z-hipZ)
       rig.draw(p,size,true,a.bulk*(a.skirt?.8:.88+.108*a.fabric),uniform?0x2a3643:a.skirt&&!seated?skin:a.base,skin,!uniform&&(a.shorts||a.skirt&&!seated)?.45:2,
         x+sway,hip,hipZ,x+sway*.53,leg.y,leg.z+hipZ,x,y,z)
       if(distance<(touch?5:8))p.put(body.shoe,leather,a.shoes,x*size,y*size,z*size,size,size,size,-f.pitch*.69,Math.PI-f.out)
       else person(shoes,a.shoes,x,y-.093,z+.055,1,1,1,-f.pitch*.69,-f.out)
       // Blend the speaking hand in and out instead of snapping at turn-taking.
       const salon=a.staff&&a.partner===6
       const working=a.staff?.66+.25*Math.sin(t*(1.9+a.phase*.23)+k*1.1):0
       const emphasis=a.staff?working:k===(a.style>.48?1:-1)?action.emphasis:0
       const phone=a.role==='phone'&&k===1,cup=a.role==='coffee'&&k===-1
       const call=phone&&a.earCall
       const reach=a.swing*(1+posture.haste*.22)*walk*(a.older?.69:1)*(1-.19*action.notice)
       const {sip,share,check}=action
       const beat=(sample(5,k)-.066)*.86-.047*Math.cos(phase-a.gait.delay)*k
       const sx=k*shoulderWidth+torsoX,sz=rotation*k*shoulderWidth+torsoZ
       let hx=k*(.239*a.width+.048*emphasis+(sample(3,k)-.306)*walk*.43)+sway
       let hy=.879+(sample(4,k)-.976)*reach*.63+emphasis*(.326+.085*Math.sin(t*4.4))
       let hz=.047+beat*reach+emphasis*(.281+.054*Math.sin(t*3.1))
       if(move.serve){
         const f=move.serve
         hx=k*(.146+.049*(1-f.reach)*f.drop)
         hy=(f.bowlY+.018+.166*f.drop*(1-f.reach))/size
         hz=(.299+.15*f.reach)/size
       }else if(a.activity==='cook'){
         hx=k*(.196+.046*Math.cos(3*t))
         hy=(1.106+(k>0?.127*move.kitchen:0))/size
         hz=(.324+.062*Math.sin(t*2.7+k))/size
       }else if(inTrain){
         // Targets relative to the lowered hips keep the wrists on the lap.
         const breath=.009*Math.sin(t*1.72)
         hx=k*(.115+.038*a.focus);hy=hip+.095+breath;hz=.28
         if(a.journey==='read'){
           hx=k*.132;hy=hip+.229+breath;hz=.351
         }else if(a.journey==='scroll'){
           hx=k*.074;hy=hip+.267+.08*check+breath;hz=.337+.027*Math.sin(t*1.38)
           if(k<0){hx+=.023*Math.cos(t*4.6);hy-=.032}
         }else if(a.journey==='talk'){
           hy+=emphasis*.186;hx+=k*emphasis*.073;hz+=emphasis*.055
         }else if(a.journey==='rest'){
           hx=k*.048;hy+=.031*k;hz=.225
         }
       }else if(seated){
         const bite=k===1?move.bite:0
         hx=k*(.181-.108*bite)
         hy=hip+.361+.179*bite
         hz=.371-.165*bite
         if(a.activity==='salon'){hy=hip+.094;hz=.25}
       }else if(cameraUser){
         hx=k*.083;hy=1.072+.492*move.photo;hz=.274+.057*move.photo
       }else if(salon){
         hy=1.671+.089*Math.sin(t*5+k);hz=.352
       }else if(call){
         hx=torsoX+.124;hy=head-.054;hz=faceZ+.013
       }else if(phone){
         hx=.108+share*.063;hy=1.198+.116*check+.098*share;hz=.298+.103*share+.042*check
       }else if(cup){
         hx=-.202+.151*sip+torsoX;hy=1.077+.394*sip+.014*sw*walk;hz=.303-.106*sip+torsoZ
       }else if(k===-1&&action.pointing>0){
         hx+=(-.123-hx)*action.pointing;hy+=(1.332-hy)*action.pointing;hz+=(.476-hz)*action.pointing
       }else if(delivery&&k===1){
         const reach=a.staff?delivery.server:delivery.customer
         hx=k*.069/size;hy=delivery.high/size;hz=(Math.abs(v.side)-front-reach)*a.service/size
       }
       const target=(weight:number,x:number,y:number,z:number)=>{
         hx+=weight*(x-hx);hy+=weight*(y-hy);hz+=weight*(z-hz)
       }
       if(k===1){
         if(move.hail)target(move.hail,.361+.083*Math.sin(6*t),1.826,.194)
         if(move.adjust)target(move.adjust,torsoX+.104,head+(a.activity==='hair'?.086:.009),faceZ+(a.activity==='hair'?.022:.093))
         if(move.point)target(move.point,.37,1.559,.419)
         if(parcel)target(parcel.reach,.382,1.027+.122*parcel.lift,.193)
       }else if(move.watch)target(move.watch,.008,1.245,.346)
       if(a.visit?.delivery&&k===-1){
         const read=Math.min(1,Math.max(0,1.2-Math.abs(v.elapsed-.95)*1.46))
         target(read,-.163,1.24,.31)
       }
       if(courier){
         target(1,torsoX+k*.208,1.048+bob,.309)
       }else if(a.role==='porter'){
         target(1,k*.181,(a.encounter?.hazard.scene==='sofa'?1.264:1.246)+.032*Math.sin(v.elapsed*8.2),.255)
       }else if(a.role==='jogger'){
         target(1,k*.212,1.17+.142*k*Math.sin(phase),.249+.237*k*Math.sin(phase))
       }else if(a.job==='cleaner'){
         target(1,k*.235,1.066,.412)
       }else if(a.job==='handler'){
         target(pushing,k*.238,1.054,.325)
       }else if(a.job==='chase'){
         target(posture.haste,k*.215,1.16+.124*k*sw,.214+.191*k*sw)
       }else if(action.startle&&!cup&&!call&&!cameraUser){
         if(phone)target(action.startle,.144,1.03,.187)
         else if(a.focus>.38&&k===1)target(action.startle,.32,1.46,.31)
         else target(action.startle,.21*k,1.12,.205)
       }
       if(a.activity==='couple'&&k===a.partner*Math.sign(a.x)*Math.sign(Math.cos(a.heading))){
         target(1,k*.395/size,(.958+.021*Math.sin(t*2))/size,.065/size)
       }else if(a.activity==='map')target(1,k*.176,1.195+bob,.322)
       else if(a.style<.196&&a.activity==='walk'&&a.role==='stroll'&&!a.encounter&&!a.visit&&!a.journey&&k===1){
         const u=v.elapsed+1.46+a.focus
         const tug=smooth(u,-.58,-.16)*(1-smooth(u,.21,.56))
         target(tug,torsoX+.159,1.35+bob+.065*Math.sin(u*9),torsoZ+.143)
       }
       if(a.activity==='mahjong'){
         const reach=.5+.5*Math.sin(t*2+a.offset)
         target(1,k*.147,(.84+.077*reach)/size,(.34+(k>0?.23*reach:0))/size)
       }else if(a.activity==='roll'){
         const release=smooth(g.distance-a.s,-28,-22)
         const rise=smooth(g.distance-a.s,-25,-14)
         target(1,k*(.108+.12*release),.631+.281*rise,.31+.281*release-.458*rise)
       }else if(a.activity==='repair'){
         target(1,k*.16,.98+.11*Math.cos(4*t+k),.43+.06*Math.sin(t*4))
       }else if(a.activity==='porter'){
         target(1,k*.347,1.09+bob,.344)
         if(k>0){
           for(const n of [0,1]){
             person(cube,n?0x94613c:0xb88153,0,1.182+bob+n*.256,.356,.684,.249,.419)
             person(cube,0xdec697,0,1.182+bob+n*.256,.356,.079,.253,.428)
           }
         }
       }else if(dance){
         const lift=.5+.5*Math.sin(t*3.055+k)
         target(1,k*(.334+.09*groove),1.04+lift*(a.focus>.42?.82:.35),.218+.091*groove)
       }else if(tipsy){
         if(k===(a.focus>.45?1:-1)){
           target(1,k*.282+torsoX,1.067+bob+.139*Math.cos(beat*.8),.264+.053*wobble)
           const x=hx+k*.031
           person(line,0x195039,x,hy+.014,hz,.088,.207,.088)
           person(line,0xe9ba6c,x,hy+.021,hz,.09,.078,.09)
           person(line,0x256442,x,hy+.164,hz,.04,.102,.04)
           person(line,0xf2bc68,x,hy+.207,hz,.046,.023,.046)
         }else target(.86,k*(.32+.14*Math.abs(wobble)),1.076+.124*wobble,.148)
       }else if(a.activity==='tray'){
         const h=1.13+bob
         target(1,.17*k,h,.326)
         if(k===1){
           person(line,0x211c28,0,h+.048,.345,.57,.033,.57)
           for(const n of [-1,0,1]){
             const dz=n?.313:.478
             person(line,0xe89c3b,n*.148,h+.148,dz,.085,.164,.085)
             person(line,white,n*.148,h+.23,dz,.086,.022,.086)
           }
         }
       }else if(a.activity==='smoke'&&k>0){
         const sip=.5+.5*Math.sin(t*1.27)
         target(1,.276-.23*sip,1.109+.417*sip,.318-.181*sip)
         person(line,white,hx,hy,hz+.048,.013,.105,.013,Math.PI/2)
         p.put(cube,glow,0xff6530,hx*size,hy*size,(hz+.105)*size,.016,.016,.016)
         if(near)for(let f=0;f<4;f++){
           const age=(t*.79+f/4)%1,w=.028+age*.117
           p.put(silhouette,smoke,0xc0cce3,hx*size+.122*age*age,(hy+.56*age)*size,(hz+.105+.049*Math.sin(age*7))*size,w,w*1.72,w)
         }
       }else if(a.activity==='doorman')target(1,k*-.119,1.188+.089*k,.208)
       else if(a.activity==='embrace')target(1,k*.212,1.19+.129*k,.477)
       else if(a.encounter?.hazard.evening==='scuffle')target(1,k*.204,1.29+.17*Math.sin(4*t+k),.37+.117*Math.cos(4*t+k))
       const arm=bendArm(sx,shoulder,k*(call?.315:.257),inTrain?hip+.143:1.101,call?.134:-.091+.44*walk*sample(8,k),hx,hy,hz-sz)
       arm.hz+=sz
       const sleeve=!uniform&&a.cut===8?white:coat
       if(near){
         person(round,sleeve,sx,shoulder-.028,sz,.147*a.bulk,.162,.161*a.bulk)
       }
       rig.draw(p,size,false,a.bulk,sleeve,skin,uniform?2:a.cut===3||a.cut===4?.445:(a.cut===5||a.cut===7)&&a.layer<.45?.69:2,
          sx,shoulder,sz,arm.ex,arm.ey,arm.ez+sz,arm.hx,arm.hy,arm.hz)
       if(distance<(touch?4:7)&&!cup&&!phone&&!delivery&&!seated&&!move.serve&&a.activity!=='photo') p.put(k===1?body.right:body.left,leather,skin,arm.hx*size,arm.hy*size,arm.hz*size,
         .75*size,.68*size,.69*size,.21+.78*emphasis,Math.PI-.37*k)
       else {
         joint(skin,arm.hx,arm.hy,arm.hz,.083,.115,.078)
         if(near&&(phone||cup||delivery)){
           for(let j=0;j<3;j++)joint(skin,arm.hx-k*.022,arm.hy+.022-.017*j,arm.hz+.033,.057,.017,.024)
           joint(skin,arm.hx-k*.039,arm.hy+.022,arm.hz-.006,.034,.057,.025)
         }
       }
       if(cameraUser&&k===1){
         person(cube,black,0,arm.hy,arm.hz+.015,.181,.093,.055)
         person(line,black,0,arm.hy,arm.hz+.072,.078,.092,.078,Math.PI/2)
         person(line,0x44647a,0,arm.hy,arm.hz+.119,.061,.01,.061,Math.PI/2)
       }
       if(a.activity==='cook'&&k===1){
         segment(black,arm.hx,arm.hy,arm.hz,arm.hx-.087,arm.hy-.128,arm.hz+.233,.021)
         joint(0x98a6a7,arm.hx-.087,arm.hy-.14,arm.hz+.233,.099,.056,.101)
       }
       if(a.activity==='diner'&&k===1){
         for(const l of [-1,1])segment(0x572d19,arm.hx+.072,arm.hy+.018*l,arm.hz-.039,
           arm.hx-.139,arm.hy-.036-.045*(1-move.bite),arm.hz+.043,.009)
       }
       if(a.activity==='commuter'&&k===1){
         const bx=arm.hx+.039
         person(cube,0x423631,bx,arm.hy-.224,arm.hz,.104,.291,.399,.086*sw)
         for(const l of [-1,1])segment(black,bx,arm.hy,arm.hz,bx,arm.hy-.106,arm.hz+l*.082,.015,line)
       }
       if(a.activity==='counter'&&k===1){
         person(line,white,arm.hx-.039,arm.hy+.029,arm.hz,.104,.134,.104,.42*move.bite)
       }
       if(a.watch&&(near||move.watch)&&k===-1){
         const x=arm.hx*.8+arm.ex*.2,y=arm.hy*.8+arm.ey*.2,z=arm.hz*.8+(arm.ez+sz)*.2
         joint(black,x,y,z,.094,.049,.097)
         if(move.watch)person(cube,0x8ddaea,x,y+.027,z,.049,.009,.054)
       }
       if(salon)person(line,0xc0c4c6,arm.hx,arm.hy+.041,arm.hz+.077,.021,.154,.021,.24*Math.sin(t*9))
       if(parcel?.held&&k===1){
         const bag=arm.hx+.036
         person(cube,0xc48d53,bag,arm.hy-.211,arm.hz,.195,.251,.235)
         person(cube,0x963b2a,bag,arm.hy-.184,arm.hz,.199,.051,.239)
         for(const l of [-1,1])segment(0x563623,bag,arm.hy,arm.hz,bag,arm.hy-.106,arm.hz+l*.077,.012,line)
       }
       if(a.visit?.delivery&&k===-1){
         person(cube,black,arm.hx,arm.hy+.028,arm.hz,.087,.164,.015,-.39)
         person(cube,0x88cede,arm.hx,arm.hy+.031,arm.hz-.009,.076,.143,.005,-.39)
       }
       if(call)person(cube,black,arm.hx-.016,arm.hy+.035,arm.hz,.016,.143,.076,.13)
       else if(phone){
         const turn=share*1.04,tilt=-.38-.38*share
         const x=arm.hx-.025,y=arm.hy+.033,z=arm.hz+.036
         person(cube,black,x,y,z,.089,.16,.017,tilt,turn)
         // The emissive side follows the handset as it turns towards the group.
         const dz=.009*Math.cos(tilt)
         person(cube,0x78b6cf,x+dz*Math.sin(turn),y-.009*Math.sin(tilt),z-dz*Math.cos(turn),.077,.136,.003,tilt,turn)
       }
       if(cup||delivery&&k===1&&a.service===(v.elapsed<-.85?1:-1)){
         const cx=delivery?0:arm.hx+.037
         const cy=delivery?delivery.high/size:arm.hy+.026,cz=delivery?(Math.abs(v.side)-front-delivery.cup)*a.service/size:arm.hz+.019
         const tilt=delivery?0:.61*sip
         const scale=delivery?1/size:1
         person(line,0x94563b,cx,cy,cz,.089*scale,.14*scale,.089*scale,tilt)
         person(line,white,cx,cy+.068*scale*Math.cos(tilt),cz-.068*scale*Math.sin(tilt),.102*scale,.018*scale,.102*scale,tilt)
         person(line,0xe7d2af,cx,cy,cz,.092*scale,.057*scale,.092*scale,tilt)
       }
       if(!courier&&a.job!=='cleaner'&&!cameraUser&&!inTrain&&k<0&&a.style>.62&&!cup&&(!listen||a.activity==='elder')&&!a.visit?.delivery&&a.activity!=='commuter'){
         const bag=arm.hx-.036+.019*Math.sin(phase-.55)*walk
         person(cube,a.bag,bag,arm.hy-.257,arm.hz,.175,.321,.274,.14*sw*walk)
         for(const l of [-1,1])segment(black,bag,arm.hy,arm.hz,bag,arm.hy-.133,arm.hz+l*.089,.014,line)
       }
     }
   }
   if(!upstairs||g.distance>3100)couriers(p,shade,g,{body,rig,cloth,top:tops[6],leather,face,ids,looks})
   rig.update()
   ids.needsUpdate=looks.needsUpdate=midIds.needsUpdate=midLooks.needsUpdate=true
 }
}
