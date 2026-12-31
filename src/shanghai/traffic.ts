import {automobile,glazing} from './vehicles'
import * as T from 'three'
import {at,crossings,crossingPhase} from './avenue'
import {obstacleX,type Run} from './course'
import {cube,flat,glow,matte,Parts} from './geometry'

const glass=0x203546,tire=0x1d2128,chrome=0xbbc5c6
const rim=new T.TorusGeometry(.298,.031,5,20)
const colors=[0xc43530,0x23546e,0xedece4,0x46525b,0x5a92a4]
function bus(p:Parts){
 p.box(0xe4dfcd,0,1.57,0,2.5,2.52,10)
 p.box(0x006e76,0,.887,0,2.53,1.08,10.05)
 p.put(cube,glazing,glass,0,2,0,2.57,1.27,10.09)
 p.box(0xbdcace,0,2.97,0,2,.36,5)
 for(const k of [-1,1]){
   for(const j of [-1,1]){
     p.rod(tire,1.2*k,.5,j*3.1,1,.22,1,0,0,Math.PI/2)
     p.rod(chrome,1.32*k,.5,j*3.1,.54,.08,.54,0,0,Math.PI/2)
   }
   for(let j=-4;j<=4;j++)p.box(0x99a9b0,k*1.3,1.97,j*1.1,.061,1.29,.061)
   p.box(gold,k*1.27,.99,0,.036,.093,10)
   p.put(cube,glow,warm,k*.86,.864,5.04,.59,.19,.09)
 }
}
const gold=0xf2ab28,warm=0xffe6a3
function bicycle(p:Parts,position:number){
 for(const k of [-1,1]){
   p.put(rim,matte,tire,0,.33,k*.55,1,1,1,0,Math.PI/2)
   p.rod(chrome,0,.33,k*.55,.094,.1,.094,0,0,Math.PI/2)
   for(let j=0;j<4;j++)p.box(chrome,0,.33,k*.55,.015,.59,.012,position/.33+j*.785)
   p.rod(gold,0,.467,k*.276,.049,.65,.049,k*1.03)
   p.rod(0x204b67,k*.14,.671,-.04,.17,.479,.178,-.61)
   p.rod(tire,k*.14,.385,.082,.135,.35,.135,.24)
   p.ellipse(0xebe4d9,k*.14,.235,.13,.159,.098,.25)
   p.rod(0x447470,k*.195,1.206,.263,.12,.479,.126,2.08)
 }
 p.rod(gold,0,.74,.485,.053,.85,.053,-.16)
 p.rod(gold,0,.68,-.168,.062,.56,.062,-.24)
 p.box(tire,0,1.095,.481,.7,.045,.045)
 p.box(tire,0,.898,-.164,.229,.074,.319)
 p.ellipse(0x376d73,0,1.157,-.023,.423,.712,.308,.32)
 p.ellipse(0xd09772,0,1.555,.147,.245,.31,.26)
 p.ellipse(gold,0,1.651,.131,.299,.179,.346)
 p.box(gold,0,1.109,-.571,.635,.503,.49)
 p.box(tire,0,1.331,-.571,.65,.054,.525)
}
export function traffic(p:Parts,shade:T.Material,g:Run){
 for(const c of crossings){
   const delta=g.distance-c.s
   if(delta< -81||delta>14)continue
   const o=g.obstacles.find(o=>o.s===c.s)!
   const q=at(c.s),phase=crossingPhase(delta)
   p.frame(q.x,q.z,q.a)
   for(const k of [-1,1])for(const l of [-1,1]){
     for(const [i,light] of (['stop','wait','walk'] as const).entries()){
       const color=light===phase?[0xff3d27,0xffb716,0x25ff92][i]:0x1b2b30
       p.put(cube,glow,color,k*4.55,3.86-i*.42,l*6.82-.25,.265,.279,.059)
     }
   }
   // The collision test, guide and vehicle all sample the same longitudinal clock.
   const pose=(x:number,z:number,side:number,length:number)=>{
     const v=at(c.s+z,x)
     p.frame(v.x,v.z,q.a-side*Math.PI/2)
     p.put(flat,shade,0xffffff,0,.017,0,length>3?3.2:1.55,length,1,-Math.PI/2)
   }
   const position=obstacleX(o,g.distance)
   pose(position,0,o.lane,c.kind==='taxi'?5.59:2.55)
   if(c.kind==='bike')bicycle(p,position*o.lane)
   else automobile(p,c.s===64?0x2a938e:0xe9a528,true,-position*o.lane)
   // Crossing traffic clears the zebra before the pedestrian signal. The
   // following row waits outside the crossing, including the front bumper.
   for(const k of [-1,1]){
     const travel=(delta+36)*.94
     const x=-k*travel
     if(Math.abs(x)<56){
       const coach=c.s===198?k<0:k>0
       pose(x,k*3.33,k,coach?12:5.7)
       if(coach)bus(p)
       else automobile(p,colors[c.s%5],false,travel)
     }
     const d=Math.max(0,-delta-22)
     for(let j=0;j<3;j++){
       const start=k*(9.15+j*6.31+Math.min(49,.03*d*d))
       pose(start,k*3.33,k,5.66)
       automobile(p,colors[(c.s+k+j)%5],false,-start*k)
     }
   }
 }
}
