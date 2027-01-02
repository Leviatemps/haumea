import type {Hazard,Run} from './course'

export const pickup=4500,dropoff=4900
export const driving=(s:number)=>s>=pickup&&s<dropoff
const clamp=(x:number)=>Math.max(0,Math.min(x,1))
function ease(s:number,a:number,b:number){
 const u=clamp((s-a)/(b-a))
 return u*u*(3-2*u)
}
export function approachBike(s:number){
 return s>=pickup-20&&s<pickup+5||s>=dropoff-14&&s<dropoff+8
}
export function throttle(s:number,brake:number){
 const cruise=ease(s,pickup+3,pickup+62)*(1-ease(s,dropoff-45,dropoff))
 // Ease into the moving pickup and unload the suspension before stepping off.
 const transfer=ease(s,pickup-18,pickup-2)*(1-ease(s,pickup+1,pickup+19))+
   ease(s,dropoff-22,dropoff)*(1-ease(s,dropoff,dropoff+18))
 return (1+.25*cruise-.48*transfer)*(1-.39*brake)
}
export function saddle(s:number){
 return ease(s,pickup-8,pickup+3)*(1-ease(s,dropoff-3,dropoff+8))
}
export function scooterMotion(g:Run,turn:number){
 const s=g.distance,load=saddle(s),lean=load*Math.max(-.35,Math.min(.35,turn*.98+g.sideLoad*.228))
 // The scooter rolls away from its stand, then coasts into the parking bay.
 // Match the rider's forward speed and tangent at both ends.
 const ahead=Math.max(0,pickup-s),after=Math.max(0,s-dropoff)
 const approach=Math.min(ahead,5),exit=Math.min(after,20)
 const station=s+ahead-approach*(1-approach/10)-after+exit*(1-exit/40)
 const x=g.x*load+.52*ease(ahead,0,9)+3.62*ease(after,0,14)
 return {load,lean,x,station,yaw:load*g.sideLoad*.164-.051*ease(ahead,0,8)+.39*Math.sin(Math.PI*clamp(after/14)),
   brake:g.braking,travel:station-pickup}
}
export const motorEvent=(o:Hazard)=>o.evening==='merge'||o.evening==='chicane'||o.evening==='convoy'||o.evening==='works'
// o.lane is the clear lane. Vehicles travel in the same direction, with
// lateral movement complete before contact. Distances include both tires.
export function trafficPose(o:Hazard,s:number,k:number){
 const d=s-o.s
 const cones=o.evening==='works'||o.evening==='chicane'&&k!==0
 const speed=cones?0:o.evening==='convoy'?.37:o.evening==='merge'?.24:.12
 const shift=o.evening==='merge'&&k!==0?k*(1-ease(d,-48,-15)):0
 // Leave clearance between mirrors. A following vehicle trails the lead
 // car slightly, with both bodies inside the same avoidance window.
 const stagger=cones?0:o.evening==='convoy'?k*.96:k===0?0:1.13
 const z=o.s+d*speed+stagger
 return {x:cones?k*1.94:k*2.35+shift*.52,z,yaw:-shift*.054,cones,travel:d*speed}
}
export function trafficContact(o:Hazard,s:number,x:number){
 for(let k=-1;k<=1;k++){
   if(k===o.lane)continue
   const v=trafficPose(o,s,k)
   if(Math.abs(s-v.z)<(v.cones?1.32:3.17)&&Math.abs(v.x-x)<(v.cones?1.19:1.36))return true
 }
 return false
}
