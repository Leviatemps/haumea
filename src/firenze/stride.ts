import {ease} from './course'

// Path in metres, including its sign for pedestrians walking toward the
// camera. During support the shoe travels back at the exact ground speed.
// A smooth return with a toe-off and a heel strike closes the cycle.
export function footfall(cycle:number,length:number,amount:number,side:number){
 const phase=cycle+(side===1?.5:0)
 const u=phase-Math.floor(phase)
 const swing=Math.max(0,(u-.6)/.4)
 const sweep=.3-u+ease(swing,0,1)
 const lift=Math.sin(swing*Math.PI)**2
 return {
   z:sweep*length*amount+side*.046*(1-amount),
   lift:amount*(.117*lift+.034*Math.sin(swing*Math.PI)),
   pitch:amount*(.46*Math.sin(swing*Math.PI*2)*Math.sin(swing*Math.PI)+.14*lift)
 }
}

// Two equal length bones meet at the forward solution of the knee.
export function knee(height:number,ankleY:number,z:number){
 const dy=height-ankleY
 const span=Math.hypot(dy,z)
 const bend=Math.sqrt(Math.max(0,.438**2-.25*span*span))/span
 return {y:(height+ankleY)*.5+z*bend,z:z*.5+dy*bend}
}
