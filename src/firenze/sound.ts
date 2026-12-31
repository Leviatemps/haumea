import {Hooves} from './hooves'
import type {Craft,performance as actPose} from './artists'
import {Soundscape,cityLifeGain} from './soundscape'
import {Footfalls,type Surface} from './footfalls'
import type {Branch,Dispatch} from './course'
// The city and the player's actions have separate volume controls.
const clips=['piazza','passi','gallo','cable','courier','martello','carro','campana','cane','arti-strada','galop'] as const
type Clip=typeof clips[number]
const steps=[.18,.74,1.27,1.82,2.34,2.84,3.4,3.94,4.52,5.04,5.6]
const pan=(dx:number)=>Math.max(-.55,Math.min(.55,dx*.13))
type Voice={node:AudioBufferSourceNode,gain:AudioParam,pan:AudioParam}

export class StreetSounds{
 constructor(private initialContext?:AudioContext){}
 private context?:AudioContext
 private effects?:GainNode
 private city?:GainNode
 private music?:GainNode
 private connected=false
 private talking=[{weight:0,balance:0,last:0,voice:undefined as Voice|undefined},
                  {weight:0,balance:0,last:0,voice:undefined as Voice|undefined}]
 private strokes=new WeakMap<object,number>()
 private performanceCycles=new WeakMap<object,number>()
 private hammerSample=0
 private wheels?:Voice
 private cartGain=0
 private cartPan=0
 private cartRate=1
 private bellZone=0
 private landscape?:Soundscape
 private active=false
 private courierFailed=false
 get courierState(){return this.buffers.courier?'ready':this.courierFailed?'unavailable':'loading'}
 private buffers:Partial<Record<Clip,AudioBuffer>>={}
 private voices=new Set<Voice>()
 private courier?:Footfalls
 private onHorse=false
 private hooves?:Hooves
 private cable?:Voice
 private bird?:Voice
 private called=new WeakSet<object>()
 private stride=new WeakMap<object,number>()
 private nextStep=0
 private sample=0
 private foot=0
 private footPan=0
 private weight=0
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
 enable(volume:number,ambience=volume,music?:HTMLAudioElement,songLevel=0){
   this.active=false
   if(!volume&&!ambience&&!songLevel){
     void this.context?.suspend().catch(()=>{})
     return
   }
   if(!this.context){
     if(music)music.volume=songLevel/100
     let ctx:AudioContext
     try{ctx=this.initialContext??new AudioContext();this.initialContext=undefined}catch{this.courierFailed=true;return}
     this.context=ctx
     this.effects=ctx.createGain()
     this.city=ctx.createGain()
     this.effects.connect(ctx.destination)
     this.city.connect(ctx.destination)
     this.files.forEach(async(file,i)=>{
       const bytes=await file
       if(bytes)try{this.buffers[clips[i]]=await ctx.decodeAudioData(bytes)}catch{}
       if(clips[i]==='courier'&&!this.buffers.courier)this.courierFailed=true
     })
   }
   this.effects!.gain.value=volume/100
   this.city!.gain.value=ambience/100
   // Some mobile browsers ignore HTMLMediaElement.volume. Keep one
   // media source for the lifetime of the song, including pauses.
   if(music&&!this.connected){
     this.connected=true
     try{
       const gain=this.context.createGain()
       gain.connect(this.context.destination)
       this.context.createMediaElementSource(music).connect(gain)
       this.music=gain
       music.volume=1
     }catch{/* Fall back to the element volume where supported. */}
   }
   if(this.music)this.music.gain.value=songLevel/100
   else if(music)music.volume=songLevel/100
   this.active=!!(volume||ambience)
   void this.context.resume().catch(()=>{})
 }
 reset(newRun=true){
   this.courier=undefined
   this.hooves=undefined
   this.onHorse=false
   this.landscape?.reset()
   for(const v of this.voices)v.node.stop()
   this.voices.clear()
   this.cable=this.bird=this.wheels=undefined
   for(const side of this.talking){side.voice=undefined;side.last=0}
   this.performanceCycles=new WeakMap()
   this.strokes=new WeakMap()
   if(newRun)this.bellZone=0
   if(newRun)this.called=new WeakSet()
   this.stride=new WeakMap()
   this.nextStep=0
 }
 private play(key:Clip,level:number,side:number,rate=1,offset=0,length?:number,delay=0){
   const ctx=this.context,buffer=this.buffers[key]
   const bus=key==='courier'||key==='cable'||key==='galop'?this.effects:this.city
   if(!ctx||!buffer||!bus)return
   const node=ctx.createBufferSource(),gain=ctx.createGain(),panner=ctx.createStereoPanner()
   node.buffer=buffer
   node.loop=key==='piazza'||key==='carro'
   node.playbackRate.value=rate
   gain.gain.value=level
   panner.pan.value=side
   node.connect(gain).connect(panner).connect(bus)
   const voice={node,gain:gain.gain,pan:panner.pan}
   this.voices.add(voice)
   node.onended=()=>{
     this.voices.delete(voice)
     if(this.bird===voice)this.bird=undefined
     node.disconnect();gain.disconnect();panner.disconnect()
   }
   node.start(delay?ctx.currentTime+delay:0,offset,length)
   return voice
 }
 begin(height:number){
   this.height=height
   this.foot=this.weight=this.cartGain=this.birdVolume=0
   for(const side of this.talking)side.balance=side.weight=0
   this.rooster=undefined
 }
 person(actor:object,dx:number,dz:number,y:number,talking:boolean,cycle:number,motion:number,emphasis=1){
   if(!this.active||dz>19)return
   const distance=Math.sqrt(dx*dx+dz*dz+(this.height-y)**2)
   if(talking&&distance<19&&emphasis>0){
     const side=this.talking[dx<0?0:1]
     const weight=(1-distance/19)**2*(.12+.88*emphasis)
     this.weight+=weight
     side.weight+=weight
     side.balance+=weight*pan(dx)
   }
   if(distance>10)return
   const heel=Math.floor(cycle*2),previous=this.stride.get(actor)
   this.stride.set(actor,heel)
   if(previous===undefined||Math.abs(heel-previous)!==1||motion<.28)return
   const level=Math.min(1,(10-distance)/6)*motion
   if(level>this.foot){this.foot=level;this.footPan=pan(dx)}
 }
 // A stroke crosses the nail at 97% of its cycle. Skip rests and
 // newly visible workers, including the first frame after unmuting.
 hammer(actor:object,dx:number,dz:number,cycle:number,active:number){
   if(!this.active||Math.abs(dz)>20)return
   const strike=Math.floor(cycle+.03)
   const previous=this.strokes.get(actor)
   this.strokes.set(actor,strike)
   if(previous===undefined||strike!==previous+1||active<.6)return
   const near=Math.max(0,1-Math.hypot(dx,dz)/20)
   if(!near)return
   this.hammerSample=(this.hammerSample+1+Math.floor(Math.random()*3))%4
   this.play('martello',.92*near*near,pan(dx),.96+.08*Math.random(),this.hammerSample*.4,.39)
 }
 cart(dx:number,dz:number,velocity:number){
   if(!this.active)return
   const near=Math.max(0,1-Math.hypot(dx,dz)/26)
   this.cartGain=.76*near*near
   this.cartPan=pan(dx)
   this.cartRate=Math.max(.78,Math.min(1.18,.61+.15*velocity))
 }
 private toll(s:number,x:number){
   // One distant toll above the roofs, one much closer to the dome.
   const zone=s>=45&&s<116?1:s>=3880&&s<3980?2:0
   if(!zone){this.bellZone=0;return}
   if(zone===this.bellZone||!this.buffers.campana)return
   this.bellZone=zone
   this.play('campana',zone===1?.26:.67,pan(-3.7-x),.97+.045*Math.random())
 }
 // The file contains three claps, two silk swishes and one brush stroke.
 // Anticipate the transients in the recordings. A paused or newly visible
 // performer cannot play missed beats all at once.
 art(actor:object,craft:Craft,dx:number,dz:number,p:ReturnType<typeof actPose>,id:number){
   if(!this.active||craft==='juggler'||dz< -3||dz>19)return
   const hands=craft==='audience',silk=craft==='flag'
   const cycle=Math.floor(hands?p.clap+.17:silk?p.arc/Math.PI-.255:p.stroke-.035)
   const last=this.performanceCycles.get(actor)
   this.performanceCycles.set(actor,cycle)
   if(last===undefined||cycle!==last+1||hands&&p.clapping<.48)return
   const strength=Math.min(1,Math.max(0,(16-Math.hypot(dx,dz))/10))
   if(!strength)return
   const sample=Math.abs(id+cycle)
   const offset=hands?[.039,.36,.708][sample%3]:silk?.9+.61*(sample%2):2.12
   const length=hands?.162:silk?.57:1.074
   this.play('arti-strada',strength*(hands?.34:silk?.54:.49),pan(dx),.95+.022*(sample%6),offset,length)
 }
 bark(group:object,dx:number,dz:number,tone:number){
   if(!this.active||this.called.has(group)||!this.buffers.cane)return
   this.called.add(group)
   const distance=Math.hypot(dx,dz)
   const start=[0,1.89,3.01][tone%3]
   this.play('cane',.64*Math.min(1,6/distance),pan(dx),.84+.054*tone,start,start?.42:.72)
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
   if(this.active&&ctx&&this.effects&&g.s>=2550&&g.s<2918){
     this.hooves??=new Hooves((...strike)=>this.play('galop',...strike))
     this.hooves.step(g,material)
     const aboard=(g.vault&&g.mountPhase>0)||g.riding||g.leaving
     if(aboard!==this.onHorse){
       this.onHorse=aboard
       this.courier=undefined
       // The courier bank includes cloth movement and a boot landing.
       if(aboard)this.play('courier',.36,.06,1.08,4.8,.495)
       else this.play('courier',.47,-.07,.97,5.8,.397)
     }
     if(aboard)return
   }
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
   if(!this.active||!this.context||!this.city)return
   this.landscape??=new Soundscape(this.context,this.city)
   this.toll(s,x)
   const focus=onWire?.53:1-.26*Math.min(1,this.weight+this.cartGain)
   return this.landscape.update(s,b,x,speed,focus)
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
   // Independent takes from the crowd recording keep opposite sides
   // audible even when two groups are equally close.
   for(const side of this.talking){
     if(side.weight)side.last=now
     if(side.voice&&now-side.last>1.3){
       side.voice.node.stop()
       side.voice=undefined
     }
     if(side.weight&&!side.voice&&this.buffers.piazza){
       side.voice=this.play('piazza',0,side.balance/side.weight,.965+.07*Math.random(),Math.random()*this.buffers.piazza.duration)
     }
     if(side.voice){
       const level=Math.sqrt(side.weight/Math.max(1,this.weight))
       side.voice.gain.setTargetAtTime(level*cityLifeGain,now,.095)
       if(side.weight)side.voice.pan.setTargetAtTime(side.balance/side.weight,now,.08)
     }
   }
   if(this.cartGain&&!this.wheels&&this.buffers.carro)
     this.wheels=this.play('carro',0,this.cartPan,this.cartRate,Math.random()*this.buffers.carro.duration)
   if(this.wheels){
     this.wheels.gain.setTargetAtTime(this.cartGain,now,.085)
     this.wheels.pan.setTargetAtTime(this.cartPan,now,.064)
     this.wheels.node.playbackRate.setTargetAtTime(this.cartRate,now,.12)
     if(!this.cartGain){
       this.wheels.node.stop(now+.39)
       this.wheels=undefined
     }
   }
   if(this.rooster&&this.buffers.gallo){
     this.called.add(this.rooster)
     this.bird=this.play('gallo',0,this.birdPan,.94+Math.random()*.1)
   }
   if(this.bird){
     this.bird.gain.setTargetAtTime(this.birdVolume*.88*cityLifeGain,now,.09)
     this.bird.pan.setTargetAtTime(this.birdPan,now,.12)
   }
   if(this.foot&&now>=this.nextStep&&this.buffers.passi){
     this.sample=(this.sample+1+Math.floor(Math.random()*(steps.length-1)))%steps.length
     this.play('passi',this.foot,this.footPan,.91+Math.random()*.17,steps[this.sample],.31)
     this.nextStep=now+.14
   }
 }
}
