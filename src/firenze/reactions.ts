import {ease} from './course'
import type {Wildlife} from './wildlife'

// Stable individual choices. Never roll dice on a render frame.
function choice(i:number,salt:number){
 let n=Math.imul(i^salt,0x7feb352d)
 n=Math.imul(n^(n>>>16),0x846ca68b)
 return ((n^(n>>>16))>>>0)/4294967296
}

export function passer(id:number,seconds:number,dx:number){
 const kind=choice(id,101)
 const close=1-ease(Math.abs(dx),1.22,2.52)
 const notice=.58+.31*choice(id,43)
 const look=kind<.24?0:close*ease(seconds,notice,.18)*(1-ease(seconds,-.09,-.51))
 const hurry=kind>.66
 const step=hurry?close*ease(seconds,notice-.04,.065)*(1-ease(seconds,-.12,-.64)):0
 const startle=kind>=.46&&kind<=.66?look*(1-ease(seconds,.16,.43)):0
 return {look,step,startle}
}

// Both sides of a transaction share the seller's position and phase.
// The handover is complete before the pair can interrupt one another.
export function counterReaction(id:number,seconds:number,dx:number){
 const react=choice(id,57)
 const near=1-ease(Math.abs(dx),2.52,3.54)
 const attention=react<.38?0:near*ease(seconds,.65,.15)*(1-ease(seconds,-.07,-.52))
 const guard=attention*ease(seconds,.49,.055)
 return {attention,guard}
}

export function dogRun(group:Wildlife[number],distance:number,speed:number,dx:number){
 const {manner,angle}=group
 const lead=distance/speed
 const interested=manner<.57
 const chase=interested?ease(lead,.55,-.81):0
 const turn=interested?ease(lead,.74,.18):0
 const gait=4*chase*(1-chase)
 const run=chase*(3.92+angle*1.15)
 const look=ease(lead,1.05,.44)*(1-ease(lead,-.08,-.63))
 const bark=interested&&manner>.16&&Math.abs(dx)<4.35&&lead<.49&&lead>.19
 const jaw=bark?Math.sin(Math.PI*(.49-lead)/.3)**2:0
 return {run,turn,gait,look,bark,jaw}
}

export function flightLine(p:Wildlife[number]['members'][number],direction:number){
 // Separate fliers sharing a launch point. The occasional bird peels
 // backwards, away from the road, instead of always leading the runner.
 const theta=p.phase+direction*.51
 const forward=1.28+3.46*Math.cos(theta)
 const across=p.reach*(.8+.28*Math.sin(theta))
 const turn=Math.sin(theta*2.7)*1.48
 return {forward,across,turn}
}

export function horseLook(seed:number,seconds:number,dx:number){
 const disposition=choice(seed,812)
 const notice=ease(seconds,1.18,.36)*(1-ease(seconds,.03,-.27))
 const near=1-ease(Math.abs(dx),2,7)
 const attention=notice*near
 const turn=disposition<.26?0:(.18+.32*disposition)*attention
 const lift=attention*(.045+.113*choice(seed,84))
 const ear=attention*(.18+.58*choice(seed,23))
 return {turn,lift,ear}
}
