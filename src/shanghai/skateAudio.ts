import {clamp,skateLength,type Run} from './course'
import {surface} from './skateSurface'

// Short, reusable mono buffers, synthesized once during world loading.
// Impacts combine a dry attack with a damped wood or steel resonance.
function sample(kind:'wheels'|'scrub'|'wood'|'steel'|'grip',ctx?:AudioContext){
 const rate=32000
 const loop=kind==='wheels'||kind==='scrub'
 const length=Math.floor(rate*(loop?1:.22))
 const buffer=ctx?ctx.createBuffer(1,length,rate):new AudioBuffer({numberOfChannels:1,length,sampleRate:rate})
 const data=buffer.getChannelData(0)
 let bass=0,mid=0,top=0
 const a=1-Math.exp(-920/rate),b=1-Math.exp(-4900/rate),c=1-Math.exp(-14500/rate)
 for(let i=0;i<data.length;i++){
   const t=i/rate,n=Math.random()*2-1
   bass+=a*(n-bass);mid+=b*(n-mid);top+=c*(n-top)
   const grain=mid-bass,edge=top-mid
   if(kind==='wheels'){
     // Two trucks spaced 61 cm apart at a reference speed of 15 m/s.
     const seam=(t*5)%1
     const impact=Math.exp(-seam*34)+.75*Math.exp(-((seam+.797)%1)*34)
     data[i]=(.99*bass+.28*grain+.05*edge)*(1+1.23*impact)
   }else if(kind==='scrub'){
     data[i]=(.74*grain+.27*edge)*(.8+.2*Math.sin(2*Math.PI*9*t))
   }else if(kind==='grip'){
     data[i]=(.53*grain+.95*edge)*Math.min(1,t*120)*Math.exp(-t*24)
   }else{
     const metal=kind==='steel'
     const ring=Math.sin(t*(metal?3370:1120))+.5*Math.sin(t*(metal?5990:2870))
     data[i]=(.84*edge+.7*grain)*Math.exp(-t*94)+.29*ring*Math.exp(-t*(metal?27:44))
   }
 }
 return buffer
}

function sounds(ctx?:AudioContext){
 return {wood:sample('wood',ctx),steel:sample('steel',ctx),grip:sample('grip',ctx),
   wheels:sample('wheels',ctx),scrub:sample('scrub',ctx)}
}
let bank:ReturnType<typeof sounds>|undefined
export function prepareSkate(){
 // No AudioContext or user gesture needed on modern mobile browsers.
 if(typeof AudioBuffer!=='undefined')bank??=sounds()
}
export class SkateAudio{
 private readonly clips
 private readonly wheel
 private readonly scrape
 private last?:Run
 private rolling=false
 private metal=false
 private launch:number|null=null
 private jumped=0
 private duck=false
 constructor(private ctx:AudioContext,private out:GainNode){
   this.clips=bank??=sounds(ctx)
   this.wheel=this.loop(this.clips.wheels)
   this.scrape=this.loop(this.clips.scrub)
 }
 private loop(buffer:AudioBuffer){
   const src=this.ctx.createBufferSource(),gain=this.ctx.createGain(),filter=this.ctx.createBiquadFilter()
   filter.type='lowpass';filter.frequency.value=2900;filter.Q.value=.4
   src.buffer=buffer;src.loop=true;gain.gain.value=0
   src.connect(filter).connect(gain).connect(this.out);src.start()
   return {src,gain:gain.gain,cutoff:filter.frequency}
 }
 private hit(clip:AudioBuffer,level:number,rate:number,delay=0){
   const player=this.ctx.createBufferSource(),gain=this.ctx.createGain()
   player.buffer=clip;player.playbackRate.value=rate;gain.gain.value=level
   player.connect(gain).connect(this.out);player.start(this.ctx.currentTime+delay)
 }
 update(g:Run){
   const now=this.ctx.currentTime
   if(this.last!==g){
     this.rolling=this.metal=this.duck=false
     this.launch=null;this.jumped=0
     this.last=g
     this.wheel.gain.setTargetAtTime(0,now,.012)
     this.scrape.gain.setTargetAtTime(0,now,.012)
   }
   const after=g.boardMetres-skateLength
   if(!g.skating&&!this.rolling&&(after<0||after>12))return
   const age=after/15
   const released=g.boardRelease
   const grounded=released&&released.y+age*(released.vy-11.5*age)<=0
   const coast=grounded?clamp(1-after/10):0
   const rolling=g.skating&&!g.jumps
   const road=surface(g.distance),metal=road==='metal',smooth=road==='asphalt'
   const speed=g.speed/15
   const slip=clamp(Math.abs(g.boardTurn)*.82-g.boardBank*3.1)
   const {wood,steel,grip}=this.clips
   if(rolling&&!this.rolling){
     const strength=g.boardLaunchTime!==null?g.boardImpact:1
     this.hit(metal?steel:wood,.32*strength,1.08)
     this.hit(wood,.23*strength,.78,.032)
     this.hit(grip,.15,1,.056)
   }
   if(rolling&&metal&&!this.metal)this.hit(steel,.23,.87)
   if(g.boardLaunchTime!==this.launch){
     this.hit(wood,.42,1.38)
     this.hit(grip,.22,1.23,.021)
   }
   if(g.skating&&((g.jumps===2&&this.jumped!==2)||(g.slide&&!this.duck)))this.hit(grip,.25,1.12)
   this.wheel.cutoff.setTargetAtTime(smooth?690:metal?3400:1740,now,.026)
   this.wheel.src.playbackRate.setTargetAtTime(speed*(smooth?.86:metal?1.13:1),now,.048)
   this.wheel.gain.setTargetAtTime(rolling?(smooth?.23:metal?.36:.31)*speed:.16*coast*coast,now,.023)
   this.scrape.gain.setTargetAtTime(rolling?slip*.22:0,now,.046)
   this.rolling=rolling;this.metal=metal;this.launch=g.boardLaunchTime
   this.jumped=g.jumps;this.duck=!!g.slide
 }
}
