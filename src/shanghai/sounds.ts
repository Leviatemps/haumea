import {platformCueIndex,platformCues} from './lineTwo'
import {underground,onboard} from './metroPath'
import {SkateAudio} from './skateAudio'
import {bund} from './transfer'
import {Footfalls} from '../firenze/footfalls'
import {settings} from '../config'
import {entry,exit,garden,smooth,skateJump,type Run} from './course'

// Reuse the project's field recordings. All clips follow the effects slider.
export class ShanghaiSounds{
 private out?:GainNode
 private sounds=new Map<string,AudioBuffer>()
 private beds=new Map<string,GainNode>()
 private foot=new Footfalls((level,pan,rate,at,length)=>{
   const ctx=this.ctx,b=this.sounds.get('courier')
   if(!ctx||!b)return
   const player=ctx.createBufferSource(),gain=ctx.createGain(),p=ctx.createStereoPanner()
   gain.gain.value=level;p.pan.value=pan;player.buffer=b;player.playbackRate.value=rate
   player.connect(gain).connect(p).connect(this.out!)
   player.start(0,at,length)
   return ()=>{gain.gain.setTargetAtTime(0,ctx.currentTime,.015);player.stop(ctx.currentTime+.06)}
 })
 private rotor?:AudioBufferSourceNode
 private skate?:SkateAudio
 private loaded=false
 private lift=false
 private tether=false
 private hearts=3
 private lastDistance=0
 private run?:Run
 private railSources=new Set<AudioBufferSourceNode>()
 constructor(private ctx?:AudioContext){}
 enable(play:boolean){
   if(!play||settings.muted){
     if(this.ctx)void this.ctx.suspend().catch(()=>{})
     return
   }
   if(!window.AudioContext)return
   try{this.ctx??=new AudioContext()}catch{return}
   const ctx=this.ctx
   void ctx.resume().catch(()=>{})
   if(!this.out){this.out=ctx.createGain();this.out.connect(ctx.destination)}
   this.out.gain.value=settings.sfx/100
   if(this.loaded)return
   this.loaded=true
   for(const name of ['piazza','courier','mura','cable','rotor','arrival','brakes','doors']){
     const station=platformCues.some(c=>c.clip===name)
     fetch(name==='rotor'||station?'./assets/shanghai/'+name+'.mp3':'./assets/audio/firenze/'+name+'.mp3').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(buffer=>{
       this.sounds.set(name,buffer)
       if(name==='courier'||station)return
       const src=ctx.createBufferSource(),g=ctx.createGain()
       src.buffer=buffer;g.gain.value=0;src.loop=true
       src.connect(g).connect(this.out!);src.start()
       if(name==='rotor')this.rotor=src
       this.beds.set(name,g)
     }).catch(()=>{})
   }
 }
 private platform(g:Run){
   const ctx=this.ctx!
   if(g!==this.run||g.distance<this.lastDistance){
     for(const source of this.railSources)source.stop()
     this.railSources.clear()
     this.run=g
     this.lastDistance=g.distance
   }
   const index=platformCueIndex(this.lastDistance,g.distance)
   this.lastDistance=g.distance
   if(index<0)return
   const c=platformCues[index],buffer=this.sounds.get(c.clip)
   if(!buffer)return
   const source=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
   gain.gain.value=c.level
   pan.pan.value=c.clip==='arrival'?-.11:c.clip==='brakes'?.39:.13
   source.buffer=buffer
   source.connect(gain).connect(pan).connect(this.out!)
   this.railSources.add(source)
   source.onended=()=>this.railSources.delete(source)
   source.start(0,c.offset,c.duration)
 }
 private tone(start:number,end:number,duration:number,level:number){
   const ctx=this.ctx!,t=ctx.currentTime
   const osc=ctx.createOscillator(),gain=ctx.createGain()
   osc.frequency.setValueAtTime(start,t);osc.frequency.exponentialRampToValueAtTime(end,t+duration)
   gain.gain.value=0;gain.gain.linearRampToValueAtTime(level,t+.012)
   gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
   osc.connect(gain).connect(this.out!)
   osc.start();osc.stop(t+duration)
 }
 update(g:Run,phase:number){
   if(!this.ctx||!this.out||settings.muted)return
   this.platform(g)
   const now=this.ctx.currentTime
   if(!this.skate&&(g.skating||g.distance>=skateJump-22&&g.distance<skateJump))this.skate=new SkateAudio(this.ctx,this.out)
   this.skate?.update(g)
   const power=smooth(g.transfer,2.4,5.3)-smooth(g.transfer,12.7,15.1)
   const level=smooth(g.distance,bund-55,bund-4)*(1-smooth(g.distance,bund+2,bund+59))
   this.beds.get('rotor')?.gain.setTargetAtTime(level*(.46+.14*power),now,.132)
   this.rotor?.playbackRate.setTargetAtTime(.924+.107*power,now,.22)
   const tunnel=underground(g.distance),car=onboard(g.distance)
   this.beds.get('piazza')?.gain.setTargetAtTime((.46-.18*tunnel-.18*car)*(1-smooth(g.distance,entry-20,entry+16)),now,.21)
   this.beds.get('mura')?.gain.setTargetAtTime(.13*(1-tunnel)+smooth(g.distance,exit-30,exit)*.35+(g.flying?.36:0),now,.21)
   this.beds.get('cable')?.gain.setTargetAtTime(g.attached?.49:g.elevator?.15:.12*tunnel+.13*car,now,.08)
   if(this.lift&&!g.elevator)this.tone(760,745,.63,.1)
   if(!this.tether&&g.attached)this.tone(460,84,.18,.12)
   if(g.hearts<this.hearts)this.tone(145,38,.3,.28)
   this.lift=g.elevator;this.tether=g.attached;this.hearts=g.hearts
   this.foot.update({jumpTime:g.jumps,doubleJump:g.jumps>1,slide:g.slide,y:g.y,flying:g.flying,speed:g.speed},phase,g.elevator||g.airborne||g.skating?undefined:garden(g.distance)?'wood':'stone',now)
 }
}
