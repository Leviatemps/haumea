import {ease,finish,split,type Branch} from './course'
import {enclosure,opening} from './urban'
import {workshops} from './quarter'

export const places=['tetti','arti','mercato','arno','giardino','mura','cantiere','duomo','discesa','palazzo'] as const
export type Place=typeof places[number]
// Shared by the river, birds and crowds, including close-up voices.
export const cityLifeGain=1.2
const trim:Record<Place,number>={
 tetti:.85*cityLifeGain,mercato:.87*cityLifeGain,arno:cityLifeGain,giardino:.93*cityLifeGain,
 arti:.9,mura:.87,cantiere:.92,duomo:.85,discesa:.85,palazzo:.94
}

// Smooth out the boundaries between 500 m sectors, including the lap
// seam. The first river crossing and its two paths interrupt the roofs.
export function surroundings(s:number,b:Branch){
 s=(s+finish)%finish
 const boundary=Math.round(s/500)
 let left:Place=places[(boundary+9)%10],right:Place=places[boundary%10]
 let blend=boundary===0?1:boundary===10?ease(s,finish-48,finish):ease(s,boundary*500-24,boundary*500+24)
 if(s>=135&&s<=455){
   left='tetti';right='arno'
   blend=ease(s,135,205)*(1-ease(s,390,455))
   if(s>=220&&s<=354&&b===-1){
     left='arno';right='mercato';blend=split(s)
   }
 }else if(s>30&&s<124){
   left='tetti';right='duomo'
   blend=.31*ease(s,30,68)*(1-ease(s,80,124))
 }
 return {left,right,blend}
}

// Project a nearby workbench onto the stereo field and soften its sound
// with distance. This uses the same side and station as the visual model.
function benches(s:number){
 let weight=0,balance=0
 for(const w of workshops){
   const d=Math.abs(w.s-s)
   if(d>34)continue
   const near=1-ease(d,3,34)
   weight+=near;balance+=near*w.side
 }
 return {gain:.62+.38*Math.min(1,weight),pan:.53*balance/Math.max(1,weight)}
}
export function perspective(key:Place,s:number,b:Branch,x:number,speed:number){
 let gain=1,pan=0
 const branch=b*split(s)
 switch(key){
   case 'tetti':pan=.17*Math.sin(s*.024);break
   case 'arti':
   case 'cantiere':({gain,pan}=benches(s));break
   case 'mercato':
     pan=s<500?-.31:.23*Math.sin(s*.041)
     gain=1-.46*Math.max(0,branch);break
   case 'arno':
     pan=s<500?.21:.44
     gain=.87+.13*branch;break
   case 'giardino':
     pan=-.14-.14*branch
     gain=.93-.19*branch;break
   case 'mura':pan=.26*branch;gain=.94+.15*branch;break
   case 'duomo':
     pan=s<500?-.37:-.5*(1-ease(Math.abs(s-3935),12,290))
     gain=s<500?.83:.51+.49*ease(s,3560,3890)-.16*branch;break
   case 'discesa':gain=.68+.34*ease(speed,12,21);break
   case 'palazzo':pan=.24*Math.cos((s-4600)*.023);break
 }
 return {gain:gain*trim[key],pan:Math.max(-.62,Math.min(.62,pan-x*.059))}
}

// One dry path and two quiet, short early reflections. No feedback loop.
// Only city sound is sent through this space, never the music.
export class Soundscape{
 private dry:GainNode
 private shade:BiquadFilterNode
 private reflections:GainNode
 private cache=new Map<Place,AudioBuffer|null|false>()
 private tracks=new Map<Place,{source:AudioBufferSourceNode,gain:AudioParam,pan:AudioParam}>()
 constructor(private ctx:AudioContext,output:GainNode){
   this.dry=ctx.createGain()
   this.shade=ctx.createBiquadFilter()
   this.shade.type='lowpass'
   this.shade.frequency.value=10500
   this.shade.Q.value=-3
   this.dry.connect(this.shade).connect(output)
   this.reflections=ctx.createGain()
   this.reflections.gain.value=0
   this.dry.connect(this.reflections)
   const soft=ctx.createBiquadFilter()
   soft.type='lowpass';soft.frequency.value=2700
   this.reflections.connect(soft)
   for(const side of [-1,1]){
     const delay=ctx.createDelay(.1),panner=ctx.createStereoPanner()
     delay.delayTime.value=side<0?.038:.073
     panner.pan.value=side*.72
     soft.connect(delay).connect(panner).connect(output)
   }
 }
 private load(key:Place){
   if(this.cache.has(key))return
   // Reserve a slot while decoding. A missing file stays silent instead
   // of issuing a fetch each frame. Keep just a few decoded loops on mobile.
   if(this.cache.size>=4){
     for(const k of this.cache.keys()){
       if(!this.tracks.has(k)){this.cache.delete(k);break}
     }
   }
   this.cache.set(key,null)
   fetch('./assets/audio/firenze/'+key+'.mp3').then(async response=>{
     if(!response.ok)throw Error(key)
     const bytes=await response.arrayBuffer()
     if(!this.cache.has(key))return
     const buffer=await this.ctx.decodeAudioData(bytes)
     if(this.cache.has(key))this.cache.set(key,buffer)
   }).catch(()=>{if(this.cache.has(key))this.cache.set(key,false)})
 }
 private fade(key:Place){
   const track=this.tracks.get(key)
   if(!track)return
   const now=this.ctx.currentTime
   track.gain.setTargetAtTime(0,now,.095)
   track.source.stop(now+.58)
   this.tracks.delete(key)
 }
 private set(key:Place,value:number,s:number,b:Branch,x:number,speed:number){
   this.load(key)
   const buffer=this.cache.get(key)
   if(!buffer||!value)return
   const {gain,pan}=perspective(key,s,b,x,speed)
   const now=this.ctx.currentTime
   let track=this.tracks.get(key)
   if(!track){
     const source=this.ctx.createBufferSource(),amp=this.ctx.createGain(),panner=this.ctx.createStereoPanner()
     source.buffer=buffer;source.loop=true
     source.playbackRate.value=.98+Math.random()*.04
     amp.gain.value=0;panner.pan.value=pan
     source.connect(amp).connect(panner).connect(this.dry)
     source.onended=()=>{source.disconnect();amp.disconnect();panner.disconnect()}
     source.start(0,Math.random()*buffer.duration)
     track={source,gain:amp.gain,pan:panner.pan}
     this.tracks.set(key,track)
   }
   track.gain.setTargetAtTime(value*gain,now,.14)
   track.pan.setTargetAtTime(pan,now,.18)
 }
 update(s:number,b:Branch,x:number,speed:number,focus=1){
   const {left,right,blend}=surroundings(s,b)
   const arch=enclosure(s)
   const gallery=b===1&&(s>=1110&&s<=1232||s>=2160&&s<=2288)?split(s):0
   const covered=Math.max(arch,.72*gallery)
   const room=.88+.12*opening(s)-.18*covered
   const now=this.ctx.currentTime
   this.shade.frequency.setTargetAtTime(10500-7100*covered,now,.095)
   this.dry.gain.setTargetAtTime(room*focus,now,.11)
   this.reflections.gain.setTargetAtTime(.125*covered,now,.08)
   for(const key of this.tracks.keys()){
     if(!(key===left&&blend<1||key===right&&blend>0))this.fade(key)
   }
   if(blend<1)this.set(left,Math.cos(blend*Math.PI/2),s,b,x,speed)
   if(blend>0)this.set(right,Math.sin(blend*Math.PI/2),s,b,x,speed)
   // Decode the next district in advance, outside the audio callback.
   const next=surroundings(s+85,b)
   if(next.blend<1)this.load(next.left)
   if(next.blend>0)this.load(next.right)
   if(s>140&&s<=220)this.load('mercato')
   if(this.tracks.size)return true
   if((blend===1||this.cache.get(left)===false)&&(blend===0||this.cache.get(right)===false))return 'unavailable'
   return false
 }
 reset(){
   for(const track of this.tracks.values())track.source.stop()
   this.tracks.clear()
 }
}
