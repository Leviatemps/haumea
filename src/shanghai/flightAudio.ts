import {bund,doorTravel,doorLatch,duration,flightMix,touchdown} from './transfer'
import type {Run} from './course'

// The two doors share a timeline with the handle, footsteps and touchdown.
// Only events actually crossed by the clock play. Skipping a flight is silent.
const close=doorLatch+doorTravel
export const contacts=[
 [.1,'rail',.133], [.1+doorTravel,'latch',.19], [1.55,'step',.23], [2.26,'step',.17],
 [doorLatch,'rail',.164], [close,'latch',.33], [touchdown,'skid',.49],
 [duration-close,'rail',.15], [duration-doorLatch,'latch',.19],
 [duration-2.26,'step',.18],[duration-1.55,'step',.24],
 [duration-.1-doorTravel,'rail',.158],[duration-.1,'latch',.29]
] as const
type Contact=typeof contacts[number][1]
function buffer(ctx:AudioContext,kind:Contact|'wind'){
 const hz=24000,len=kind==='wind'?2:kind==='rail'?doorTravel:.44
 const clip=ctx.createBuffer(1,Math.ceil(hz*len),hz),samples=clip.getChannelData(0)
 let bass=0,mid=0
 for(let i=0;i<samples.length;i++){
   const t=i/hz,noise=2*Math.random()-1
   bass+=.063*(noise-bass);mid+=.48*(noise-mid)
   if(kind==='wind')samples[i]=.79*bass+.04*mid
   else if(kind==='rail'){
     const slide=Math.sin(Math.PI*t/len)
     samples[i]=(.35*bass+.17*mid)*slide*(1+.29*Math.sin(165*t+9*Math.cos(t*8)))
   }else{
     const metal=kind==='latch',landing=kind==='skid'
     const hz=metal?318:landing?68:161
     const impact=(u:number)=>u<0?0:
       (.49*Math.sin(u*hz*6.283)+.22*Math.sin(u*hz*13.47)+.56*bass)*Math.exp(-u*(landing?14:28))+
       (metal?.68*noise:.41*mid)*Math.exp(-u*76)
     samples[i]=impact(t)+impact(t-(landing?.072:.031))*(metal?.54:landing?.37:.11)
   }
 }
 return clip
}
export class FlightAudio{
 private clips=new Map<Contact,AudioBuffer>()
 private breeze:GainNode
 private active=new Set<AudioBufferSourceNode>()
 private last?:Run
 private time=0
 constructor(private ctx:AudioContext,private out:GainNode){
   const wind=ctx.createBufferSource()
   wind.buffer=buffer(ctx,'wind');wind.loop=true
   this.breeze=ctx.createGain();this.breeze.gain.value=0
   wind.connect(this.breeze).connect(out);wind.start()
   for(const name of ['rail','latch','step','skid'] as const)this.clips.set(name,buffer(ctx,name))
 }
 update(g:Run,mix:ReturnType<typeof flightMix>){
   const t=g.transfer,ctx=this.ctx
   this.breeze.gain.setTargetAtTime(mix.wind,ctx.currentTime,.11)
   if(this.last!==g||t<this.time||t-this.time>.25||g.distance!==bund&&this.time<duration&&t===duration){
     for(const source of this.active)source.stop()
     this.active.clear()
   }else if(t>this.time){
     for(const [at,kind,level] of contacts)if(at>this.time&&at<=t){
       const player=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
       player.buffer=this.clips.get(kind)!
       gain.gain.value=level;pan.pan.value=kind==='skid'?0:.14
       player.connect(gain).connect(pan).connect(this.out)
       this.active.add(player);player.onended=()=>this.active.delete(player)
       player.start()
     }
   }
   this.last=g;this.time=t
 }
}
