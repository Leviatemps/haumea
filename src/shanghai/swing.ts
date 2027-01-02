import {smooth,spans,type Run} from './course'

// Use the same clock as the runner. A release can be early, timed, late or
// automatic. The pose follows the actual event, including past the far edge.
export function swingMotion(g:Run){
 const s=g.distance
 const span=spans.find(a=>s>=a.start-10&&s<a.end+17)
 if(!span)return
 const {start,end,side}=span
 const u=(s-start)/(end-start),speed=g.speed
 const elapsed=(s-start)/speed
 const castStarted=g.castAt>=start&&g.castAt<end
 const released=g.letGoAt>=start&&g.letGoAt<=end
 const sinceCast=castStarted?(s-g.castAt)/speed:-1
 const sinceDrop=released?(s-g.letGoAt)/speed:-1
 const land=s>=end
 const ground=land&&!g.jumps
 const recovery=ground?g.recovery:0
 const weight=smooth(elapsed,-.2,-.026)*(ground?smooth(recovery,0,.24):1-smooth(s,end+5,end+11))
 const plant=1-smooth(elapsed,-.014,.146)
 const camera=smooth(elapsed,-.41,.4)*(1-smooth((s-end)/speed,-.45,.29))
 const anticipation=1-smooth(elapsed,-.09,.075)
 const push=smooth(elapsed,-.095,.135)*(1-smooth(u,.14,.35))
 const tension=smooth(sinceCast,0,.125)*(1-smooth(sinceDrop,0,.24))
 const sweep=smooth(u,.27,.54)
 const kick=smooth(u,.29,.57)*(1-smooth(sinceDrop,0,.28))*Number(castStarted)
 const gather=smooth(sinceDrop,0,.23)*(1-smooth(sinceDrop,.26,.56))
 const vault=smooth(u,.78,.96)
 const release=castStarted?smooth(sinceDrop,0,.29):smooth(u,span.grace,.3)
 // Extend the front foot before contact, even on a last-second release.
 const reach=ground?1:smooth(u,.83,1)*(1-smooth(g.y,.05,1.48))
 const flex=smooth(recovery,.06,.24)*(1-smooth(recovery,.245,.32))
 const tuck=gather*(1-reach)
 const glide=release*(1-tuck)*(1-reach)
 const cast=smooth(sinceCast,0,.115)
 const retract=smooth(sinceDrop,0,.15)
 return {span,side,weight,plant,camera,anticipation,push,tension,sweep,kick,gather:tuck,
   vault,release,reach,flex,glide,cast,retract}
}
export type Swing=NonNullable<ReturnType<typeof swingMotion>>
