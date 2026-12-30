import type {Branch,Dispatch} from './course'
import type {Impression} from './patina'

// Order of the four sets of strikes and skids in courier.mp3.
export const surfaces=['tile','stone','wood','earth'] as const
export type Surface=typeof surfaces[number]
const key=(s:number,b:Branch)=>Math.floor(s/2)*3+1+b

// Index the two-metre panels as the renderer builds them. No raycasts or
// duplicated fork rules. A missing panel (a roof gap) has no footfalls.
export class Footing{
 private panels:Surface[]=[]
 private soft=new Map<number,{x:number,s:number,w:number,d:number}>()
 panel(s:number,b:Branch,material:Surface){this.panels[key(s,b)]=material}
 deposit(s:number,b:Branch,x:number,m:Impression){
   if(['gravel','mud','silt','leaves','moss','sawdust','hay'].includes(m.kind))
     this.soft.set(key(s,b),{x,s:s+m.ds,w:m.w*.5+.1,d:m.d*.5+.14})
 }
 at(s:number,b:Branch,x:number):Surface|undefined{
   let i=key(s,b)
   if(b&&!this.panels[i])i=key(s,0)
   const m=this.soft.get(i)
   if(m&&Math.abs(m.x-x)<m.w&&Math.abs(m.s-s)<m.d)return 'earth'
   return this.panels[i]
 }
}

type Motion=Pick<Dispatch,'jumpTime'|'doubleJump'|'flying'|'y'|'slide'|'speed'>
type Stop=()=>void
type Play=(gain:number,pan:number,rate:number,offset:number,length:number)=>Stop|undefined

export class Footfalls{
 private lastHeel=-1
 private lastSample=-1
 private next=0
 private air=0
 private peak=0
 private slide=0
 private floor?:Surface
 private fade?:Stop
 constructor(private play:Play){}
 private strike(material:Surface,gain:number,side:number,rate:number){
   // A different recording at each contact, even at constant speed.
   this.lastSample=(this.lastSample+1+Math.floor(Math.random()*3))%4
   this.play(gain,side,rate*(.965+Math.random()*.07),surfaces.indexOf(material)*1.2+this.lastSample*.3,.297)
 }
 update(g:Motion,phase:number,material:Surface|undefined,now:number){
   const air=g.flying?1:g.jumpTime?g.doubleJump?2:1:0
   const pace=Math.max(0,Math.min(1,(g.speed-10)/10))
   const rate=.98+.065*pace
   const slide=air||!material?0:g.slide
   if(this.fade&&(!slide||slide>this.slide||material!==this.floor)){
     this.fade()
     this.fade=undefined
   }
   if(air){
     if(!this.air&&material)this.strike(material,.41,0,rate)
     if(air!==this.air)this.play(air===2?.52:.46,0,.94+.09*Math.random(),air===2?5.3:4.8,.495)
     this.peak=Math.max(g.y,this.peak)
   }else if(this.air){
     const weight=Math.min(1,this.peak/3)
     if(material){
       this.strike(material,.55+.29*weight,0,rate-.07)
       this.play(.14+.34*weight,0,1.08-.18*weight,weight>.75?6.2:5.8,.397)
     }
     this.next=now+.14
     this.peak=0
   }
   if(slide&&material&&!this.fade){
     // Pick up the tail on a material change, without a second attack.
     const left=Math.min(.86,slide)
     this.fade=this.play(.38+.09*pace,0,1,6.6+surfaces.indexOf(material)*.9+.86-left,left)
   }
   // The lowest point of each boot in Sprint_Loop is at 1/32 and 17/32.
   const heel=air||slide||phase<0?-1:Math.floor((phase-1/32)*2)&1
   if(heel>=0&&this.lastHeel>=0&&this.lastHeel!==heel&&now>=this.next&&material){
     this.strike(material,.49+.095*pace,heel?.065:-.065,rate)
     this.next=now+.125
   }
   this.lastHeel=heel
   this.air=air
   this.floor=material
   this.slide=slide
 }
}
