import {neighbourhood} from './lilong'
import {motorEvent} from './scooter'
import {nightObstacle} from './nightDistrict'
import {freight} from './pudong'
import {arcades} from './arcades'
import {railObstacle} from './metro'
import {mechanism} from './streetEvents'
import {inShop} from './shops'
import {bicycles} from './patina'
import {parked,parkedBicycle} from './couriers'
import {roofEquipment} from './roofs'
import {streetWorks} from './roadworks'
import type {WalkCycle} from './walk'
import type {Cast} from './portrait'
import {activity} from './storefront'
import * as T from 'three'
import {bund,touchdown} from './transfer'
import {crowd} from './crowd'
import type {Anatomy} from '../firenze/anatomy'
import {at,bankAt} from './avenue'
import {traffic} from './traffic'
import {smooth,branchX,forkAt,along,entry,floor,obstacleX,type Run} from './course'
import {cube,flat,glow,Parts,shadowMaterial} from './geometry'
import {disc} from './materials'

const dark=0x203042,yellow=0xffac20
export function street(scene:T.Scene,body:Anatomy,atlas:Cast,walkCycle:WalkCycle,leaves:T.Material){
 const passages=arcades(scene,leaves)
 const equipment=roofEquipment(leaves)
 const shops=activity()
 const works=streetWorks()
 const people=crowd(body,atlas,walkCycle)
 const p=new Parts(scene,true)
 const shade=shadowMaterial()
 const token=new T.MeshBasicMaterial({map:disc(),transparent:true,depthWrite:false,side:T.DoubleSide})
 return (g:Run,camera:T.PerspectiveCamera)=>{
   p.reset()
   const s=g.distance,t=g.time
   if(g.airborne&&g.transfer<touchdown-2){p.flush();return}
   shops(p,g)
   people(p,shade,g,camera)
   neighbourhood(p,s,t)
   traffic(p,shade,g)
   if(s<entry)for(let i=0;i<5;i++){
     const z=[21,102,181,238,350][i]
     if(z>s-8&&z<s+53){const q=at(z,(i%2?-1:1)*7.27);p.frame(q.x,q.z,q.a+Math.PI+.09*(i-2));parked(p,shade,i)}
   }
   if(s<entry)for(const b of bicycles){
     if(b.s<s-10||b.s>s+53)continue
     const q=inShop(b.unit,b.s,b.x)
     parkedBicycle(p.frame(q.x,q.z,q.a+b.yaw),shade,b.color,b.basket,b.crank)
   }
   passages(s)
   for(const branch of [g.obstacles,g.branches])for(const o of branch){
     if((o.s>bund)!==(s>=bund)||o.s<s-(motorEvent(o)?16:7)||o.s>s+93||o.kind==='crane'||o.kind==='gap')continue
     if(o.evening){nightObstacle(p,shade,o,s,t);continue}
     if(o.rail){
       if(o.rail!=='traveler')railObstacle(p,o,o.rail,s)
       continue
     }
     if(o.kind==='cycle'||o.kind==='scooter'||o.kind==='taxi'||o.kind==='bike'||o.kind==='group'||o.kind==='crowd'||o.kind==='car')continue
     if(o.scene==='terrace'||o.scene==='freight'||o.scene==='sofa'||o.scene==='falling'||o.scene==='shutter'||o.scene==='ladder'){
       const q=at(o.s)
       mechanism(p.frame(q.x,q.z,q.a,floor(o.s)),o,s,t)
       continue
     }
     // The fabric edge and scaffold crossbar sit one metre in front of the centre.
     const divided=!!forkAt(o.s)
     const q=at(along(o.s)+(o.kind==='beam'&&o.s<entry&&!divided?1.03:0),divided?branchX(o.s,0,!!o.alternate):0)
     p.frame(q.x,q.z,q.a,o.s<entry?floor(o.s):0).bank(bankAt(along(o.s)))
     if(divided)p.squeeze(.59)
     if(o.s>=2000&&o.scene){freight(p,shade,o,s,t);continue}
     if(o.s>entry&&(o.s>=2000||o.alternate||o.s<bund||o.kind==='cargo'||o.kind==='solar'||o.kind==='platform')){equipment(p,shade,o,g);continue}
     const x=obstacleX(o,s,g.seed),z=0,y=floor(o.s)
     if(o.scene==='tailgate'){
       const h=2.66-1.29*smooth(s,o.s-40,o.s-12)
       p.box(iron,.13,h,0,5.64,.18,1.77)
       for(const k of [-1,1]){
         p.box(dark,.13,h,k*.87,5.64,.241,.093)
         p.box(iron,2.85,1.71,k*.89,.13,2.53,.125)
         p.box(yellow,2.85,h,k*.89,.19,.32,.153)
         for(let j=-7;j<=7;j++)p.box(yellow,.13+j*.37,h,k*.925,.16,.245,.033,0,0,.37)
         p.put(cube,glow,Math.sin(t*8)>0?0xffaf21:0xb83315,-2.61,h,k*.932,.12,.17,.061)
       }
       continue
     }
     if(o.kind==='gantry'){works.gantry(p,shade,o,g.seed,t,s);continue}
     if(o.kind==='trench'){works.repair(p,shade,o.s,t);continue}
     if(o.kind==='beam'&&o.s<entry&&!divided){works.passage(p,shade,false);continue}
     if(o.kind==='cart'){
       p.put(flat,shade,0xffffff,x,y+.026,z,2.52,1.88,1,-Math.PI/2)
       p.box(dark,x,y+.26,z,1.67,.1,.91)
       const grip=x+(g.seed%2?-1:1)*.885
       for(const k of [-1,1])p.rod(iron,grip,.66,z+k*.389,.046,.82,.046)
       p.rod(dark,grip,1.058,z,.056,.867,.056,Math.PI/2)
       for(const k of [-1,1]){
         for(const d of [-1,1]){
           p.rod(dark,x+k*.65,y+.131,z+d*.33,.244,.09,.244,Math.PI/2)
           p.box(0xc8c9bc,x+k*.65,y+.131,z+d*.38,.173,.038,.014,0,0,-x/.122)
         }
         p.box(0x915225,x+.398*k,y+.5,z,.74,.34,.78)
         for(let j=0;j<3;j++)p.box(0xc78d52,x+.4*k,y+.37+j*.129,z-.4,.78,.1,.07)
         for(let j=0;j<10;j++)p.ellipse(j%3?0xff8513:0xffae24,x+.4*k+(j%4-1.5)*.165,y+.683+.062*Math.sin(j),z+Math.cos(j*2.39)*.247,.182,.167,.179)
       }
     }else if(o.kind==='beam'){
       for(const k of [-1,1]){
         p.box(dark,x+3.38*k,y+1.62,z,.19,3.24,.31)
         p.box(yellow,x+3.38*k,y+.37,z,.36,.74,.53)
       }
       p.box(dark,x,y+2.25,z,6.91,1.94,.27)
       for(let j=-9;j<=9;j++)p.box(yellow,x+j*.35,y+1.52,z-.153,.179,.46,.05,0,0,-.52)
       for(const k of [-1,1])p.put(cube,glow,0xffefda,x+k*.28,y+2.31,z-.157,.72,.127,.05,0,0,k*.61)
     }else if(o.kind==='work'||o.kind==='fan'){
       const fan=o.kind==='fan'
       const h=fan?2.16:2.47
       p.put(flat,shade,0xffffff,x,y+.025,z,3.4,2.7,1,-Math.PI/2)
       p.box(fan?0x9caaaf:0x1b6383,x,y+h/2,z,1.83,h,1.07)
       for(const k of [-1,1])p.box(0xd1dad6,x+k*.87,y+h/2,z-.55,.066,h,.08)
       if(fan){
         p.rod(dark,x,y+1.23,z-.55,1.43,.07,1.43,Math.PI/2)
         for(let k=0;k<4;k++)p.box(0x667587,x,y+1.23,z-.596,.13,1.35,.04,0,0,t*3+.785*k)
         for(let k=-4;k<=4;k++)p.box(0xabb7b5,x,y+1.23+.151*k,z-.63,1.56,.024,.025)
       }else{
         for(const k of [-1,1])for(const j of [-1,1])
           p.put(cube,glow,0xffe6b2,x+k*.44,y+1.4+j*.175,z-.56,.41,.074,.042,0,0,k*j*.71)
       }
       p.box(dark,x,y+.22,z-.55,1.86,.42,.09)
       for(let j=-2;j<=2;j++)p.box(yellow,x+j*.32,y+.22,z-.62,.17,.41,.055,0,0,-.37)
     }else{
       for(const k of [-1,1])p.rod(k>0?yellow:dark,x,y+.46+k*.21,z,.39,6.75,.39,0,0,Math.PI/2)
       for(const k of [-1,1])p.box(iron,x+k*3.22,y+.56,z,.32,1.12,.73)
     }
   }
   for(const a of g.tokens){
     if(a.s>s+64)break
     if((a.s>bund)!==(s>=bund)||a.s<s-6)continue
     const alt=g.isAlternate(a.s)
     for(let i=0;i<2;i++){
       if(!i&&a.taken)continue
       if(i&&!a.alt)break
       const other=i?!alt:alt
       const point=other&&a.alt?a.alt:a
       const q=at(along(a.s),branchX(a.s,point.x,other))
       const size=i?.28:.41
       p.frame(q.x,q.z,q.a).put(flat,token,i?0x90b4cb:0xffffff,0,floor(a.s)+bankAt(along(a.s))*point.x+point.y+.065*Math.sin(t*3+a.s),0,size,size,1,0,.62*Math.sin(t*3+a.s))
     }
   }
   p.flush()
 }
}
const iron=0x40525c
