import type {Action} from '../sim'

export const finish=600
export const fork=220
export const laneWidth=1.95
export type Branch=-1|0|1
export const ease=(s:number,a:number,b:number)=>{
 const t=Math.max(0,Math.min(1,(s-a)/(b-a)))
 return t*t*(3-2*t)
}
export const split=(s:number)=>ease(s,fork,248)*(1-ease(s,326,354))
export const center=(s:number,path:Branch)=>split(s)*path*5
export const level=(s:number,path:Branch=0)=>
  -11*ease(s,154,209)+11*ease(s,388,452)+
  (path===1?2.45*ease(s,247,268)*(1-ease(s,305,326)):0)
export const district=(s:number,b:Branch)=>s<105?'Santa Maria del Fiore':s<164?'Piazza della Signoria':s<220?'La descente':s<340?(b===1?'Les quais de l’Arno':'Le marché'):s<388?'Ponte Vecchio':s<454?'Les échafaudages':s<554?'Oltrarno':'Palais du Lys'
export type Kind='crate'|'linen'|'chimney'|'gap'|'florin'|'seal'
export type Item={s:number,branch:Branch,kind:Kind,lane:number,done:boolean}
export function makeRoute(){
 const items:Item[]=[]
 const put=(s:number,kind:Kind,lane=0,branch:Branch=0)=>items.push({s,kind,lane,branch,done:false})
 function stretch(start:number,end:number,branch:Branch,obstacles:[number,Kind,number?][]){
   for(const [s,k,l] of obstacles)put(s,k,l,branch)
   for(let s=start;s<end;s+=3){
     const close=obstacles.find(([at])=>Math.abs(s-at)<8)
     if(close&&Math.abs(close[0]-s)<2.9)continue
     const lane=close?.[1]==='chimney'?(close[2]===0?1:0):close?.[1]==='seal'?close[2]:0
     put(s,'florin',lane,branch)
   }
 }
 stretch(6,197,0,[[26,'crate'],[49,'linen'],[70,'chimney',0],[91,'gap'],[110,'seal',-1],[129,'crate'],[149,'linen'],[175,'chimney',1],[191,'crate']])
 for(const side of [-1,1] as const){
   for(let s=231;s<=246;s+=3)put(s,'florin',0,side)
   for(let s=330;s<=342;s+=3)put(s,'florin',0,side)
 }
 stretch(250,325,-1,[[255,'linen'],[275,'crate'],[291,'seal',1],[310,'linen'],[325,'crate']])
 stretch(250,325,1,[[256,'crate'],[279,'gap'],[295,'seal',-1],[313,'chimney',0],[325,'linen']])
 stretch(358,598,0,[[363,'crate'],[383,'linen'],[406,'crate'],[428,'chimney',0],[451,'gap'],[473,'linen'],[493,'crate'],[510,'seal',1],[529,'chimney',-1],[551,'gap'],[576,'linen']])
 return items.sort((a,b)=>a.s-b.s)
}

export class Dispatch {
 s=0
 time=0
 x=0
 lane=0
 y=0
 jumpTime=0
 private from=0
 private second=false
 private diving=false
 slide=0
 spin=0
 private direction=0
 private lastSide=-1
 private side=0
 hearts=3
 invulnerable=0
 coins=0
 seals=0
 branch:Branch=0
 items=makeRoute()
 get speed(){return 9+this.s*.009}
 get choosing(){return this.s>=197&&this.s<fork}
 get ended(){return !this.hearts||this.s>=finish}
 get score(){return Math.floor(this.s)*5+this.coins*10+this.seals*500+Number(this.s>=finish)*1000}
 get next(){
   return this.items.find(o=>!o.done&&o.kind!=='florin'&&o.kind!=='seal'&&o.s>=this.s&&(!o.branch||o.branch===this.branch))
 }
 get yaw(){return this.direction*2*Math.PI*ease(this.spin,0,.62)}
 input(action:Action){
   if(this.ended)return
   if(action==='left'||action==='right'){
     const side=action==='left'?-1:1
     if(this.choosing){this.branch=side;this.lane=side;return}
     this.lane=Math.max(-1,Math.min(1,this.lane+side))
     this.lastSide=this.time;this.side=side
     if(this.jumpTime>0&&this.jumpTime<.14&&!this.direction)this.direction=side
   }else if(action==='up'){
     if(this.jumpTime&&this.second)return
     this.second=this.jumpTime>0
     this.from=this.y;this.jumpTime=1e-8;this.slide=0;this.diving=false
     this.direction=this.time-this.lastSide<.13?this.side:0;this.spin=0
   }else if(this.jumpTime)this.diving=true
   else this.slide=.86
 }
 update(dt:number){
   while(dt>1e-8&&!this.ended){
     const step=Math.min(1/120,dt)
     this.advance(step);dt-=step
   }
 }
 private advance(dt:number){
   const before=this.s
   this.s=Math.min(finish,this.s+dt*this.speed)
   this.time+=dt
   if(before<fork&&this.s>=fork){this.branch||=this.lane>0?1:-1;this.lane=0}
   // Keep the courier on the chosen side until the paths separate.
   const carry=this.s>=fork?this.branch*(1-ease(this.s,fork,238)):0
   const aim=this.lane===0?carry:this.lane
   this.x+=(laneWidth*aim-this.x)*(1-Math.exp(-15*dt))
   this.slide=Math.max(0,this.slide-dt)
   this.invulnerable=Math.max(0,this.invulnerable-dt)
   if(this.jumpTime){
     if(this.diving&&!this.second)this.jumpTime=Math.max(this.jumpTime,.86-this.jumpTime)
     this.jumpTime+=dt*(this.diving?2.45:1)
     this.spin+=dt
     const t=Math.min(1,this.jumpTime/.86)
     this.y=(this.from+7.5*t)*(1-t)
     if(t===1){
       if(this.diving)this.slide=.65
       this.jumpTime=this.direction=0
       this.second=this.diving=false
     }
   }
   for(const o of this.items){
     const d=o.s-this.s
     if(d>1)break
     if(o.done||o.branch&&o.branch!==this.branch)continue
     const dx=Math.abs(o.lane*laneWidth-this.x)
     if(o.kind==='florin'||o.kind==='seal'){
       if(d<-.8){o.done=true;continue}
       if(dx<.96&&this.y<1.6){
         if(o.kind==='seal')this.seals++
         else this.coins++
         o.done=true
       }
       continue
     }
     if(d>(o.kind==='gap'?1:.45))continue
     if(d<-(o.kind==='gap'?1:.45)){o.done=true;continue}
     const hit=o.kind==='chimney'?dx<1.02:o.kind==='linen'?!this.slide:o.kind==='gap'?this.y<.08:this.y<.8
     if(hit){
       o.done=true
       if(!this.invulnerable){this.hearts--;this.invulnerable=1.18}
     }
   }
 }
}
