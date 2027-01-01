import {clamp,skateJump,skateLength,smooth,type Run} from './course'
import {heading,pace} from './avenue'

// Work in metres for the hand-off and in seconds for recovery and balance.
// The motion is sampled from the run, so resize and pause never advance it.
export function ride(g:Run){
 const m=g.boardMetres,after=m-skateLength,d=g.distance-skateJump
 const preview=g.next?.s===skateJump&&d> -25
 const on=g.skating,release=g.boardRelease
 const active=preview||g.boardPending
 const visible=active||on||!!release&&after<19||g.boardMissed&&g.boardTarget>g.distance-9
 const steer=clamp(g.boardTurn,-.72,.72)
 const air=on?smooth(g.y,0,.62):0
 const slide=on?smooth(.83-g.slide,0,.16)*smooth(g.slide,0,.13):0
 const focus=active?smooth(d,-15,-6)*(1-smooth(d,0,2)):0
 const prepare=focus*(1-smooth(g.y,0,.52))*(1-smooth(d,-2,0))
 const mount=g.boardPending?Math.max(g.boardMount,smooth(-g.vy,3,7)):g.boardMount
 const descent=g.boardPending?smooth(-g.vy,0,5):0
 const seconds=Math.max(0,m)/pace(skateJump)
 const flex=on?smooth(seconds,0,.118)*(1-smooth(seconds,.118,.41)):0
 const rearLift=g.boardPending?.14+.08*(1-descent):on?.14*(1-smooth(m,0,1.55)):0
 const bank=on?heading(g.distance+5)-heading(g.distance-5):0
 const gaze=on?heading(g.distance+10)-heading(g.distance+1):0
 const settle=on?Math.sin(seconds*29)*Math.exp(-seconds*6):0
 const speed=on?g.speed/pace(skateJump):1
 const sway=on||release&&after<3.35?Math.sin(2.34*g.time+.38*g.seed)+.39*Math.sin(4.06*g.time):0
 // Unwind over the final 4.8 m. A jump or duck at the finish has priority.
 const leave=g.boardExit
 const step=smooth(leave,.345,1)
 const weight=on?1:release?1-smooth(after,.56*step,3.35):mount
 const support=weight*(1-step)
 const cant=-.094*(bank+steer)+.039*settle+.012*sway
 let s=g.boardTarget,x=g.boardX,y=0,yaw=.14*(1-mount),pitch=0,roll=0
 if(on){
   s=g.distance;x=g.x;y=g.y
   yaw=steer*.38;roll=cant*(1-step);pitch=.22*air*Math.tanh(g.vy*.31)
 }else if(release&&visible){
   // Integrate a separate trajectory, even if the player changes lanes
   // immediately or jumps on the final metre. Stop short of the street furniture.
   const dir=release.x<0?-1:1
   const age=after/pace(g.distance-after)
   const travel=Math.min(1,age/.84)
   const glide=travel*(2-travel)
   s=g.distance-after+6.4*glide
   x=release.x+(dir*3.48-release.x)*glide*glide
   yaw=.38*release.turn*(1-glide)+dir*Math.atan((3.48-Math.abs(release.x))*glide/3.2)
   y=Math.max(0,release.y+age*(release.vy-11.5*age))
   pitch=.22*smooth(y,0,.62)*Math.tanh((release.vy-23*age)*.31)
   roll=-.094*release.turn*(1-glide)*(1-step)
 }
 return {visible,s,x,y,yaw,pitch,roll,on,m,after,steer,air,slide,focus,prepare,descent,
   flex,rearLift,gaze,settle,speed,sway,leave,step,weight,support}
}
export type Ride=ReturnType<typeof ride>
