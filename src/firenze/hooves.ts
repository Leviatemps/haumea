import {ease,type Dispatch} from './course'
import {hoofBeats,stride} from './ride'
import type {Surface} from './footfalls'

// Short double impact: shoe edge, then the hollow resonance of the hoof.
// Generate the four timbres once, on first approach to the relay.
export class Hooves{
 private last=-1
 private samples=new Map<Surface,AudioBuffer>()
 constructor(private ctx:AudioContext,private bus:GainNode){
   const rate=ctx.sampleRate
   for(const [surface,tone,decay,edge] of [
     ['stone',242,32,.31],['wood',162,24,.17],['earth',116,49,.09],['tile',296,39,.32]
   ] as const){
     const sample=ctx.createBuffer(1,Math.floor(rate*.22),rate)
     const data=sample.getChannelData(0)
     let noise=0
     for(let i=0;i<data.length;i++){
       const t=i/rate
       noise=.52*noise+.48*(2*Math.random()-1)
       for(const delay of [0,.019]){
         const u=t-delay
         if(u<0)continue
         const angle=2*Math.PI*tone*(delay?.72:1)*(u+.003*(1-Math.exp(-89*u)))
         data[i]+=(delay?.58:1)*Math.min(1,1450*u)*Math.exp(-u*decay)*(
           .48*Math.sin(angle)+.18*Math.sin(angle*1.72)+edge*Math.exp(-u*106)*(noise+.42*Math.sin(angle*5.31)))
       }
     }
     this.samples.set(surface,sample)
   }
 }
 step(g:Dispatch,surface?:Surface){
   const s=g.s,at=s+24*(1-ease(s,2520,2600))
   const before=this.last
   this.last=at
   if(g.jumpTime||before<0||at<=before||at-before>2.5)return
   const level=.29*ease(s,2554,2596)*(1-ease(s,g.mountAt?2900:2594,g.mountAt?2914:2602))
   if(level<=0)return
   for(const [i,beat] of hoofBeats.entries()){
     const count=Math.floor(at/stride-beat)
     if(count===Math.floor(before/stride-beat))continue
     const node=this.ctx.createBufferSource(),gain=this.ctx.createGain()
     node.buffer=this.samples.get(surface??'wood')!
     node.playbackRate.value=.93+.045*i+.023*Math.sin(count*3.71+i)
     gain.gain.value=level*[1,.61,.89,.73][i]
     node.connect(gain).connect(this.bus)
     node.onended=()=>{node.disconnect();gain.disconnect()}
     node.start()
   }
 }
}
