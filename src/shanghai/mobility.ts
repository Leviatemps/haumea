import {cycleTravel,junctionPose,obstacleX,smooth,type Hazard} from './course'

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

// The merge is on the free side, after through traffic has cleared.
// Follow the centre of the side street rather than drifting across it.
export function overtake(s:number,side:number,seed:number){
 const rate=1.61+.059*(seed%4)
 const travel=(s-49)*rate
 const arc=Math.max(0,Math.min(Math.PI/2,travel/4))
 return {x:side*(3.75+4*(1-Math.cos(arc))+Math.max(0,travel-2*Math.PI)),
   z:60+Math.min(travel,0)+4*Math.sin(arc),yaw:side*arc,travel,pedal:0,stopped:0,
   lean:side*.193*Math.sin(arc*2),look:side*.51*smooth(travel,-5,0)*(1-smooth(travel,2,7))}
}
// A second courier filters past the stationary queue in the curbside
// strip, yielding short of the near edge of the zebra.
export function filterLane(delta:number,side:number,seed:number){
 const wait=seed%3*1.3,stop=-8+wait
 const left=Math.max(0,stop-delta),pull=Math.max(0,delta-6-wait)
 const travel=-.51*(left<14?left*left/28:left-7)+.032*pull*pull
 const angle=.29*smooth(delta,-46,-26)
 return {x:side*(5.49-travel),z:side*(4.75+angle),yaw:-side*Math.PI/2,
   travel,pedal:0,stopped:smooth(delta,stop-5,stop)*(1-smooth(pull,0,6)),
   lean:0,look:side*.52*smooth(delta,-19,-10)*(1-smooth(delta,1,6))}
}
export function parkingExit(delta:number,seed:number){
 const wait=seed%4*2
 const progress=.68*smooth(delta,-65+wait,-30)+.32*smooth(delta,-26+wait,-7)
 return {x:11.92-6.41*progress,travel:6.41*progress,braking:delta>=-10||delta>=-33&&delta< -26+wait}
}
export function trafficPattern(junction:number,side:number,seed:number){
 const mix=(junction*73+seed*179+side*41)>>>0
 return {lead:36+mix%6,coach:mix%5===1,rows:2+(mix%3===0?1:0),paint:(mix>>2)%5}
}

export function riding(o:Hazard,s:number){
 const delta=s-o.s,bike=o.kind==='bike',side=o.lane
 const x=obstacleX(o,s)
 if(o.evening==='bikeLane'){
   const travel=delta*.22
   return {x,z:o.s-travel,yaw:Math.PI-Math.atan2(.01738*Math.cos(delta*.079),.22),
     travel,pedal:travel*1.78,stopped:0,lean:.04*Math.sin(delta*.079),look:0}
 }
 if(o.kind==='cycle'){
   const travel=cycleTravel(delta)
   const slope=.03672*Math.cos(delta*.102)
   return {x,z:o.s+travel,yaw:Math.atan2(slope,.16+.21*(1-smooth(delta,-22,-4))),travel,pedal:travel*1.46,stopped:0,
     lean:-.073*Math.sin(delta*.102),look:.58*smooth(delta,-16,-7)*(1-smooth(delta,-4,4))}
 }
 if(o.express){
   const f=junctionPose(o,s)
   const stopped=smooth(delta,-8,-4)*(1-smooth(delta,4,9))
   return {x,z:o.s+f.z,yaw:f.yaw,travel:f.travel,pedal:0,stopped,
     lean:side*.19*Math.sin(f.angle*2)*(1-stopped),look:side*.54*smooth(delta,-21,-14)*(1-smooth(delta,-5,1))}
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
