import {roofEquipment} from './roofs'
import {streetWorks} from './roadworks'
import type {WalkCycle} from './walk'
import type {Cast} from './portrait'
import {activity} from './storefront'
import * as T from 'three'
import {bund} from './transfer'
import {crowd} from './crowd'
import type {Anatomy} from '../firenze/anatomy'
import {at} from './avenue'
import {traffic} from './traffic'
import {along,entry,floor,obstacleX,type Run} from './course'
import {cube,drum,flat,glow,Parts,shadowMaterial} from './geometry'
import {disc} from './materials'

const dark=0x203042,yellow=0xffac20,red=0xe74828
export function street(scene:T.Scene,body:Anatomy,atlas:Cast,walkCycle:WalkCycle,leaves:T.Material){
 const equipment=roofEquipment(leaves)
 const shops=activity()
 const works=streetWorks()
 const people=crowd(body,atlas,walkCycle)
 const p=new Parts(scene,true)
 const shade=shadowMaterial()
 const token=new T.MeshBasicMaterial({map:disc(),transparent:true,depthWrite:false,side:T.DoubleSide})
 const tires=new T.MeshLambertMaterial()
 function scooter(x:number,z:number,rider:boolean){
   p.put(flat,shade,0xffffff,x,.033,z,1.52,2.52,1,-Math.PI/2)
   for(const k of [-1,1]){
     p.put(drum,tires,0x1e222b,x,.255,z+k*.54,.5,.13,.5,0,0,Math.PI/2)
     p.put(drum,tires,0x8c979d,x,.255,z+k*.54,.28,.16,.28,0,0,Math.PI/2)
   }
   p.ellipse(0x246177,x,.49,z+.24,.53,.49,.95)
   p.box(dark,x,.35,z,.51,.12,1.17)
   p.ellipse(0x272026,x,.74,z+.33,.49,.16,.86)
   p.ellipse(red,x,.72,z-.55,.56,.9,.42,-.22)
   p.rod(dark,x,1.11,z-.53,.075,.49,.075,-.21)
   p.ellipse(red,x,1.22,z-.57,.48,.31,.32)
   p.put(cube,glow,0xffefbf,x,1.22,z-.742,.3,.135,.05)
   p.box(dark,x,1.2,z-.52,.88,.066,.059)
   if(rider){
     p.box(yellow,x,1.05,z+.78,.77,.62,.65)
     p.ellipse(yellow,x,1.13,z+.09,.49,.78,.4,-.17)
     p.ellipse(0xc38567,x,1.63,z,.267,.33,.32)
     p.ellipse(yellow,x,1.75,z,.34,.23,.37)
     p.ellipse(dark,x,1.68,z-.132,.285,.097,.097)
     p.box(dark,x,1.732,z-.171,.312,.032,.124)
     p.box(0x413731,x,1.267,z+.779,.772,.071,.66)
     p.box(0xffedb2,x,1.444,z-.092,.445,.069,.17,-.17)
     for(const k of [-1,1]){
       p.ellipse(dark,x+k*.24,.62,z-.07,.19,.56,.32)
       p.ellipse(0x262b35,x+k*.23,.873,z+.078,.22,.209,.522)
       p.ellipse(0xece7d7,x+k*.228,.387,z-.123,.164,.101,.265)
       p.ellipse(dark,x+k*.263,1.219,z-.518,.137,.111,.134)
       p.rod(dark,x+k*.396,1.307,z-.51,.026,.228,.026,0,0,-k*.36)
       p.ellipse(dark,x+k*.441,1.416,z-.51,.16,.099,.063)
       p.ellipse(yellow,x+k*.26,1.29,z-.23,.16,.68,.15,-1.34)
     }
   }
 }
 return (g:Run,camera:T.PerspectiveCamera)=>{
   p.reset()
   const s=g.distance,t=g.time
   if(g.airborne&&g.transfer<12){p.flush();return}
   shops(p,g)
   people(p,shade,g,camera)
   traffic(p,shade,g)
   if(s<entry)for(let i=0;i<5;i++){
     const z=[21,102,181,238,350][i]
     if(z>s-8&&z<s+53){const q=at(z);p.frame(q.x,q.z,q.a);scooter((i%2?-1:1)*7.27,0,false)}
   }
   for(const o of g.obstacles){
     if((o.s>bund)!==(s>=bund)||o.s<s-7||o.s>s+93||o.kind==='crane'||o.kind==='gap')continue
     if(o.kind==='taxi'||o.kind==='bike'||o.kind==='group'||o.kind==='car')continue
     // The fabric edge and scaffold crossbar sit one metre in front of the centre.
     const q=at(along(o.s)+(o.kind==='beam'&&o.s<entry?1.03:0))
     p.frame(q.x,q.z,q.a)
     if(o.s>entry&&o.s<bund){equipment(p,shade,o,g);continue}
     const x=obstacleX(o,s),z=0,y=floor(o.s)
     if(o.kind==='trench'){works.repair(p,shade,o.s,t);continue}
     if(o.kind==='beam'&&o.s<entry){works.passage(p,shade,o.s===223);continue}
     if(o.kind==='scooter'){scooter(x,z+Math.min(7,(o.s-s)*.4),true);continue}
     if(o.kind==='cart'){
       p.put(flat,shade,0xffffff,x,y+.026,z,2.52,1.88,1,-Math.PI/2)
       p.box(dark,x,y+.26,z,1.67,.1,.91)
       for(const k of [-1,1]){
         for(const d of [-1,1])p.rod(dark,x+k*.65,y+.131,z+d*.33,.244,.09,.244,0,0,Math.PI/2)
         p.box(0x915225,x+.398*k,y+.5,z,.74,.34,.78)
         for(let j=0;j<3;j++)p.box(0xc78d52,x+.4*k,y+.37+j*.129,z-.4,.78,.1,.07)
         for(let j=0;j<10;j++)p.ellipse(j%3?0xff8513:0xffae24,x+.4*k+(j%4-1.5)*.165,y+.683+.062*Math.sin(j),z+Math.cos(j*2.39)*.247,.182,.167,.179)
       }
     }else if(o.kind==='beam'){
       for(const k of [-1,1]){
         p.box(dark,x+3.38*k,y+1.62,z,.19,3.24,.31)
         p.box(yellow,x+3.38*k,y+.37,z,.36,.74,.53)
       }
       // Keep the posts in view, but never let the lintel mask the landing.
       if(s>o.s+.45)continue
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
     if((a.s>bund)!==(s>=bund)||a.taken||a.s<s-4)continue
     const q=at(along(a.s),a.x)
     p.frame(q.x,q.z,q.a).put(flat,token,0xffffff,0,floor(a.s)+a.y+.065*Math.sin(t*3+a.s),0,.41,.41,1,0,.62*Math.sin(t*3+a.s))
   }
   p.flush()
 }
}
const iron=0x40525c
