import {onboard,underground} from './metroPath'
import {clamp,entry,exit,smooth,type Run} from './course'
import {crossings} from './avenue'

// Gain envelopes are evaluated at the runner rather than on a repeating
// timer. A nearby intersection opens the soundstage. Glass damps it.
export function acoustics(g:Run){
 const s=g.distance,tunnel=underground(s),car=g.onQuay?0:onboard(s)
 let road=0,pan=0
 for(const c of crossings){
   const d=c.s-s
   const near=1-smooth(Math.abs(d),1,31)
   if(near>road){
     road=near
     pan=near*c.side*(g.seed%2?-1:1)*(.64-1.28*smooth(-d,-15,6))
   }
 }
 const nightlife=smooth(s,3100,3190)
 const inside=smooth(s,3435,3465)*(1-smooth(s,3618,3642))
 const elevated=smooth(s,3910,4010)*(1-smooth(s,4170,4212))
 const alley=smooth(s,4190,4230)
 const outside=(1-tunnel)*(1-smooth(s,entry-20,entry+8))
 const roof=smooth(s,exit-14,exit+5)
 // Leave space for the station announcements and the helicopter.
 const ambient=(.185+.23*road)*outside+.064*roof*(g.airborne?0:1)+.14*nightlife*(1-inside)+.082*elevated-.071*alley
 const square=(.36+.13*inside)*nightlife+(.4-.14*tunnel-.16*car)*(1-smooth(s,entry-20,entry+16))
 const n=g.next,d=n?n.s-s:Infinity
 const machine=n?.kind==='platform'||n?.kind==='hoist'
 const motion=machine?smooth(d,16,24)*(1-smooth(d,45,54)):0
 const wheels=n?.rail==='cart'?smooth(d,11,22)*(1-smooth(d,38,51)):0
 const mechanism=motion*.19+wheels*.095
 const motor=n?.evening==='reverse'?.15*smooth(d,4,14)*(1-smooth(d,38,53)):n?.evening==='courier'?smooth(d,-5,2)*(1-smooth(d,27,42))*.15:n?.scene==='robot'?smooth(d,11,17)*(1-smooth(d,32,49))*.105:n?.scene==='tailgate'||n?.scene==='garage'?smooth(d,1,10)*(1-smooth(d,25,48))*.16:0
 const direction=n?.scene==='robot'?(n.lane||1)*.52:n?clamp((n.kind==='platform'?-n.lane:n.lane)*.54-g.x*.24,-.8,.8):0
 return {overhead:elevated*(.53+.27*Math.sin(s*.097)+.2*Math.sin(s*.261)),ambient,pan,square,tunnel,car,mechanism,motor,direction,
   cable:g.attached?.49:g.elevator?.15:.12*tunnel+.13*car}
}
