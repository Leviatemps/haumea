import {ease,type Dispatch} from './course'
import {hoofBeats,stride,relay} from './ride'
import {horseTrack} from './relayMotion'
import type {Surface} from './footfalls'

const weights=[1,.65,.95,.76]
type Strike=(level:number,side:number,rate:number,offset:number,length:number,delay:number)=>void

// The eight isolated shoe strikes in galop.mp3 occupy 180 ms each.
// Replay contacts in order within a frame, including on slow devices.
export class Hooves{
 private last=-1
 private airborne=false
 private sample=0
 constructor(private play:Strike){}
 step(g:Dispatch,surface?:Surface){
   const track=horseTrack(g)
   const before=this.last,air=this.airborne
   this.last=track?.travel??-1
   this.airborne=g.riding&&g.jumpTime>0
   if(!track||before<0||this.airborne)return
   const {travel,x,at}=track
   const delta=travel-before
   if(delta<=0||delta>2.6)return
   const distance=Math.hypot(x-g.x,at-g.s)
   const level=.42*ease(g.s,2550,2566)*(1-ease(distance,1,18))*
     (1-ease(g.s,g.mountAt?relay.end:relay.last,g.mountAt?2916:2606))
   if(level<=0)return
   const pan=Math.max(-.55,Math.min(.55,(x-g.x)*.14))
   const ground=g.riding?surface??'wood':'stone'
   const tone=ground==='wood'?.77:ground==='earth'?.69:ground==='tile'?1.04:.91
   const contact=(foot:number,weight:number,delay:number)=>{
     this.sample=(this.sample+1+Math.floor(Math.random()*7))%8
     const rate=tone*(.93+.036*foot+.044*Math.random())
     this.play(level*weight*(ground==='earth'?.68:1),pan+(foot%2?.052:-.052),rate,this.sample*.18,.176,delay)
   }
   if(air){
     // Both forefeet absorb the landing. Do not replay airborne beats.
     contact(2,1.28,0)
     contact(3,.84,.042)
     return
   }
   for(let cycle=Math.floor(before/stride);cycle<=Math.floor(travel/stride);cycle++){
     for(let i=0;i<4;i++){
       const hit=(cycle+hoofBeats[i])*stride
       if(hit>before&&hit<=travel)contact(i,weights[i],(hit-before)/g.speed)
     }
   }
 }
}
