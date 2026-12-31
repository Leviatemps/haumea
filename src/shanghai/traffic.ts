import {lights} from './urban'
import {automobile,glazing} from './vehicles'
import * as T from 'three'
import {at,crossings} from './avenue'
import {obstacleX,reversing,type Run} from './course'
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
 for(const o of g.obstacles){
   if(o.kind!=='car'||g.distance<o.s-67||g.distance>o.s+10)continue
   const car=reversing(o,g.distance,g.seed)
   const q=at(o.s+car.z,car.x)
   p.frame(q.x,q.z,q.a+car.yaw)
   p.put(flat,shade,0xffffff,0,.022,0,3.47,6.12,1,-Math.PI/2)
   const paint=[0xedece4,0x23546e,0x46525b,0x963639][(g.seed+Number(o.s>300))%4]
   automobile(p,paint,false,car.z)
   // The tailgate is tapered. Stand the lenses just proud of the
   // panels, wrapping them around the rear corners of the body.
   const brake=car.braking?0xff3222:0x9c131e
   p.box(0x20232b,0,.705,-2.324,1.298,.122,.034)
   p.put(cube,glow,brake,0,.72,-2.345,1.27,.027,.014)
   p.box(0x242832,0,.316,-2.294,1.41,.107,.079)
   p.box(0x8d969b,0,.318,-2.338,1.14,.017,.007)
   p.box(0xbfc6c3,0,.683,-2.351,.088,.052,.016)
   for(const k of [-1,1]){
     const a=-k*.48
     p.box(0x23252b,k*.707,.702,-2.282,.428,.14,.074,0,a)
     p.put(cube,glow,brake,k*.708,.715,-2.331,.397,.056,.021,0,a)
     p.put(cube,glow,car.braking?0x9ca6a6:0xfff9db,k*.49,.589,-2.33,.113,.034,.022)
     if(k===car.side&&Math.sin(g.time*9.3)>0)
       p.put(cube,glow,0xffac20,k*.825,.662,-2.264,.144,.036,.043,0,a)
   }
 }
 for(const c of crossings){
   const delta=g.distance-c.s
   if(delta< -81||delta>14)continue
   const o=g.obstacles.find(o=>o.s===c.s)!
   const q=at(c.s)
   p.frame(q.x,q.z,q.a)
   lights(p,delta)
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
