import {clamp,type Run} from './course'

// Two banks of six independent takes. Never loop the sprite. A complete
// exchange is ordered so the reply always belongs to the question.
export const takes=[
 '那边有家面馆。','地铁站怎么走？','快点，车来了！','哎！你瞎啊？','喂！混蛋！','走路看着点儿！',
 '走，去尝尝吧。','就在前面，左转。','等我一下！','哎呀！你有病啊？','你这笨蛋！','小心点啊！'
]
const lengths=[1.68,1.76,1.82,1.70,1.71,1.85,1.75,1.74,1.04,1.89,1.28,1.41]
export type Line={take:number,pan:number,level:number,delay:number}
export class Dialogue{
 private seen?:Run['bump']
 private next=0
 private topic=-1
 private last=[-1,-1]
 private encounter=-1
 sample(g:Run,now:number):Line[]|undefined{
   const b=g.bump
   if(b&&b!==this.seen&&g.distance-b.s<3&&b.female!==undefined){
     this.seen=b
     const bank=Number(b.female)
     let line=(Math.floor(b.s)+g.seed+b.index)%3
     if(line===this.last[bank])line=(line+1)%3
     this.last[bank]=line
     this.next=now+5
     return [{take:6*bank+3+line,pan:b.side,level:.88,delay:.035}]
   }
   const a=g.conversation
   if(!a||now<this.next||a.meeting===this.encounter||g.distance-a.s>1||
      g.distance>642&&g.distance<1100||g.elevator||g.airborne||g.invulnerable>0)return
   this.encounter=a.meeting
   const seed=Math.floor(a.meeting*37)+g.seed*71
   let topic=seed%3
   if(topic===this.topic)topic=(topic+1+seed%2)%3
   this.topic=topic
   this.next=now+8.5+seed%59*.1
   const pan=clamp(a.x*.112,-.67,.67)
   return [{take:topic,pan,level:.49,delay:0},
     {take:6+topic,pan:pan*.84,level:.37,delay:lengths[topic]+.09+seed%7*.031}]
 }
}

export class StreetVoices{
 private active=new Set<AudioBufferSourceNode>()
 private script=new Dialogue()
 private bus?:GainNode
 reset(ctx:AudioContext){
   this.stop(ctx)
   this.script=new Dialogue()
 }
 private stop(ctx:AudioContext){
   if(this.bus)this.bus.gain.setTargetAtTime(0,ctx.currentTime,.009)
   for(const a of this.active)a.stop(ctx.currentTime+.033)
   this.active.clear()
 }
 update(g:Run,ctx:AudioContext,out:GainNode,buffer?:AudioBuffer){
   if(!buffer)return
   const lines=this.script.sample(g,ctx.currentTime)
   if(!lines)return
   this.stop(ctx)
   const bus=this.bus=ctx.createGain()
   bus.connect(out)
   for(const line of lines){
     const {take,pan,level,delay}=line
     const src=ctx.createBufferSource(),gain=ctx.createGain(),p=ctx.createStereoPanner()
     src.buffer=buffer
     const start=ctx.currentTime+delay,d=lengths[take]
     p.pan.value=pan
     gain.gain.setValueAtTime(0,start)
     gain.gain.linearRampToValueAtTime(level,start+.075)
     gain.gain.setValueAtTime(level,start+d*.57)
     gain.gain.linearRampToValueAtTime(0,start+d)
     src.connect(gain).connect(p).connect(bus)
     this.active.add(src)
     src.onended=()=>this.active.delete(src)
     src.start(start,2*take,d)
   }
 }
}
