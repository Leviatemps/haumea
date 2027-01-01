import {bund} from './transfer'
import {Footfalls} from '../firenze/footfalls'
import {settings} from '../config'
import {entry,exit,garden,smooth,type Run} from './course'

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
 private wheels?:AudioBufferSourceNode
 private rolling=false
 private loaded=false
 private lift=false
 private tether=false
 private hearts=3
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
   for(const name of ['piazza','courier','mura','cable','rotor']){
     fetch(name==='rotor'?'./assets/shanghai/rotor.mp3':'./assets/audio/firenze/'+name+'.mp3').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(buffer=>{
       this.sounds.set(name,buffer)
       if(name==='courier')return
       const src=ctx.createBufferSource(),g=ctx.createGain()
       src.buffer=buffer;g.gain.value=0;src.loop=true
       src.connect(g).connect(this.out!);src.start()
       if(name==='rotor')this.rotor=src
       this.beds.set(name,g)
     }).catch(()=>{})
   }
 }
 // Filtered pavement noise with pairs of small impacts, one per truck.
 private wheelBed(ctx:AudioContext){
   const buffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
   const samples=buffer.getChannelData(0)
   let low=0,high=0
   for(let i=0;i<samples.length;i++){
     const t=i/samples.length,noise=Math.random()*2-1
     low+=.032*(noise-low);high+=.19*(noise-high)
     const joint=(t*3)%1
     const impact=Math.exp(-joint*51)+.75*Math.exp(-((joint+.88)%1)*51)
     samples[i]=(.91*low+.13*high)*(1+1.6*impact)
   }
   const src=ctx.createBufferSource(),gain=ctx.createGain()
   src.buffer=buffer;src.loop=true;gain.gain.value=0
   src.connect(gain).connect(this.out!);src.start()
   this.beds.set('wheels',gain)
   this.wheels=src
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
   const now=this.ctx.currentTime
   const rolling=g.skating&&!g.jumps
   if(rolling&&!this.wheels)this.wheelBed(this.ctx)
   if(rolling&&!this.rolling)this.tone(173,57,.093,.15)
   if(rolling)this.wheels?.playbackRate.setTargetAtTime(g.speed/15,now,.08)
   if(rolling!==this.rolling)this.beds.get('wheels')?.gain.setTargetAtTime(rolling?.32:0,now,.032)
   this.rolling=rolling
   const power=smooth(g.transfer,2.4,5.3)-smooth(g.transfer,12.7,15.1)
   const level=smooth(g.distance,bund-55,bund-4)*(1-smooth(g.distance,bund+2,bund+59))
   this.beds.get('rotor')?.gain.setTargetAtTime(level*(.46+.14*power),now,.132)
   this.rotor?.playbackRate.setTargetAtTime(.924+.107*power,now,.22)
   this.beds.get('piazza')?.gain.setTargetAtTime(.46*(1-smooth(g.distance,entry-20,entry+16)),now,.21)
   this.beds.get('mura')?.gain.setTargetAtTime(.13+smooth(g.distance,exit-30,exit)*.35+(g.flying?.36:0),now,.21)
   this.beds.get('cable')?.gain.setTargetAtTime(g.attached?.49:g.elevator?.15:0,now,.08)
   if(this.lift&&!g.elevator)this.tone(760,745,.63,.1)
   if(!this.tether&&g.attached)this.tone(460,84,.18,.12)
   if(g.hearts<this.hearts)this.tone(145,38,.3,.28)
   this.lift=g.elevator;this.tether=g.attached;this.hearts=g.hearts
   this.foot.update({jumpTime:g.jumps,doubleJump:g.jumps>1,slide:g.slide,y:g.y,flying:g.flying,speed:g.speed},phase,g.elevator||g.airborne||g.skating?undefined:garden(g.distance)?'wood':'stone',now)
 }
}
