import {covers,surface} from './skateSurface'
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
 const impact=.36-g.boardLand
 const flex=on?Math.max(smooth(seconds,0,.118)*(1-smooth(seconds,.118,.41)),
   g.boardImpact*smooth(impact,0,.087)*(1-smooth(impact,.087,.36))):0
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
 // The front foot guides the nose upwards, then the back knee pulls the
 // tail up to level the deck. Only the board rotates on the second impulse.
 const elapsed=g.boardLaunchTime===null?0:g.time-g.boardLaunchTime
 const pop=on&&g.jumps?smooth(elapsed,0,.085)*(1-smooth(elapsed,.085,.29))*smooth(g.y,0,.32):0
 const boost=on?g.boardBoost*air:0
 const flipTime=release?after/pace(g.distance-after):0
 const progress=g.boardFlip>0?clamp(g.boardFlip+flipTime/.46):0
 const flip=2*Math.PI*smooth(progress,.065,.925)
 const clearance=smooth(progress,0,.25)*(1-smooth(progress,.73,1))
 const road=on?surface(g.distance):null
 // Keep deck movement below 7 Hz at street speed. The higher-frequency
 // road grain belongs to the audio, not the rider's knees.
 const vibration=on&&!g.jumps?(.61*Math.sin(g.distance*1.52)+.39*Math.sin(g.distance*2.41))*
   (road==='stone'?.003:road==='metal'?.002:.001):0
 const brake=on?g.boardBrake*(1-air)*(1-leave):0
 const cant=-.135*bank-.155*steer+.039*settle+.012*sway+vibration
 let s=g.boardTarget,x=g.boardX,y=0,yaw=.14*(1-mount),pitch=0,roll=0
 if(on){
   s=g.distance;x=g.x;y=g.y
   yaw=steer*.38;roll=cant*(1-step)
   pitch=pop*.46+.07*air*Math.tanh(g.vy*.31)
   // Let the trucks ride up and down the lip instead of teleporting 15 mm.
   let lip=0
   for(const c of covers)lip+=.015*smooth(c.length/2-Math.abs(g.distance-c.s),-.32,.38)
   y+=.055*air+(.003+vibration+lip)*(1-air)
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
   pitch=.07*smooth(y,0,.62)*Math.tanh((release.vy-23*age)*.31)
   roll=-.094*release.turn*(1-glide)*(1-step)
 }
 // Rotate about the deck centre, keeping the trucks clear of the shoes.
 const deckLift=on?y-g.y:0
 const drop=Math.min(y,.125*clearance)
 const camera=smooth(m,0,9)*(1-smooth(after,-4,5))
 const cameraLag=(g.boardCamera-g.x)*camera*(1-smooth(after,-2,0))
 const curve=-g.boardBank*camera
 return {visible,s,x,y:y-drop,yaw,pitch,roll,on,m,after,steer,air,slide,focus,prepare,descent,
   deckLift,pop,boost,flip,clearance,vibration,brake,camera,cameraLag,curve,
   flex,rearLift,gaze,settle,speed,sway,leave,step,weight,support}
}
export type Ride=ReturnType<typeof ride>
