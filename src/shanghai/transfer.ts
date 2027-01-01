import {entry} from './avenue'
// The counter only measures running. The two landings share a local frame.
export const bund=entry+584,river=420,duration=22
export const takeoff=3.55,touchdown=duration-takeoff
export const doorTravel=.69,doorLatch=2.69
export function ease(t:number,from:number,to:number){
 const u=Math.max(0,Math.min(1,(t-from)/(to-from)))
 return u*u*(3-2*u)
}
function glide(t:number,start:number,end:number){
 const u=Math.min(1,Math.max(0,(t-start)/(end-start)))
 return u*u*u*(10+u*(-15+6*u))
}
// Symmetric approach. Stop the forward motion before the last metre of descent.
// Follow the tangent of a shallow arc, rolling into and out of the turn.
export function aircraft(t:number){
 const phase=Math.min(t,duration-t)
 const progress=glide(t,takeoff+.92,touchdown-.92)
 const door=ease(phase,.1,.1+doorTravel)-ease(phase,doorLatch,doorLatch+doorTravel)
 const lift=glide(phase,takeoff,takeoff+5.88)
 const float=ease(phase,takeoff+.4,takeoff+2.55)
 const climb=ease(phase,takeoff,takeoff+1.6)
 const altitude=lift*30+climb*2+float*(.21*Math.sin(t*1.76)+.09*Math.sin(t*2.8))
 const arc=2*Math.PI*progress
 const lateral=7*(1-Math.cos(arc))
 const yaw=Math.atan(14*Math.PI*Math.sin(arc)/(river-8))
 const bank=-.13*Math.cos(arc)*lift+.012*float*Math.sin(2.4*t)
 const pitch=.196*float*(1-2*ease(progress,.19,.81))+.008*float*Math.sin(t*3.1)
 const ground=1-ease(altitude,0,9)
 const settle=Math.max(0,t-touchdown)
 const compression=.026*ground+.04*Math.sin(12*settle)*Math.exp(-5*settle)
 return {door,lift,progress,forward:4+(river-8)*progress,altitude,lateral,yaw,bank,pitch,
   ground,compression}
}
// Approach the port side, plant one shoe on the step, then duck under
// the door frame. Reverse the foot sequence when leaving the aircraft.
export function passenger(t:number){
 const exit=t>duration/2,u=exit?duration-t:t
 const walk=Math.min(1,Math.max(0,u/1.53))
 const z=4*walk*(1.55-.1*walk-.45*walk*walk)
 const step=ease(u,1.43,1.92),board=ease(u,1.92,2.48)
 const x=.025*ease(u,0,1.34)+.347*step+.772*board
 const turn=(exit?-1:1)*Math.PI*.5*ease(u,.94,1.55)
 const crouch=ease(u,1.2,1.84)
 const reach=ease(u,1.16,1.66)*(1-ease(u,2.07,2.51))
 return {x,z:exit?river-z:z,step:.314*step+.362*board,
   turn,crouch,reach,exit,u,hidden:u>=doorLatch+doorTravel}
}

export function flightMix(s:number,t:number){
 if(s<=bund-78||s>=bund+53)return {level:0,rate:.956,pan:0,wind:0,city:1}
 const f=aircraft(t)
 const level=ease(s,bund-78,bund-6)*(1-ease(s,bund+2,bund+53))
 const travel=Math.sin(Math.PI*f.progress)
 const pan=.26*(1-ease(s,bund-14,bund))+.11*Math.sin(2*Math.PI*f.progress)+
   .24*ease(s,bund,bund+8)
 const load=ease(t,2.32,4.69)-ease(t,touchdown-.22,touchdown+.68)
 return {level:level*(.43+.094*load+.056*f.ground-.059*travel),
   rate:.956+.047*load+.014*Math.sin(2*Math.PI*f.progress),
   pan,wind:level*(.11*f.ground+.28*travel),city:1-.77*level}
}
