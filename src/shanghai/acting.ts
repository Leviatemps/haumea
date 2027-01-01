import {carCenter} from './metroPath'
import {smooth} from './course'
import type {Resident,location} from './residents'
import type {WalkCycle} from './walk'

const tau=2*Math.PI
type Position=ReturnType<typeof location>
const pulse=(t:number,a:number,b:number,c:number,d:number)=>smooth(t,a,b)*(1-smooth(t,c,d))
const loop=(t:number,period:number)=>t-period*Math.floor(t/period)

// A shared clock lets a pair pause, take turns, and refer to the same object.
// The lead changes from one meeting to the next, even at the same location.
export function dialogue(seconds:number,phase:number){
 const rate=.83+.24*Math.cos(phase*3)
 const t=seconds*rate+phase
 return Math.sin(t*1.67+.34*Math.sin(2.82*t)+.18*Math.cos(3.2*t))
}

// Carry the drink to the hatch, let both hands meet and only then withdraw.
// Distances here are in metres relative to the window, not the actor's scale.
export function pickup(seconds:number){
 const offer=smooth(seconds,-1.89,-1.14),accept=smooth(seconds,-1.39,-.88)
 const release=smooth(seconds,-.83,-.48),take=smooth(seconds,-.67,-.13)
 const cup=.27*(1-offer)-.25*take
 const high=1.106+.056*offer+.057*take
 return {cup,high,server:cup+release*(.29-cup),customer:cup-(1-accept)*(.26+cup),
   transfer:accept*(1-release)}
}

export function acting(a:Resident,v:Position,distance:number,time:number,runnerX:number){
 const t=time+a.phase,watch=a.role==='phone'&&!a.earCall
 const pair=a.role==='pair'||a.job==='colleague'||a.role==='coffee'&&!!a.partner,group=a.encounter
 const together=!!group||pair||a.role==='chat'||a.role==='shop'&&!!a.partner&&!a.staff
 const speaking=together?smooth(a.partner*v.gaze,.13,.68):0
 const hearing=together?smooth(-a.partner*v.gaze,.22,.85):0
 const pause=together?1-smooth(Math.abs(v.gaze),.02,.37):0
 const distracted=watch||a.earCall
 const attention=distracted?2.45+2.7*a.focus:a.older?8.3+4*a.focus:5.7+5.9*a.focus
 const notice=group?pulse(distance,-4,-1,distracted?.68:2.4,attention):
   !together&&!a.visit&&(!a.journey||a.journey==='walk'||a.journey==='wait')&&Math.abs(v.side)<4&&a.focus>.17?pulse(distance,-3,.4,3,9)*.69:0
 const sign=Math.tanh((v.side-runnerX)*2)
 const idle=.102*Math.sin(t*.73+a.offset)+.046*Math.sin(t*1.62)
 const beat=loop(t+a.offset,4.9+2.6*a.focus)
 const sip=a.job==='office'?pulse(v.elapsed,-.24,.19,.52,.88):
   a.role==='coffee'&&!a.visit?pulse(beat,.12,.73,1.08,1.61):0
 const check=watch?pulse(beat,.4,1.12,2.12,2.69):0
 const share=group?.hazard.kind==='group'&&!group.hazard.scene&&group.hazard.s>60?pulse(group.hazard.s-v.station+distance,2,7,17,23):0
 const stop=a.role==='cross'?1-v.walk:0
 const scan=stop*Math.sin(2.4*v.elapsed+a.phase)*.69
 const pointing=group?.index===0?share*(.54+.46*speaking):0
 let yaw=idle+scan
 if(together){
   const towards=pair?(group?-a.partner:a.partner*Math.sign(a.x)*Math.cos(a.heading)):
     a.role==='chat'?Math.sign(a.x)*.89:-a.partner
   yaw=towards*(pair?.23+.49*hearing+.18*speaking:.14+.08*hearing)+idle*.46
 }
 if(watch)yaw=.138+.09*check
 if(group)yaw+=share*((group.index===1?-.22:group.index===0?.12:.29)-yaw)
 if(a.service)yaw=.08*idle
 if(a.job==='chase')yaw+=Math.sign(a.x)*.47*pulse(distance,5,11,21,28)
 if(a.job==='handler')yaw+=Math.sign(a.x)*.58*pulse(distance,8,15,29,39)
 if(a.job==='office')yaw-=Math.sign(a.x)*.38*pulse(v.elapsed,-.78,-.31,.23,.74)
 const target=sign*(a.role==='jogger'?.25:.69)
 if(a.activity==='child'||a.activity==='parent')yaw+=Math.sign(a.x)*Math.cos(a.heading)*pulse(v.elapsed,-2.66,-2,-.69,-.19)*.36
 if(a.visit?.delivery)yaw-=Math.sign(a.x)*pulse(v.elapsed,.21,.63,1.19,1.61)*.46
 yaw+=notice*(target-yaw)
 // People turn only when passed closely. A few recoil, others lift a hand.
 const proximity=1-smooth(Math.abs(v.side-runnerX),.63,1.86)
 const responsive=group||!a.journey&&!a.visit&&!a.staff&&Math.abs(v.side)<4
 const startle=responsive&&a.role!=='porter'?proximity*pulse(distance,-3.7-a.focus,-1.17,.58,attention*.69):0
 // The eyes pick up a close pass first, then the head and shoulders
 // follow. Distracted walkers disengage from the phone a little later.
 const glance=pulse(distance,-3,-.48,1.3,attention)*proximity
 const follow=startle*smooth(-distance,-.56+a.focus*.62,2.4+1.4*a.focus)
 yaw+=sign*(a.role==='jogger'?.86*startle:(.47+.41*a.focus)*follow)
 if(a.activity==='map')yaw*=.39
 // The neighbouring seat is along the train, perpendicular to a passenger's gaze.
 if(a.journey==='talk'&&a.seat){
   yaw=a.partner*Math.sign(a.x-carCenter)*(.42+.23*hearing+.108*speaking)+idle*.4
 }
 if(a.journey==='check')yaw+=.42*Math.sin(.82*t+a.offset)
 if(a.journey==='ride'||a.journey==='stand')yaw+=.24*Math.sin(.76*t)+.18*Math.cos(a.phase)
 const beatTime=t*(.84+.32*a.focus)+a.offset
 const nod=hearing*(.044+.061*Math.sin(6.6*beatTime))+.042*pause+.024*speaking*Math.sin(5.2*beatTime)
 const reading=a.journey==='read'?.408+.034*Math.sin(1.6*t):0
 const doze=a.journey==='rest'?.32+.068*Math.sin(1.18*t+a.offset):0
 const board=a.journey==='check'?-.23-.082*Math.cos(.82*t):0
 const pitch=(a.activity==='map'?.47:0)+reading+doze+board-.112*startle+(a.older?.062:.012)+.022*Math.sin(t*1.86)+nod-.10*sip+
   (watch?.27+.19*check:0)*(1-notice)+share*(watch?.08:.22)+.04*speaking*Math.sin(5.3*t)
 const emphasis=speaking*(.48+.38*Math.sin(3.7*beatTime)+.14*Math.sin(beatTime*7.7))*(1-notice)
 const talk=(speaking+(a.staff?smooth(v.gaze,.25,.69):0)+(a.earCall?smooth(Math.sin(t*2),0,.7):0))*(1-notice)
 const mouth=Math.max(talk,startle*(.53+.47*a.focus))*(.49+.28*Math.sin(16.2*beatTime)+.21*Math.sin(26.3*beatTime+.47))
 const blink=a.journey==='rest'?1:1-smooth(Math.abs(Math.sin(.61*t*a.blinkRate+.22*Math.sin(t*1.16)+a.offset)),.016,.087)
 return {yaw,pitch,emphasis,nod,pointing,share,check,sip,mouth,blink,notice,startle,follow,
   eyes:.68*yaw+.27*Math.sin(2.6*t+a.offset)+sign*.32*glance,twist:sign*.31*follow+(together?.19:.09)*yaw+.061*emphasis}
}

// The feet use distance as their clock. Asymmetry only changes the swinging
// foot, so the sole in contact travels backwards at the person's exact pace.
export function stepPose(cycle:number,length:number,amount:number,k:number,profile:Resident['gait']){
 const phase=cycle+(k<0?.5:0),u=phase-Math.floor(phase)
 const contact=profile.contact+.012*k*profile.bias
 const swing=Math.max(0,(u-contact)/(1-contact))
 const arc=Math.sin(swing*Math.PI)
 const sweep=contact/2-u+smooth(swing,0,1)
 return {z:sweep*length*amount-k*.055*(1-amount),
   lift:amount*arc*(.024+.071*arc)*profile.clearance*(1+k*.072*profile.bias),
   pitch:amount*arc*(.096+.322*Math.sin(tau*swing)),
   out:k*(profile.toe+.022*arc*amount)}
}

export function carriage(a:Resident,v:Position,time:number,sample:ReturnType<WalkCycle>){
 const t=time+a.offset,w=v.walk,phi=tau*v.cycle,g=a.gait
 const support=Math.sin(phi-.38)
 const haste=a.job==='chase'?pulse(v.elapsed,-1.92,-1.33,-.57,.14):
   a.activity==='commuter'?smooth(v.elapsed,-1.43,-.64):0
 const lag=w*Math.sin(phi-.72-g.delay)
 const rebound=w*Math.cos(2*phi-g.delay-.56)
 const shift=(.011*Math.sin(t*.85)+.024*Math.sin(t*.39+a.phase)+.027*g.bias)*(1-w)
 const sway=w*(sample(0)-.004)*g.shift+shift
 const bob=w*((sample(1)-.954)*g.rise+.004*g.bias*support)+.004*Math.sin(t*(1.71+a.focus))
 const lean=g.lean+.064*w*haste+(a.activity==='commuter'?.043:.029)*w+.009*w*Math.sin(phi*2-.5)+.011*Math.sin(t*.8)
 const turn=w*((.074+.042*a.focus)*Math.cos(phi-g.delay)+.014*Math.sin(2*phi))*a.swing
 return {lag,rebound,sway,bob,lean,turn,haste,roll:w*.026*support*g.shift-.46*shift,
   pelvis:-(.069+.033*a.fabric)*w*Math.cos(phi-.09-g.delay*.21),drag:w*(.027+.027*a.fabric+.041*haste)*Math.sin(phi-g.delay)}
}
