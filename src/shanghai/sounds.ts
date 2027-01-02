import {pickup,dropoff,saddle} from './scooter'
import {StreetVoices} from './voices'
import {platformCueIndex,platformCues} from './lineTwo'
import {acoustics} from './acoustics'
import {SkateAudio} from './skateAudio'
import {bund,flightMix} from './transfer'
import {FlightAudio} from './flightAudio'
import {Footfalls} from '../firenze/footfalls'
import {settings} from '../config'
import {exit,garden,smooth,skateJump,type Run} from './course'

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
 private roadPan?:StereoPannerNode
 private drive?:{source:AudioBufferSourceNode,filter:BiquadFilterNode,level:GainNode,echo:GainNode}
 private gearPan?:StereoPannerNode
 private rotor?:AudioBufferSourceNode
 private rotorPan?:StereoPannerNode
 private flight?:FlightAudio
 private skate?:SkateAudio
 private loaded=false
 private lift=false
 private tether=false
 private hearts=3
 private lastDistance=0
 private voices=new StreetVoices()
 private tail?:number
 finish(g:Run){
   // Let the last pedestrian finish speaking even on the third impact.
   if(!this.ctx||!g.bump||g.distance-g.bump.s>2||settings.muted)return this.enable(false)
   for(const gain of this.beds.values())gain.gain.setTargetAtTime(0,this.ctx.currentTime,.075)
   this.tail=window.setTimeout(()=>this.enable(false),2020)
 }
 private run?:Run
 private railSources=new Set<AudioBufferSourceNode>()
 constructor(private ctx?:AudioContext){}
 enable(play:boolean){
   window.clearTimeout(this.tail)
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
   for(const name of ['passants','courier','mura','cable','rotor','arrival','brakes','doors','avenue']){
     const station=platformCues.some(c=>c.clip===name)
     fetch(name==='passants'||name==='rotor'||name==='avenue'||station?'./assets/shanghai/'+name+'.mp3':'./assets/audio/firenze/'+name+'.mp3').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(buffer=>{
       this.sounds.set(name,buffer)
       if(name==='passants'||name==='courier'||station)return
       const src=ctx.createBufferSource(),g=ctx.createGain()
       src.buffer=buffer;g.gain.value=0;src.loop=true
       if(name==='avenue'){
         // A second, low-passed copy of the street recording overhead.
         // Its two short reflections die away at the lilong entrance.
         const low=ctx.createBiquadFilter(),deck=ctx.createGain()
         low.type='lowpass';low.frequency.value=185;low.Q.value=.74
         deck.gain.value=0;src.connect(low).connect(deck).connect(this.out!)
         this.beds.set('deck',deck)
         for(const delay of [.087,.173]){
           const echo=ctx.createDelay(),send=ctx.createGain()
           echo.delayTime.value=delay;send.gain.value=delay<.1?.39:.18
           deck.connect(echo).connect(send).connect(this.out!)
         }
         this.roadPan=ctx.createStereoPanner()
         src.connect(g).connect(this.roadPan).connect(this.out!)
       }else if(name==='rotor'){
         this.rotorPan=ctx.createStereoPanner()
         src.connect(g).connect(this.rotorPan).connect(this.out!)
       }else src.connect(g).connect(this.out!)
       src.start()
       if(name==='cable'){
         const gear=ctx.createBufferSource(),volume=ctx.createGain()
         gear.buffer=buffer;gear.loop=true;gear.playbackRate.value=.71;volume.gain.value=0
         this.gearPan=ctx.createStereoPanner()
         gear.connect(volume).connect(this.gearPan).connect(this.out!)
         gear.start();this.beds.set('gear',volume)
       }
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
     this.voices.reset(ctx)
     this.hearts=g.hearts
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
 // Resample the low end of the road recording. The rolling pitch follows
 // actual wheel speed, with a single short reflection inside the tunnel.
 private motor(g:Run,now:number){
   const ctx=this.ctx!,s=g.distance,buffer=this.sounds.get('avenue')
   if(!buffer||s<pickup-9||s>dropoff+21){
     if(this.drive){
       this.drive.level.gain.setTargetAtTime(0,now,.024)
       this.drive.source.stop(now+.16)
       this.drive=undefined
     }
     return
   }
   if(!this.drive){
     const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
     const level=ctx.createGain(),echo=ctx.createGain(),delay=ctx.createDelay()
     filter.type='bandpass';filter.Q.value=1.62
     level.gain.value=echo.gain.value=0
     source.loop=true;source.buffer=buffer
     source.connect(filter).connect(level).connect(this.out!)
     delay.delayTime.value=.093
     level.connect(delay).connect(echo).connect(this.out!)
     source.start()
     this.drive={source,filter,level,echo}
   }
   const {source,filter,level,echo}=this.drive
   const power=Math.min(1,g.speed/33.33)*(1-.27*g.braking)
   const tunnel=smooth(s,4645,4656)*(1-smooth(s,4754,4765))
   const fade=smooth(s,pickup-7,pickup)*(1-smooth(s,dropoff,dropoff+16))
   source.playbackRate.setTargetAtTime(.57+power*.77,now,.096)
   filter.frequency.setTargetAtTime(89+power*148,now,.079)
   level.gain.setTargetAtTime(fade*(.26+power*.51),now,.07)
   echo.gain.setTargetAtTime(.39*tunnel,now,.1)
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
   this.voices.update(g,this.ctx,this.out,this.sounds.get('passants'))
   const now=this.ctx.currentTime
   if(!this.skate&&(g.skating||g.distance>=skateJump-22&&g.distance<skateJump))this.skate=new SkateAudio(this.ctx,this.out)
   this.skate?.update(g)
   this.motor(g,now)
   const sound=flightMix(g.distance,g.transfer)
   if(!this.flight&&g.distance>bund-86&&g.distance<=bund)this.flight=new FlightAudio(this.ctx,this.out)
   this.flight?.update(g,sound)
   this.beds.get('rotor')?.gain.setTargetAtTime(sound.level,now,.132)
   this.rotor?.playbackRate.setTargetAtTime(sound.rate,now,.22)
   this.rotorPan?.pan.setTargetAtTime(sound.pan,now,.14)
   const mix=acoustics(g),{tunnel}=mix
   this.beds.get('avenue')?.gain.setTargetAtTime(mix.ambient,now,.14)
   this.beds.get('deck')?.gain.setTargetAtTime(mix.overhead*.58,now,.079)
   this.roadPan?.pan.setTargetAtTime(mix.pan,now,.089)
   this.beds.get('gear')?.gain.setTargetAtTime(mix.mechanism+mix.motor,now,.12)
   this.gearPan?.pan.setTargetAtTime(mix.motor&&g.next?.scene!=='robot'?.52:mix.direction,now,.073)
   this.beds.get('mura')?.gain.setTargetAtTime(sound.city*(.13*(1-tunnel)+smooth(g.distance,exit-30,exit)*.35+(g.flying?.36:0)),now,.21)
   this.beds.get('cable')?.gain.setTargetAtTime(mix.cable,now,.08)
   if(this.lift&&!g.elevator)this.tone(760,745,.63,.1)
   if(!this.tether&&g.attached)this.tone(460,84,.18,.12)
   if(g.hearts<this.hearts)this.tone(145,38,.3,.28)
   this.lift=g.elevator;this.tether=g.attached;this.hearts=g.hearts
   this.foot.update({jumpTime:g.jumps,doubleJump:g.jumps>1,slide:g.slide,y:g.y,flying:g.flying,speed:g.speed},phase,g.elevator||g.airborne||g.skating||saddle(g.distance)>.38?undefined:garden(g.distance)?'wood':tunnel>.5?'tile':'stone',now)
 }
}
