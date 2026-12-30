import {Soundscape} from './soundscape'
import {Footfalls,type Surface} from './footfalls'
import type {Branch,Dispatch} from './course'
// The same poses that drive the crowd also drive the listener. Only one
// murmur and the nearest heel strike are mixed, even in a packed square.
const clips=['piazza','passi','gallo','cable','courier'] as const
type Clip=typeof clips[number]
const steps=[.18,.74,1.27,1.82,2.34,2.84,3.4,3.94,4.52,5.04,5.6]
const pan=(dx:number)=>Math.max(-.55,Math.min(.55,dx*.13))
type Voice={node:AudioBufferSourceNode,gain:AudioParam,pan:AudioParam}

export class StreetSounds{
 private context?:AudioContext
 private master?:GainNode
 private landscape?:Soundscape
 private active=false
 private courierFailed=false
 get courierState(){return this.buffers.courier?'ready':this.courierFailed?'unavailable':'loading'}
 private buffers:Partial<Record<Clip,AudioBuffer>>={}
 private voices=new Set<Voice>()
 private crowd?:Voice
 private lastTalk=0
 private courier?:Footfalls
 private cable?:Voice
 private bird?:Voice
 private called=new WeakSet<object>()
 private stride=new WeakMap<object,number>()
 private nextStep=0
 private sample=0
 private foot=0
 private footPan=0
 private weight=0
 private balance=0
 private height=0
 private birdVolume=0
 private birdPan=0
 private rooster?:object

 // Fetch in parallel with the scene, but unlock audio only on a user gesture.
 private files=clips.map(async key=>{
   try{
     const response=await fetch('./assets/audio/firenze/'+key+'.mp3')
     if(response.ok)return await response.arrayBuffer()
   }catch{/* One missing clip must not disable the other sounds. */}
 })
 enable(volume:number){
   this.active=false
   if(!volume){
     void this.context?.suspend().catch(()=>{})
     return
   }
   if(!this.context){
     let ctx:AudioContext
     try{ctx=new AudioContext()}catch{this.courierFailed=true;return}
     this.context=ctx
     this.master=ctx.createGain()
     this.master.connect(ctx.destination)
     this.files.forEach(async(file,i)=>{
       const bytes=await file
       if(bytes)try{this.buffers[clips[i]]=await ctx.decodeAudioData(bytes)}catch{}
       if(clips[i]==='courier'&&!this.buffers.courier)this.courierFailed=true
     })
   }
   this.master!.gain.value=volume/100
   this.active=true
   void this.context.resume().catch(()=>{})
 }
 reset(newRun=true){
   this.courier=undefined
   this.landscape?.reset()
   for(const v of this.voices)v.node.stop()
   this.voices.clear()
   this.crowd=this.cable=this.bird=undefined
   if(newRun)this.called=new WeakSet()
   this.stride=new WeakMap()
   this.nextStep=0
 }
 private play(key:Clip,level:number,side:number,rate=1,offset=0,length?:number){
   const ctx=this.context,buffer=this.buffers[key]
   if(!ctx||!buffer||!this.master)return
   const node=ctx.createBufferSource(),gain=ctx.createGain(),panner=ctx.createStereoPanner()
   node.buffer=buffer
   node.loop=key==='piazza'
   node.playbackRate.value=rate
   gain.gain.value=level
   panner.pan.value=side
   node.connect(gain).connect(panner).connect(this.master)
   const voice={node,gain:gain.gain,pan:panner.pan}
   this.voices.add(voice)
   node.onended=()=>{
     this.voices.delete(voice)
     if(this.bird===voice)this.bird=undefined
     node.disconnect();gain.disconnect();panner.disconnect()
   }
   node.start(0,offset,length)
   return voice
 }
 begin(height:number){
   this.height=height
   this.foot=this.weight=this.balance=this.birdVolume=0
   this.rooster=undefined
 }
 person(actor:object,dx:number,dz:number,y:number,talking:boolean,cycle:number,motion:number){
   if(!this.active||dz>19)return
   const distance=Math.sqrt(dx*dx+dz*dz+(this.height-y)**2)
   if(talking&&distance<19){
     const weight=(1-distance/19)**2
     this.weight+=weight
     this.balance+=weight*pan(dx)
   }
   if(distance>10)return
   const heel=Math.floor(cycle*2),previous=this.stride.get(actor)
   this.stride.set(actor,heel)
   if(previous===undefined||Math.abs(heel-previous)!==1||motion<.28)return
   const level=Math.min(1,(10-distance)/6)*motion
   if(level>this.foot){this.foot=level;this.footPan=pan(dx)}
 }
 cock(group:object,dx:number,dz:number,speed:number){
   if(!this.active||dz>Math.min(36,1.55*speed+3)||dz< -10)return
   if(!this.called.has(group)&&dz>2)this.rooster=group
   const distance=Math.sqrt(dx*dx+dz*dz)
   this.birdVolume=Math.max(0,Math.min(1,(42-distance)/30,(dz+10)/9))
   this.birdPan=pan(dx)
 }
 runner(g:Dispatch,phase:number,material:Surface|undefined){
   const ctx=this.context
   if(!this.active||!ctx||!this.buffers.courier)return
   this.courier??=new Footfalls((level,side,rate,offset,length)=>{
     const voice=this.play('courier',level,side,rate,offset,length)
     if(!voice)return
     if(offset>=6.6){
       voice.gain.value=0
       voice.gain.setTargetAtTime(level,ctx.currentTime,.009)
     }
     return ()=>{
       voice.gain.setTargetAtTime(0,ctx.currentTime,.012)
       voice.node.stop(ctx.currentTime+.06)
     }
   })
   this.courier.update(g,phase,material,ctx.currentTime)
 }
 district(s:number,b:Branch,x:number,speed:number,onWire:boolean){
   if(!this.active||!this.context||!this.master)return
   this.landscape??=new Soundscape(this.context,this.master)
   // Make space for nearby speech and the cable, without altering the music.
   this.landscape.update(s,b,x,speed,onWire?.53:1-.23*Math.min(1,this.weight))
 }
 mix(onWire:boolean,speed:number){
   if(!this.active||!this.context)return
   const now=this.context.currentTime
   if(onWire&&!this.cable){
     this.cable=this.play('cable',1.22,0,Math.min(1.24,.84+speed*.016))
   }else if(!onWire&&this.cable){
     this.cable.gain.setTargetAtTime(0,now,.04)
     this.cable.node.stop(now+.22)
     this.cable=undefined
   }
   if(this.weight)this.lastTalk=now
   if(this.crowd&&now-this.lastTalk>1.3){
     this.crowd.node.stop()
     this.crowd=undefined
   }
   if(this.weight&&!this.crowd&&this.buffers.piazza){
     this.crowd=this.play('piazza',0,0,1,Math.random()*this.buffers.piazza.duration)
   }
   if(this.crowd){
     this.crowd.gain.setTargetAtTime(Math.min(1.34,Math.sqrt(this.weight)*1.13),now,.16)
     this.crowd.pan.setTargetAtTime(this.balance/(this.weight||1),now,.18)
   }
   if(this.rooster&&this.buffers.gallo){
     this.called.add(this.rooster)
     this.bird=this.play('gallo',0,this.birdPan,.94+Math.random()*.1)
   }
   if(this.bird){
     this.bird.gain.setTargetAtTime(this.birdVolume*.88,now,.09)
     this.bird.pan.setTargetAtTime(this.birdPan,now,.12)
   }
   if(this.foot&&now>=this.nextStep&&this.buffers.passi){
     this.sample=(this.sample+1+Math.floor(Math.random()*(steps.length-1)))%steps.length
     this.play('passi',this.foot,this.footPan,.91+Math.random()*.17,steps[this.sample],.31)
     this.nextStep=now+.14
   }
 }
}
