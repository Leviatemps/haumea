import {boarding,leaving,carCenter,doors,station,stationEnd} from './metroPath'
import {random} from './materials'

// Both the furniture and the passenger manifest use these carriage coordinates.
export const trainStart=station+80,trainEnd=station+320
export function closedDoor(s:number){
 const bay=(s-trainStart-2)%24
 return bay===4||bay===16
}
export const cushion=(i:number)=>-1.63+i*.65
export type Journey='read'|'rest'|'scroll'|'talk'|'ride'|'standPhone'|'stand'|'wait'|'walk'|'check'
type Passenger={s:number,x:number,journey:Journey,heading:number,speed:number,phase:number,partner:number,meeting:number}
export function manifest(seed:number){
 const r=random(31703+seed*9781),list:Passenger[]=[]
 const add=(s:number,x:number,journey:Journey,heading:number,speed=0,partner=0,phase=r()*6.28,meeting=s)=>{
   list.push({s,x,journey,heading,speed,phase,partner,meeting})
 }
 // Neighbours share a conversation clock but face each other. Leave occasional
 // runs of seats vacant and keep the first cushion clear of the vertical pole.
 for(let bay=boarding+8;bay<=leaving-8;bay+=4)for(const side of [-1,1]){
   const facing=-side*Math.PI/2
   if(closedDoor(bay)){
     const n=r()<.17?0:r()<.46?1:2
     for(let i=0;i<n;i++){
       const z=n===2?(i?1:-1)*(.51+r()*.41):r()*1.7-.85
       add(bay+z,carCenter+side*(1.59+r()*.091),r()<.37?'standPhone':'stand',facing+(r()-.5)*1.95)
     }
     continue
   }
   const x=carCenter+side*1.745,occupancy=.29+.5*r()
   for(let i=1;i<=5;i++){
     if(r()>occupancy)continue
     const s=bay+cushion(i)
     if(i<5&&r()<.23){
       const phase=r()*6.28
       add(s,x,'talk',facing+side*.24,0,1,phase,s)
       add(bay+cushion(++i),x,'talk',facing-side*.24,0,-1,phase,s)
     }else{
       const u=r()
       add(s,x,u<.31?'scroll':u<.48?'read':u<.64?'rest':'ride',facing+(r()-.5)*.29)
     }
   }
 }
 // Separate the moving stream from waiting groups along the station wall.
 // No pedestrians in the path of a fare gate, a column or the exit shutter.
 for(let block=station+44;block<stationEnd-50;block+=24){
   const end=Math.min(block+22,stationEnd-47)
   for(let s=block+1.6+r()*2;s<end-1.4;s+=1.38+r()*3.53){
     const x=-4.05+r()*.17
     if(r()<.32){
       const phase=r()*6.28
       add(s,x,'talk',.24,0,1,phase,s)
       add(s+1.04,x+.04,'talk',Math.PI-.21,0,-1,phase,s)
       s+=1.04
     }else{
       const u=r()
       add(s,x,u<.34?'scroll':u<.56?'check':'wait',u<.34?1.8:1.04+1.39*r())
     }
   }
   const direction=r()<.55?Math.PI:0
   for(let s=block+5+r()*2;s<end-3.5;s+=6.5+r()*3.4){
     add(s,-3.02,'walk',direction,.88+r()*.63)
   }
 }
 // Small, intermittent queues at the closed doors on the platform side.
 for(let bay=trainStart+6;bay<trainEnd;bay+=12){
   if((bay>boarding-18&&bay<leaving+18)||r()<.21)continue
   const count=1+Math.floor(r()*3)
   for(let j=0;j<count;j++){
     add(bay+(j-1)*1.12,2.67+r()*.09,r()<.43?'scroll':'check',1.31+r()*.47)
   }
 }
 // The runner may still be turning as the first bench comes into view.
 // Keep the entire left vestibule clear at both ends, including companions.
 return list.filter(a=>a.x<3||a.x>carCenter||doors.every(d=>Math.abs(a.s-d)>10))
}

// Avoid skinning crowds behind the opaque train wall. Keep a margin at
// both ends of each open doorway for oblique camera views.
export function visiblePassenger(x:number,s:number,eyeX:number,eyeZ:number){
 const wall=carCenter-2.125
 if((x-wall)*(eyeX-wall)>=0)return true
 const z=eyeZ+(s-eyeZ)*(wall-eyeX)/(x-eyeX)
 return doors.some(d=>Math.abs(z-d)<8.6)
}
