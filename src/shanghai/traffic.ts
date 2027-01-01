import {passengerDoor,deliveryTruck,platform} from './streetEvents'
import {garage} from './shops'
import {queue,parkingExit,trafficPattern} from './mobility'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {lights} from './urban'
import {automobile,glazing} from './vehicles'
import * as T from 'three'
import {at,crossings} from './avenue'
import {junctionPose,obstacleX,reversing,type Run} from './course'
import {cube,flat,glow,matte,Parts} from './geometry'

const glass=0x203546,tire=0x1d2128,chrome=0xbbc5c6
const colors=[0xc43530,0x23546e,0xedece4,0x46525b,0x5a92a4]
const coachPanel=new RoundedBoxGeometry(1,1,1,1,.085)
function bus(p:Parts){
 p.put(coachPanel,matte,0xe4dfcd,0,1.57,0,2.5,2.52,10)
 p.box(0x006e76,0,.887,0,2.53,1.08,10.05)
 p.put(coachPanel,glazing,glass,0,2,0,2.57,1.27,10.09)
 p.box(0xbdcace,0,2.97,0,2,.36,5)
 for(const k of [-1,1]){
   for(const j of [-1,1]){
     p.rod(tire,1.2*k,.5,j*3.1,1,.22,1,0,0,Math.PI/2)
     p.rod(chrome,1.32*k,.5,j*3.1,.54,.08,.54,0,0,Math.PI/2)
   }
   for(let j=-4;j<=4;j++)p.box(0x202a32,k*1.291,1.97,j*1.071,.029,1.29,.095)
   p.box(0x95afb2,k*1.288,2.391,0,.021,.036,8.48)
   if(k===1)for(const d of [-.54,3.98]){
     p.box(tire,k*1.295,1.453,d,.047,2.23,1.24)
     for(const j of [-1,1])p.put(cube,glazing,glass,k*1.322,1.511,d+.296*j,.023,1.91,.488)
   }
   for(let j=0;j<5;j++)p.box(0x003e4a,k*1.273,.556+j*.068,-4.257,.024,.041,1.003)
   p.box(tire,k*1.309,2.32,4.676,.212,.43,.173)
   p.box(gold,k*1.27,.99,0,.036,.093,10)
   p.put(cube,glow,warm,k*.86,.864,5.04,.59,.19,.09)
 }
}
const gold=0xf2ab28,warm=0xffe6a3
export function traffic(p:Parts,shade:T.Material,g:Run){
 const deltaGarage=g.distance-garage.s
 if(deltaGarage> -73&&deltaGarage<11&&!g.obstacles.some(o=>o.scene==='garage')){
   const car=parkingExit(deltaGarage,g.seed),q=at(garage.s,car.x)
   p.frame(q.x,q.z,q.a-Math.PI/2)
   p.put(flat,shade,0xffffff,0,.038,0,3.09,5.61,1,-Math.PI/2)
   automobile(p,colors[(g.seed+2)%colors.length],false,car.travel,
     {braking:car.braking,indicator:Math.sin(g.time*7.9)>0?1:0})
 }
 for(const o of g.obstacles){
   if(o.evening)continue
   if(g.distance<o.s-67||g.distance>o.s+(o.kind==='scooter'?26:12))continue
   if(o.scene==='bus'||o.scene==='metro'){
     if(o.scene==='bus'){
       const side=-1,q=at(o.s+1,5.63*side)
       p.frame(q.x,q.z,q.a)
       p.put(flat,shade,0xffffff,0,.026,0,3.54,11.38,1,-Math.PI/2)
       bus(p)
     }
     platform(p,o,g.distance)
   }
   if(o.scene==='tailgate'){
     const q=at(o.s,5.25)
     p.frame(q.x,q.z,q.a+Math.PI/2)
     deliveryTruck(p,true,Math.sin(g.time*8)>0)
     continue
   }
   if(o.scene==='trolley'){
     const side=g.seed%2?-1:1
     const q=at(o.s+3.68,4.63*side)
     p.frame(q.x,q.z,q.a)
     p.put(flat,shade,0xffffff,0,.022,0,3.54,6.12,1,-Math.PI/2)
     deliveryTruck(p,true,Math.sin(g.time*7.8)>0,true)
   }
   if(o.kind==='scooter'){
     // Leave a gap between parked vehicles at the courier's actual merge.
     for(const k of [-1,1]){
       const q=at(o.s+9.4+k*5.6,4.14*o.lane)
       p.frame(q.x,q.z,q.a+Math.PI)
       p.put(flat,shade,0xffffff,0,.022,0,3.31,5.71,1,-Math.PI/2)
       automobile(p,k===1?0x46525b:0xedece4,false,0)
     }
   }
   if(o.kind!=='car')continue
   const car=reversing(o,g.distance,g.seed)
   const q=at(o.s+car.z,car.x)
   p.frame(q.x,q.z,q.a+car.yaw)
   p.put(flat,shade,0xffffff,0,.022,0,3.47,6.12,1,-Math.PI/2)
   const flash=Math.sin(g.time*9.3)>0
   if(o.scene==='door'){passengerDoor(p,o,g.distance,flash);continue}
   if(o.scene==='lorry'){deliveryTruck(p,car.braking,flash);continue}
   const paint=[0xedece4,0x23546e,0x46525b,0x963639][(g.seed+Number(o.s>300))%4]
   automobile(p,paint,false,o.scene==='garage'?car.x:car.z,{reverse:true,braking:car.braking,indicator:Math.sin(g.time*9.3)>0?car.side:0})
 }
 for(const c of crossings){
   const delta=g.distance-c.s
   if(delta< -81||delta>14)continue
   const o=g.obstacles.find(o=>o.s===c.s)!
   const q=at(c.s)
   p.frame(q.x,q.z,q.a)
   lights(p,delta,o.lane)
   // The collision test, guide and vehicle all sample the same longitudinal clock.
   const pose=(x:number,z:number,side:number,length:number)=>{
     const v=at(c.s+z,x)
     p.frame(v.x,v.z,q.a-side*Math.PI/2)
     p.put(flat,shade,0xffffff,0,.017,0,length>3?3.2:1.55,length,1,-Math.PI/2)
   }
   if(c.kind==='taxi'){
     const position=obstacleX(o,g.distance)
     if(Math.abs(position)<50){
       const turn=o.turn?junctionPose(o,g.distance):undefined
       if(turn){
         const q=at(c.s+turn.z,turn.x)
         p.frame(q.x,q.z,q.a+turn.yaw)
         p.put(flat,shade,0xffffff,0,.017,0,3.2,5.59,1,-Math.PI/2)
       }else pose(position,0,o.lane,5.59)
       automobile(p,c.s===64?0x2a938e:0xe9a528,true,turn?.travel??-position*o.lane,{
         braking:turn?turn.braking:delta>=-18&&delta<4,
         steering:turn?.angle?o.lane*.39:0,indicator:turn&&Math.sin(g.time*8)>0?o.lane:0})
     }
   }
   // Crossing traffic clears the zebra before the pedestrian signal. The
   // following row waits outside the crossing, including the front bumper.
   for(const k of [-1,1]){
     const flow=trafficPattern(c.s,k,g.seed)
     const travel=(delta+flow.lead)*.94
     const x=-k*travel
     if(Math.abs(x)<56){
       const coach=flow.coach
       pose(x,k*3.33,k,coach?12:5.7)
       if(coach)bus(p)
       else automobile(p,colors[flow.paint],false,travel)
     }
     for(let j=0;j<flow.rows;j++){
       const car=queue(delta,j,k)
       if(Math.abs(car.x)>50)continue
       pose(car.x,k*3.33,k,5.66)
       automobile(p,colors[(flow.paint+1+j)%5],false,car.travel,{braking:car.braking})
     }
   }
 }
}
