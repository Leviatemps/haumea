import {random} from './materials'
import {units,table,type Unit} from './shops'

// A second seed keeps building age independent of the street layout and cast.
export function frontage(u:Unit){
 const r=random(Math.imul(725939,u.id+67))
 const age=r()*(u.s>139&&u.s<311?1:u.s>311?.55:.78)
 return {age,poster:r()<.046+age*.18?Math.floor(r()*4):-1,side:r()<.5?-1:1,
   height:1.32+r()*.63,crack:r()<.13+age*.42?Math.floor(r()*5):-1}
}

// Keep parked cycles on the fixed pane opposite the entrance. Leave space
// for the stall, the service hatch, window shoppers and scooter deliveries.
const racks=new Map([[7,1],[12,2],[103,1],[201,1],[204,2],[300,1],[305,1],[308,2],[317,1],[402,1],[501,2],
 [510,1],[601,1],[608,2],[703,1],[708,2],[801,1],[806,1],[901,1]])
export const bicycles=units.flatMap(u=>{
 const n=racks.get(u.id)
 if(!n||table(u)||u.kind<=2)return []
 const r=random(93893*u.id)
 return Array.from({length:n},(_,i)=>({
   unit:u,id:u.id,s:u.s-Math.sign(u.offset)*((n===1?.96+r()*1.62:.77+i*2.08)),
   x:u.side*(7.58+r()*.39),yaw:(r()<.5?Math.PI:0)+(r()-.5)*.81,
   color:[0xe6b328,0x235975,0x378987,0xa4482b,0x484742][Math.floor(r()*5)],
   basket:r()<.48,crank:r()*Math.PI
 })).filter(b=>Math.abs(b.s-u.s)+.9<u.width*.5)
})

export function fallenLeaves(s:number,x:number,id:number){
 const r=random(Math.imul(961321,id+3))
 const n=r()<.27?0:3+Math.floor(r()*10)
 return Array.from({length:n},()=>({
   x:Math.sign(x)*(Math.abs(x)-.92-r()*1.48),s:s+(r()-.5)*3.1,
   size:.086+r()*.09,angle:r()*Math.PI*2,
   drift:r()<.41?.42+r()*.79:0,phase:r()*1.55,
   tint:[0xb27b39,0x957038,0xa34821,0xc39d52,0x857733][Math.floor(r()*5)]
 }))
}
export type Leaf=ReturnType<typeof fallenLeaves>[number]
export function skitter(l:Leaf,time:number,wind:boolean){
 // Gust fronts travel along a block. Leaves rest between gusts, then
 // roll and settle, with no simulation history needed on restart or seek.
 const phase=time*1.04-l.s*.14+l.phase
 const gust=wind?Math.max(0,Math.sin(phase)*.71+.29*Math.sin(phase*2.13+l.angle)):0
 return gust*gust*l.drift
}
