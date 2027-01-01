import {entry} from './avenue'
// The distance counter records running only. The flight crosses the river
// without charging the player any metres, points or health.
export const bund=entry+584,river=420,duration=18
export function ease(t:number,from:number,to:number){
 const u=Math.max(0,Math.min(1,(t-from)/(to-from)))
 return u*u*(3-2*u)
}
export function aircraft(t:number){
 const lift=ease(t,3.05,7.8)-ease(t,10.5,15)
 const progress=ease(t,4.4,13.7)
 const door=ease(t,.05,.79)-ease(t,2.31,2.99)+ease(t,15.03,15.67)-ease(t,17.2,17.96)
 return {door,lift,progress,forward:4+(river-8)*progress,altitude:lift*49,
   bank:.088*lift*Math.sin(progress*Math.PI*2),pitch:lift*(.119-.23*progress)}
}
export function passenger(t:number){
 const inside=ease(t,1.35,2.26)-ease(t,15.66,16.53)
 const walk=ease(t,0,1.62)+ease(t,16.33,duration)
 return {x:.26*walk*(2-walk)+inside*1.25,z:walk*4,
   step:.48*inside+.105*(Math.sin(Math.PI*inside)**2),
   turn:1.55*(ease(t,.97,1.59)-2*ease(t,2.4,3)+ease(t,16.36,17)),
   hidden:t>=2.29&&t<15.62}
}
