import {obstacleX,smooth,type Hazard} from './course'

// One clock in travelled metres, including during a replay or a slow frame.
// A convoy stops in sequence. The approach is linear until the brake zone.
export function queue(delta:number,row:number,side:number){
 const stop=-21+row*3.1+(side===1?1.2:0)
 const left=Math.max(0,stop-delta)
 const ramp=15+row*.7
 const departure=Math.max(0,delta-5-row*3.4-(side===1?.7:0))
 const distance=.91*(left<ramp?.5*left*left/ramp:left-ramp*.5)-.017*departure*departure
 return {x:side*(9.15+row*6.31+distance),travel:-distance,braking:left<ramp&&!departure}
}

export function riding(o:Hazard,s:number){
 const delta=s-o.s,bike=o.kind==='bike',side=o.lane
 const x=obstacleX(o,s)
 if(o.kind==='cycle'){
   const travel=.31*delta
   const slope=.03672*Math.cos(delta*.102)
   return {x,z:o.s+travel,yaw:Math.atan2(slope,.31),travel,pedal:travel*1.46,stopped:0,
     lean:-.073*Math.sin(delta*.102),look:.58*smooth(delta,-16,-7)*(1-smooth(delta,-4,4))}
 }
 if(bike){
   const travel=1.98-side*x
   const stopped=smooth(delta,-8,-4)*(1-smooth(delta,4,9))
   // Coast into the stop with the near pedal down before taking the foot off.
   const free=Math.max(0,-travel-.8)
   const rolling=free<2?-free*free*.25:1-free
   const pedal=(side===1?0:Math.PI)+1.15*(rolling+(travel>0?travel:0))
   return {x,z:o.s,yaw:-side*Math.PI/2,travel,pedal,stopped,
     lean:-side*.038*stopped,look:-side*.72*smooth(delta,-15,-6)*(1-smooth(delta,-1,5))}
 }
 // The scooter faces the player. Follow the tangent of the lane change,
 // looking into the turn before the front wheel enters it.
 const ahead=Math.max(0,-delta-30)
 const travel=.4*(delta+ahead-6*Math.tanh(ahead/6))
 const slope=(obstacleX(o,s+.01)-obstacleX(o,s-.01))*50
 const lean=side*.128*(Math.sin(Math.PI*smooth(delta,-34,-23))-.74*Math.sin(Math.PI*smooth(delta,-24,-14)))
 return {x,z:o.s-travel,yaw:Math.PI-Math.atan2(slope,.4),travel,pedal:0,stopped:0,
   lean,look:side*.34*Math.sin(Math.PI*smooth(delta,-34,-16))}
}

export function pedalFoot(angle:number,k:number,ground:number){
 const z=.158*k*Math.sin(angle),y=.332+.158*k*Math.cos(angle)
 return {y,z,ankleY:y+.094+ground*(.091-y-.094),ankleZ:z-.065-ground*.105,
   x:k*(.151+.102*ground)}
}
