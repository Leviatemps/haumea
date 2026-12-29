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
// Shared by the rig, camera, input windows and simulation. The downhill
// cable has a shallow sag and a clear run-out before the fork.
export const wire={start:158,offer:150.5,launch:159,close:160.8,catch:164,trick:181,release:193,land:202,end:207}
export const skyFlorins=[166,169,172,175,178,181,184,187,190]
export function cableY(s:number){
 const u=(s-wire.catch)/(wire.end-wire.catch)
 return 3.4-8.1*u-1.42*u*(1-u)
}
export const hangingY=(s:number)=>cableY(s)-2.40-level(s)
export type Kind='crate'|'linen'|'chimney'|'gap'|'florin'|'seal'
export type Item={s:number,branch:Branch,kind:Kind,lane:number,done:boolean,aerial?:boolean}
// Keep the next neighbourhood within the camera's fog range, including
// the last few metres behind the runner as the local origin rolls over.
export function offset(at:number,s:number){
 return at-s<= -finish/2?finish:at-s>finish/2?-finish:0
}
export function swapGate(at:number,lap:number){
 if(!lap||at===149||at===191)return false
 return ((Math.imul(at+17,lap*37+71)>>>3)%11)<5
}
export function makeRoute(lap=0){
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
 for(const o of items){
   if((o.kind==='crate'||o.kind==='linen')&&swapGate(o.s,lap))o.kind=o.kind==='crate'?'linen':'crate'
   if(o.kind==='seal'&&lap){
     o.lane=((o.lane+1+lap*(o.s===110?1:2))%3)-1
     for(const coin of items)if(coin.kind==='florin'&&coin.branch===o.branch&&Math.abs(coin.s-o.s)<8)coin.lane=o.lane
   }
 }
 for(const s of skyFlorins)items.push({s,kind:'florin',lane:0,branch:0,done:false,aerial:true})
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
 deliveries=0
 spins=0
 get distance(){return this.deliveries*finish+this.s}
 items=makeRoute()
 upcoming=makeRoute(1)
 tookWire=false
 trick=false
 private takeoff=wire.launch
 get offered(){return !this.jumpTime&&!this.tookWire&&this.s>=wire.offer&&this.s<=wire.close}
 get flying(){return this.tookWire&&this.s>=this.takeoff&&this.s<wire.land}
 get onWire(){return this.tookWire&&this.s>=wire.catch&&this.s<wire.release}
 get canTrick(){return this.onWire&&!this.trick&&this.s>=wire.trick}
 get bonus(){return this.trick&&this.s>=wire.land?250:0}
 get grip(){
   return this.tookWire?ease(this.s,wire.catch-1.8,wire.catch)*(1-ease(this.s,wire.release,wire.release+1.2)):0
 }
 get speed(){return 9+Math.min(this.distance,finish)*.009+Math.min(1.2,Math.max(0,this.distance-finish)*.001)}
 get choosing(){return this.s>=197&&this.s<fork}
 get ended(){return !this.hearts}
 get score(){return Math.floor(this.distance)*5+this.coins*10+this.seals*500+this.bonus+this.deliveries*1000+this.spins*250}
 get next(){
   return this.items.find(o=>!o.done&&o.kind!=='florin'&&o.kind!=='seal'&&o.s>=this.s&&(!o.branch||o.branch===this.branch))
 }
 get yaw(){return this.trick&&this.flying?Math.PI*2*ease(this.s,wire.release+1,wire.land-.4):this.direction*2*Math.PI*ease(this.spin,0,.62)}
 input(action:Action){
   if(this.ended)return
   if(action==='up'&&this.offered){
     this.tookWire=true;this.takeoff=Math.max(wire.launch,this.s)
     this.lane=this.side=this.direction=0
     this.slide=0
     return
   }
   if(this.tookWire&&this.s<wire.land){
     if(action==='up'&&this.canTrick)this.trick=true
     if(this.choosing&&(action==='left'||action==='right'))this.branch=this.lane=action==='left'?-1:1
     return
   }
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
   this.s+=dt*this.speed
   if(this.s>=finish){
     this.s-=finish
     this.deliveries++
     if(this.trick)this.spins++
     this.trick=this.tookWire=false
     this.branch=0
     this.items=this.upcoming
     this.upcoming=makeRoute(this.deliveries+1)
   }
   this.time+=dt
   if(before<fork&&this.s>=fork){this.branch||=this.lane>0?1:-1;this.lane=0}
   // Keep the courier on the chosen side until the paths separate.
   const carry=this.s>=fork?this.branch*(1-ease(this.s,fork,238)):0
   const aim=this.lane===0?carry:this.lane
   this.x+=(laneWidth*aim-this.x)*(1-Math.exp(-15*dt))
   this.slide=Math.max(0,this.slide-dt)
   this.invulnerable=Math.max(0,this.invulnerable-dt)
   if(this.flying){
     this.jumpTime=(this.s-this.takeoff)/this.speed
     if(this.s<wire.catch){
       const u=(this.s-this.takeoff)/(wire.catch-this.takeoff)
       this.y=hangingY(wire.catch)*u*(2-u)
     }else if(this.onWire)this.y=hangingY(this.s)
     else{
       const u=(this.s-wire.release)/(wire.land-wire.release)
       this.y=hangingY(this.s)*(1-u*u)
     }
   }else if(this.tookWire&&before<wire.land&&this.s>=wire.land){
     this.jumpTime=this.y=0
   }else if(this.jumpTime){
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
       if(o.aerial ? !this.onWire : this.flying)continue
       if(dx<.96&&(o.aerial||this.y<1.6)){
         if(o.kind==='seal')this.seals++
         else this.coins++
         o.done=true
       }
       continue
     }
     if(d>(o.kind==='gap'?1:.45))continue
     if(d<-(o.kind==='gap'?1:.45)){o.done=true;continue}
     if(this.onWire)continue
     const hit=o.kind==='chimney'?dx<1.02:o.kind==='linen'?!this.slide:o.kind==='gap'?this.y<.08:this.y<.8
     if(hit){
       o.done=true
       if(!this.invulnerable){this.hearts--;this.invulnerable=1.18}
     }
   }
 }
}
