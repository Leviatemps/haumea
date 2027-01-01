import {clamp,lane,smooth,type Run} from './course'
import {onboard} from './metroPath'

// Gesture timing follows the simulation, including pauses and dropped frames.
// Look through the opening, rotate shoulders before the hips, recover on contact.
export function stride(g:Run,turn:number){
 const n=g.next
 const enabled=!g.airborne&&!g.elevator&&!g.flying&&!g.skating&&!g.wall&&!g.boardPending
 const clearance=enabled&&n?1-smooth(n.s-g.distance,4,19):0
 const opening=n&&(n.kind==='solar'||n.kind==='platform'||n.rail==='traveler')?n.lane:0
 const look=clearance*(opening-g.x/lane)
 const narrow=g.onQuay?0:onboard(g.distance)
 const side=enabled?clamp(g.sideLoad-.19*turn,-1,1):0
 const crowd=enabled&&n&&(n.kind==='crowd'||n.rail==='traveler'||n.kind==='group')
 const twist=crowd?(n.lane||Math.sign(g.x)||1)*clearance:0
 const sprint=smooth(g.speed,13,22)
 const push=enabled&&g.jumps?smooth(g.air,0,.115)*(1-smooth(g.air,.19,.38)):0
 const reach=enabled&&g.jumps?smooth(-g.vy,1,6)*smooth(g.y,0,.32):0
 const settle=enabled?g.impact*smooth(g.recovery,0,.24)*(1-smooth(g.recovery,.24,.32)):0
 const duck=enabled&&g.slide?smooth(.83-g.slide,0,.14)*smooth(g.slide,0,.19):0
 const balance=side*(1-.46*narrow)*(1-duck)
 return {look,tilt:.083*balance,shoulders:.173*balance+.157*twist,
   tuck:.081*push+.108*settle+.034*sprint*Number(enabled)-.043*reach,
   spread:.106*reach+.134*Math.abs(balance)-.087*narrow*Number(enabled)-.08*duck,
   pitch:.076*settle-.056*push+.04*reach,settle,duck}
}
