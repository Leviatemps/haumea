import {ease,laneWidth,type Dispatch} from './course'
import {relay} from './ride'

// The horse is already beyond the last gate. It starts at a walk and
// accelerates until the courier can match its speed on the near side.
export function horseTrack(g:Dispatch){
 const {s,mountAt}=g
 if(g.promenade||s<2490||s>=(mountAt?2918:2607))return
 if(g.riding)return {at:s,x:g.x,travel:s,turn:0}
 const exit=s>=relay.end
 if(exit||!mountAt&&s>relay.last){
   // Turn through the opening of the stable court, instead of sliding
   // sideways at full forward speed. The phase follows the bent path.
   const start=exit?relay.end:relay.last
   const x0=exit?g.exitX:laneWidth
   const t=s-start,r=exit?8.3:4.2
   const angle=Math.min(1.48,t/r)
   const extra=Math.max(0,t-1.48*r)
   const at=start+(exit?0:3)+r*Math.sin(angle)+extra*Math.cos(angle)
   const x=x0+r*(1-Math.cos(angle))+extra*Math.sin(angle)
   return {at,x,travel:s+(exit?0:3),turn:-angle}
 }
 const ahead=Math.max(0,relay.last-Math.max(s,2550))
 const lead=3+.011*ahead*ahead
 const close=mountAt?ease(s,mountAt,relay.mount):0
 const at=Math.max(s,2550)+lead*(1-close)
 const x=laneWidth+(g.mountLane-1)*laneWidth*close
 const turn=g.vault&&s>mountAt&&g.mountLane===0?Math.atan(laneWidth*6*(s-mountAt)*(relay.mount-s)/(relay.mount-mountAt)**3):0
 return {at,x,travel:at,turn}
}

// Arms reach the pommel before the hips, the outside boot clears the
// cantle and the rider settles. Reverse the sequence to jump down.
export function transfer(g:Dispatch){
 const u=g.vault?g.mountPhase:g.leaving?1-(g.s-relay.end)/(relay.land-relay.end):g.riding?1:0
 const arc=4*u*(1-u)
 const swing=ease(u,.18,.61)*(1-ease(u,.61,.96))
 const press=ease(u,.72,.92)*(1-ease(u,.92,1))
 const height=g.leaving?(g.dismount?.69:.42):.64
 return {arc:height*arc-.048*press,hands:ease(u,.03,.56),legs:ease(u,.24,.89),
   swing,lean:.34*swing+.13*press,turn:-.32*arc,elapsed:(g.leaving?1-u:u)*.68}
}
