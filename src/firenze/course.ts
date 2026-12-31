import {bridleway,clears,equestrian,relay,type Jump} from './ride'
import {clearHazard,isHazard,streetHazards,type Hazard} from './hazards'
import {arrange,festival,type Festival} from './festivals'
import type {Action} from '../sim'

export const finish=5000
export const fork=220
export const laneWidth=1.95
export type Branch=-1|0|1
export const ease=(s:number,a:number,b:number)=>{
 const t=Math.max(0,Math.min(1,(s-a)/(b-a)))
 return t*t*(3-2*t)
}
export const districts=['Toits de Florence','Les artisans','Grand marché','Quais de l’Arno','Jardins des Médicis','Les remparts','Les bâtisseurs','Montée du Duomo','Grande descente','Palais de la Seigneurie']
export const sector=(s:number)=>Math.min(9,Math.max(0,Math.floor(s/500)))
// Distances relative to the junction. The last hazard stays on a full
// 2 m deck panel. Both paths flatten before the common landing.
export const forks=[
 {at:fork,left:'Marché',right:'Quais',length:134,first:35,seal:71,last:93,rise:2.45,gapSide:1},
 {at:1110,left:'Échoppes',right:'Galerie',length:122,first:33,seal:55,last:81,rise:2.2,gapSide:-1},
 {at:1630,left:'Rive',right:'Pontons',length:136,first:43,seal:73,last:99,rise:-1.4,gapSide:1},
 {at:2160,left:'Cyprès',right:'Arcades',length:128,first:35,seal:65,last:87,rise:2.8,gapSide:-1},
 {at:2690,left:'Tour',right:'Rempart',length:132,first:47,seal:70,last:95,rise:3.65,gapSide:1},
 {at:3650,left:'Corniche',right:'Poutres',length:154,first:39,seal:79,last:117,rise:4.15,gapSide:-1}
]
type Fork=typeof forks[number]
export const forkLead=(f:Fork)=>f.at===fork?23:32
export const forkReward=(f:Fork,side:number)=>side===f.gapSide?40:10
type Passage={name:string,exit:number,prize:number,hit:boolean,seal:boolean}
export const junction=(s:number)=>forks.find(f=>s>=f.at-32&&s<f.at+f.length)
export function split(s:number){
 const f=junction(s)
 return f?ease(s,f.at,f.at+28)*(1-ease(s,f.at+f.length-28,f.at+f.length)):0
}
// Each grade levels off before the next hill. Both ends of the circuit
// meet at zero elevation and heading, including the camera's look-ahead.
const grades=[[600,0],[720,7],[825,2],[905,6],[1000,0],[1430,0],[1520,-9],[1950,-9],
 [2040,0],[2400,0],[2570,13],[2800,11],[2890,16],[3040,3],[3170,13],[3300,1],[3430,8],
 [3500,5],[3640,22],[3810,29],[3970,45],[4130,13],[4200,18],[4320,-4],[4440,4],[4520,0],[5000,0]]
export function level(s:number,path:Branch=0){
 if(s<=600)return -11*ease(s,154,209)+11*ease(s,388,452)+
   (path===1?2.45*ease(s,247,268)*(1-ease(s,305,326)):0)
 let i=1
 while(i<grades.length&&s>grades[i][0])i++
 if(i===grades.length)return 0
 const [a,y]=grades[i-1],[b,z]=grades[i]
 const f=path?junction(s):undefined
 const rise=f&&path===1?f.rise*ease(s,f.at+28,f.at+f.seal-4)*
   (1-ease(s,f.at+f.seal+4,f.at+f.length-28)):0
 return y+(z-y)*ease(s,a,b)+rise
}
export function center(s:number,path:Branch=0){
 const curve=s>600&&s<finish?ease(s,600,700)*(1-ease(s,4880,finish))*
   (5*Math.sin(s*.023)+3*Math.sin(s*.041)+6*Math.sin(s*.009)):0
 return curve+(path?split(s)*path*5:0)
}
export function district(s:number,b:Branch){
 const f=b&&junction(s)
 if(f&&s>=f.at&&s<f.at+f.length-28)return b===1?f.right:f.left
 return districts[sector(s)]
}
// Target pace by kilometre. Each rise or descent adds a bounded, smooth
// correction. Sample once per metre so the 120 Hz physics stays cheap.
const pace=[38,48,55,61,66,72]
const gradient=Float32Array.from({length:finish+1},(_,s)=>
 Math.max(-2.2,Math.min(3.2,(level(s-7)-level(s+7))*.55)))
export function kmh(distance:number){
 const km=Math.min(4,Math.floor(distance/1000))
 return distance>=finish?72:pace[km]+(pace[km+1]-pace[km])*(distance/1000-km)
}
export function roadSpeed(distance:number){
 const cruising=kmh(distance)
 const s=distance%finish,i=Math.floor(s)
 return Math.min(72,cruising+gradient[i]+(gradient[i+1]-gradient[i])*(s-i))
}
// Shared by the rig, camera, input windows and simulation. The downhill
// cable has a shallow sag and a clear run-out before the fork.
export const wire={start:158,offer:150.5,launch:159,close:160.8,catch:164,trick:181,release:193,land:202,end:207}
export const skyFlorins=[166,169,172,175,178,181,184,187,190]
export function cableY(s:number){
 const u=(s-wire.catch)/(wire.end-wire.catch)
 return 3.4-8.1*u-1.42*u*(1-u)
}
export const hangingY=(s:number)=>cableY(s)-2.40-level(s)
// The rear of each crossing cart clears exactly one lane. Its axle is
// synchronised with distance, so pause, replay and frame pacing agree.
export const crossings=[363,1025,1270,1405,2095,2340,4600,4770,4900]
export const cartAxle=(remaining:number)=>.72-remaining*(.163+.058*ease(remaining,3,44))
export const cartHalfLength=1.14
export const clearCrossing=(s:number,margin=4)=>crossings.every(at=>Math.abs(at-s)>margin)
export type Mechanism='barrels'|'load'|'portcullis'
export type Kind=Jump|Hazard|Festival|Mechanism|'cart'|'crate'|'linen'|'chimney'|'gap'|'arch'|'florin'|'seal'
export type Item={s:number,branch:Branch,kind:Kind,lane:number,done:boolean,aerial?:boolean,second?:boolean,plate?:Item,activated?:boolean,impactLane?:number,impact?:Contact,follower?:Item,releasedAt?:number}
// Keep the next neighbourhood within the camera's fog range, including
// the last few metres behind the runner as the local origin rolls over.
export function offset(at:number,s:number){
 return at-s<= -finish/2?finish:at-s>finish/2?-finish:0
}
export function swapGate(at:number,lap:number){
 if(!lap||at===149||at===191)return false
 return ((Math.imul(at+17,lap*37+71)>>>3)%11)<5
}
// These stations are shared by all course variants. The scenery can be
// baked once while the route chooses the machinery and its direction.
export const moving=(kind:Kind):kind is Mechanism=>kind==='barrels'||kind==='load'||kind==='portcullis'
export const fortified=(at:number)=>sector(at)===5||sector(at)===9
// All groups obstruct the middle, so the jump cue is always valid.
// Outside lanes sometimes offer a second way through.
export function hasBarrel(at:number,lane:number,seed:number){
 const group=(Math.imul(at^seed,0x27d4eb2d)>>>16)%7
 return lane===0||group>3||group===1&&lane===-1||group===2&&lane===1
}
// Signed roll relative to the point of interception. On a descent the
// runner catches up with the barrels. Bound the run-up to one clear panel
// sequence, accelerating down the grade and coasting on the flat.
export function barrelTravel(d:number,at:number,b:Branch,lane:number,speed:number){
 const grade=(level(at+2,b)-level(at-2,b))*.25
 const dir=grade<0?-1:1
 const phase=at*.714+lane*2.33
 const t=Math.max(-.35,Math.min(3.2,d/speed))
 const ramp=Math.max(0,3.2-t)
 const a=Math.min(1.45,Math.abs(grade)*5.7)
 const run=2.2+.65*Math.sin(phase)
 const travel=run*t+a*(3.2**2-ramp*ramp)*.5
 return dir*(Math.min(10,travel)+.22*Math.cos(phase))
}
// A pendulum's period is independent of the courier's speed. Phase at
// interception guarantees clearance on the signposted side.
export const loadX=(lane:number,d:number,at:number,speed:number)=>
 -lane*(1.16+.23*Math.sin(at))*Math.cos(d/speed*1.81+.24*Math.cos(at))
export const gateHeight=(d:number)=>1.14+2.25*ease(d,6,24)
export const trials=[
 {start:1490,end:1990},
 {start:2500,end:3000},
 {start:4485,end:4985}
]
export const trialPrize=1000
const machines:Record<string,Mechanism>={B:'barrels',H:'portcullis',L:'load'}
// A single choice is a landmark, a pair allows a different action on replay.
const slots:[number,string,Branch?][]=[
 [256,'B',1],[275,'B',-1],[383,'H'],
 [625,'L'],[682,'HB'],[723,'LH'],[792,'LH'],[870,'BL'],[947,'LB'],
 [1050,'B'],[1348,'BH'],[1468,'L'],
 [1525,'L'],[1570,'B'],
 [1815,'H'],[1864,'LB'],[1917,'BL'],[1974,'H'],
 [2054,'BH'],[2362,'B'],[2434,'HL'],
 [2551,'HB'],[2578,'LH'],
 [2880,'L'],[2966,'BH'],[3048,'L'],[3123,'LB'],[3207,'HB'],[3293,'BL'],[3423,'L'],
 [3545,'HB'],[3880,'BH'],[3958,'L'],
 [4052,'B'],[4195,'HL'],[4244,'B'],[4374,'BL'],[4440,'LH'],
 [4549,'H'],[4655,'BL'],[4725,'HB'],[4794,'L'],[4949,'H']
]
export function makeRoute(lap=0,variant=0){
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
 stretch(355,598,0,[[363,'crate'],[383,'linen'],[406,'crate'],[428,'chimney',0],[451,'gap'],[473,'linen'],[493,'crate'],[510,'seal',1],[529,'crate'],[551,'gap'],[576,'linen']])
 // Hand-authored rhythms. J = jump, L = slide, G = gap, C = dodge, S = seal.
 const patterns=['','JCLSJGLCJ','LJCJSLLC','CGJSLGJC','LCSCLJLC','GCJGLSCJ','CLGJCSGL','JLCLGSJC','GJSLGJCL','JLCJGLSC']
 const kinds:Record<string,Kind>={J:'crate',G:'gap',L:'linen',C:'chimney',S:'seal'}
 for(let k=1;k<=9;k++){
   const start=k===1?600:k*500,end=(k+1)*500
   const obstacles:[number,Kind,number?][]=[]
   const f=forks.find(f=>f.at>=start&&f.at<end)
   const rhythm=patterns[k]
   for(let i=0,at=start+25;at<end-17;i++,at+=20+(k*7+i*11)%10){
     if(f&&at>f.at-58&&at<f.at+Math.max(142,f.length+6))continue
     const kind=at===898?'crate':kinds[rhythm[i%rhythm.length]]
     // Gaps align with the edges of two-metre paving panels.
     obstacles.push([kind==='gap'?at+(1-at%2):at,kind,kind==='seal'||kind==='chimney'?(k+i*2)%3-1:0])
   }
   if(!f)stretch(start,end,0,obstacles)
   else{
     stretch(start,f.at,0,obstacles.filter(([at])=>at<f.at))
     for(const side of [-1,1] as const){
       const a=f.at
       stretch(a+14,a+f.length-12,side,[
         [a+f.first,'load'],[a+f.seal,'seal',side],[a+f.last,side===f.gapSide?'gap':'barrels']
       ])
     }
     stretch(f.at+f.length,end,0,obstacles.filter(([at])=>at>f.at))
   }
 }
 // Add short beats in the long run-outs after forks, leaving time
 // to re-centre before the next seal or cart.
 let roll=(variant+Math.imul(lap,7919))>>>0
 const draw=()=>{roll=(Math.imul(roll,1664525)+1013904223)>>>0;return roll>>>16}
 put(598,'barrels')
 put(1594,'portcullis')
 put(1776,'load')
 put(2000,'barrels')
 put(3500,'load')
 for(const at of [1244,2298,2488,2630,2832,4492])put(at,draw()%2?'barrels':'portcullis')
 for(const f of forks.slice(1)){
   const first=draw()%3
   const other=(first+1+draw()%2)%3
   for(const o of items){
     if(!o.branch||o.kind==='florin')continue
     if(o.s===f.at+f.first)o.kind=machines['BLH'[o.branch===1?first:other]]
     if(o.s===f.at+f.last&&o.kind!=='gap')o.kind=machines['BLH'[draw()%3]]
   }
 }
 for(const [at,choices,branch=0] of slots){
   const o=items.find(o=>o.s===at&&o.branch===branch&&o.kind!=='florin')!
   o.kind=machines[choices[draw()%choices.length]]
   // Contrast the two exits, and avoid repeating a mechanism immediately.
   if(choices.length>1&&items.some(other=>other!==o&&other.kind===o.kind&&(
     other.s===at&&other.branch!==branch||
     other.s<at&&at-other.s<36&&(!other.branch||!branch||branch===other.branch)
   ))){
     o.kind=machines[choices[0]]===o.kind?machines[choices[1]]:machines[choices[0]]
   }
   o.lane=0
 }

 for(const o of items)if(o.kind==='load')o.lane=draw()%2?1:-1
 for(const [i,at] of crossings.entries()){
   const cart=items.find(o=>o.s===at&&o.kind!=='florin')!
   cart.kind='cart'
   cart.lane=(lap+i)%2?1:-1
   for(const coin of items)if(coin.kind==='florin'&&coin.s>=at-12&&coin.s<=at+3)coin.lane=cart.lane
 }
 for(const o of items){
   if((o.kind==='crate'||o.kind==='linen')&&swapGate(o.s,lap))o.kind=o.kind==='crate'?'linen':'crate'
   if(o.kind==='seal'&&lap){
     o.lane=((o.lane+1+lap*(o.s===110?1:2))%3)-1
     for(const coin of items)if(coin.kind==='florin'&&coin.branch===o.branch&&Math.abs(coin.s-o.s)<8)coin.lane=o.lane
   }
 }
 for(const s of skyFlorins)items.push({s,kind:'florin',lane:0,branch:0,done:false,aerial:true})
 // Mark the broken crossing with a denser approach of florins.
 for(const f of forks.slice(1)){
   for(let j=0;j<5;j++)put(f.at+15.5+j*3,'florin',0,f.gapSide as Branch)
 }
 const speedAt=(s:number)=>roadSpeed(lap*finish+s)/3.6
 const route=arrange(items,variant^Math.imul(lap,0x45d9f3b),speedAt)
 // Adapt the final layout, preserving the seeded draws for the rest of town.
 const streets=streetHazards(route,()=>draw()/65536,speedAt)
 for(const f of forks){
   const arch=f.at===fork?275:f.at+f.last
   for(const o of streets){
     if(o.branch!==-f.gapSide)continue
     if(o.s===arch&&o.kind!=='florin'){o.kind='arch';o.lane=0}
     // Retire any guidance for the hoist that used to stand here.
     if(o.kind==='florin'&&o.s>=arch-13&&o.s<=arch+3)o.lane=0
   }
 }
 return streets
}

// World-space impact, independent of the current lane and of the wind clock.
export type Contact={s:number,x:number,time:number,speed:number,lift:number}
export type LinenContact=Contact

export class Dispatch {
 s=0
 time=0
 x=0
 lane=0
 y=0
 jumpTime=0
 private from=0
 private second=false
 get doubleJump(){return this.second}
 private diving=false
 slide=0
 spin=0
 private direction=0
 private lastSide=-1
 private side=0
 hearts=3
 invulnerable=0
 lastDamage=0
 linenContact?:LinenContact
 crateContact?:Contact
 private touch(o:Item){
   return o.impact={s:o.s,x:center(o.s,o.branch)+this.x,time:this.time,speed:this.speed,lift:this.y}
 }
 private damage(cost:1|.5){
   if(this.passage)this.passage.hit=true
   if(this.invulnerable)return
   this.lastDamage=Math.min(this.hearts,cost)
   this.hearts-=this.lastDamage
   this.invulnerable=1.18
 }
 passage?:Passage
 result?:Passage & {distance:number,earned:number}
 routeFlorins=0
 coins=0
 seals=0
 branch:Branch=0
 deliveries=0
 spins=0
 get distance(){return this.deliveries*finish+this.s}
 items:Item[]
 upcoming:Item[]
 constructor(readonly variant=Math.floor(Math.random()*4294967296),readonly promenade:boolean|'locals'=false){
   this.items=makeRoute(0,variant)
   this.upcoming=makeRoute(1,variant)
 }
 flawless=0
 trialHearts=0
 lastPrize=-100
 get trial(){return trials.find(v=>this.s>=v.start&&this.s<v.end)}
 mountAt=0
 mountX=0
 mountLane=1
 exitX=0
 private approachX=0
 dismount=false
 rides=0
 get offeredHorse(){return !this.mountAt&&this.s>=relay.offer&&this.s<=relay.last}
 get riding(){return !!this.mountAt&&this.s>=relay.mount&&this.s<relay.end}
 get vault(){return !!this.mountAt&&this.s<relay.mount}
 get leaving(){return !!this.mountAt&&this.s>=relay.end&&this.s<relay.land}
 get rolling(){return !!this.mountAt&&this.s>=relay.land&&this.s<relay.finish&&!this.jumpTime}
 // Buffer an early tap as a short run-up, never as a prolonged jump.
 get takeoffAt(){return Math.max(this.mountAt,relay.mount-11)}
 get mountPhase(){return Math.min(1,Math.max(0,(this.s-this.takeoffAt)/(relay.mount-this.takeoffAt)))}
 get seat(){
   return this.mountAt?ease(this.mountPhase,0,1)*(1-ease(this.s,relay.end,relay.land)):0
 }
 get horseJump(){return this.riding&&this.jumpTime?Math.sin(Math.PI*Math.min(1,this.jumpTime/.98)):0}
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
 private entryOffset=0
 private entrySpeed=0
 private steerSpeed=0
 private cursor=0
 get firstVisible(){return this.cursor}
 get speed(){
   if(this.promenade)return this.promenade==='locals'?2.4:3.5
   const pace=roadSpeed(this.distance)/3.6
   if(!this.riding)return pace
   return pace+(20-pace)*ease(this.s,2600,2650)*(1-ease(this.s,2850,2900))
 }
 get choice(){const f=junction(this.s);return f&&this.s<f.at&&this.s>=f.at-forkLead(f)?f:undefined}
 get choosing(){return !!this.choice}
 get ended(){return !this.hearts}
 get score(){return Math.floor(this.distance)*5+this.rides*250+this.coins*10+this.seals*500+this.bonus+this.deliveries*5000+this.spins*250+this.flawless*trialPrize}
 get next(){
   for(let i=this.cursor;i<this.items.length;i++){
     const o=this.items[i]
     if(!o.done&&o.kind!=='arch'&&o.kind!=='florin'&&o.kind!=='seal'&&o.s>=this.s&&(!o.branch||o.branch===this.branch))return o
   }
   return undefined
 }
 get yaw(){return this.trick&&this.flying?Math.PI*2*ease(this.s,wire.release+1,wire.land-.4):this.direction*2*Math.PI*ease(this.spin,0,.62)}
 input(action:Action){
   if(this.ended)return
   if(action==='up'&&this.offeredHorse){
     this.mountAt=this.s;this.mountX=this.x
     this.mountLane=this.x<-.6?0:1
     this.jumpTime=this.y=this.direction=this.slide=this.spin=0
     this.second=this.diving=false
     this.lane=this.mountLane;this.steerSpeed=0
     this.items=bridleway(this.items,this.variant+this.deliveries)
     return
   }
   if(this.vault||this.leaving)return
   if(this.riding){
     if(action==='up'&&this.s>=relay.leave){this.dismount=true;return}
     if(action==='down'){if(!this.jumpTime)this.slide=.98;return}
     if(action==='up'){
       if(!this.jumpTime){this.jumpTime=1e-8;this.slide=0}
       return
     }
   }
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
     if(!this.riding&&this.jumpTime>0&&this.jumpTime<.14&&!this.direction)this.direction=side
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
     this.mountAt=0;this.mountLane=1;this.dismount=false
     this.trick=this.tookWire=false
     this.branch=0
     this.cursor=0;this.items=this.upcoming
     this.upcoming=makeRoute(this.deliveries+1,this.variant)
   }
   for(const v of trials){
     if(before<=v.start&&this.s>=v.start)this.trialHearts=this.hearts
     if(before<v.end&&this.s>=v.end&&this.trialHearts===this.hearts){
       this.flawless++
       this.lastPrize=this.distance
     }
   }
   this.time+=dt
   if(this.linenContact&&this.time-this.linenContact.time>1.5)this.linenContact=undefined
   if(this.crateContact&&this.time-this.crateContact.time>1.5)this.crateContact=undefined
   const f=junction(this.s)
   if(this.passage&&this.s>=this.passage.exit){
     const earned=this.passage.seal&&!this.passage.hit?this.passage.prize:0
     this.coins+=earned
     this.routeFlorins+=earned
     this.result={...this.passage,distance:this.distance,earned}
     this.passage=undefined
   }
   if(!f)this.branch=0
   if(f&&before<f.at&&this.s>=f.at){
     this.branch||=this.lane>0?1:-1
     this.passage={name:this.branch===1?f.right:f.left,exit:f.at+f.length,
       prize:forkReward(f,this.branch),seal:false,hit:false}
     this.entryOffset=this.x
     this.entrySpeed=this.steerSpeed
     this.lane=0
   }
   // Ease the choice over a few strides. At the split preserve the
   // actual offset (zero for a neutral approach) and follow the road.
   if(f&&this.s<f.at&&this.choosing){
     const error=this.x-laneWidth*this.lane
     const w=10,decay=Math.exp(-w*dt),k=this.steerSpeed+w*error
     this.x=this.lane*laneWidth+(error+k*dt)*decay
     this.steerSpeed=(this.steerSpeed-w*k*dt)*decay
   }else{
     this.steerSpeed=0
     if(this.lane!==0)this.entryOffset=this.entrySpeed=0
     if(f&&this.s>=f.at&&this.s<f.at+28&&this.entryOffset!==0){
       // A last-second reversal keeps its momentum for the next stride.
       this.entrySpeed*=Math.exp(-12*dt)
       this.entryOffset=Math.max(-laneWidth,Math.min(laneWidth,this.entryOffset+dt*this.entrySpeed))
       this.x=this.entryOffset*(1-split(this.s))
     }else this.x+=(laneWidth*this.lane-this.x)*(1-Math.exp(-15*dt))
   }
   this.slide=Math.max(0,this.slide-dt)
   this.invulnerable=Math.max(0,this.invulnerable-dt)
   if(this.vault){
     const target=this.mountLane*laneWidth
     const approach=ease(this.s,this.mountAt,this.mountAt+9)
     const near=this.mountX+(target-.95-this.mountX)*approach
     this.x=near+(target-near)*this.seat
   }else if(this.riding){
     if(before<relay.mount)this.x=this.mountLane*laneWidth
     // Clear the last lintel before moving towards the stable entrance.
     if(before<relay.leave&&this.s>=relay.leave)this.approachX=this.x
     if(this.s>=relay.leave)this.x=this.approachX+(.9-this.approachX)*ease(this.s,relay.leave,relay.end)
     if(this.jumpTime){
       this.jumpTime+=dt
       this.y=1.29*this.horseJump
       if(this.jumpTime>=.98)this.jumpTime=this.y=0
     }
   }else if(this.leaving){
     if(before<relay.end){this.exitX=this.x;this.lane=0;if(this.dismount)this.rides++}
     this.x=this.exitX*this.seat-.35*4*this.seat*(1-this.seat)
     this.jumpTime=this.y=this.slide=0
   }else if(this.mountAt&&before<relay.land&&this.s>=relay.land){
     this.x=0
   }else if(this.flying){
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
   while(this.cursor<this.items.length&&this.items[this.cursor].s<this.s-1.1)this.cursor++
   for(let i=this.cursor;i<this.items.length;i++){
     const o=this.items[i]
     const d=o.s-this.s
     if(d>3)break
     if(d>1&&o.kind!=='barrels')continue
     if(o.done||o.kind==='arch'||o.branch&&o.branch!==this.branch)continue
     const dx=Math.abs(o.lane*laneWidth-this.x)
     if(o.kind==='florin'||o.kind==='seal'){
       if(d<-.8){o.done=true;continue}
       if(o.aerial ? !this.onWire : this.flying)continue
       if(dx<.96&&(o.aerial||this.y<1.6)){
         if(o.kind==='seal'){
           this.seals++
           if(o.branch&&this.passage)this.passage.seal=true
         }
         else this.coins++
         o.done=true
       }
       continue
     }
     if(equestrian(o.kind)){
       if(d>.24)continue
       if(!clears(o.kind,o.lane,this.x,this.y,this.slide>0))this.damage(1)
       o.done=true
       continue
     }
     if(isHazard(o.kind)){
       if(d>0)continue
       if(!clearHazard(o.kind,o.lane,this.x,this.y,this.slide>0)){
         this.touch(o);this.damage(1)
       }
       o.done=true
       continue
     }
     if(festival(o.kind)){
       // The pressure plate checks for a foot on the ground. Missing
       // the plate only hurts on contact with the still-closed door.
       if(o.kind==='lily'){
         if(this.y<.09&&dx<.92)o.activated=true
         if(o.activated||d<-.86)o.done=true
         continue
       }
       // Judge the feet at the actual cable, not 32 cm ahead of it.
       if(d>(o.kind==='winch'?0:.32)||d<-.62)continue
       const safe=o.kind==='portal'?o.plate?.activated:
         o.kind==='parade'?dx<.92:
         o.kind==='winch'?this.y>.72:
         dx<laneWidth*.5?this.y>.84:this.slide>0&&this.y===0
       if(safe&&o.kind==='winch'&&o.follower){
         // A clean clearance trips the second winch. Retire its collider
         // and its jump prompt together, but keep drawing the slack line.
         o.follower.releasedAt=this.time
         o.follower.done=true
       }
       if(!safe){
         const cloth=o.kind==='dyes'&&dx>=laneWidth*.5
         const hit=this.touch(o)
         if(cloth){
           o.impactLane=Math.round(this.x/laneWidth)
           this.linenContact=hit
         }
         this.damage(cloth?.5:1)
       }
       o.done=true
       continue
     }
     if(moving(o.kind)){
       const nearest=Math.round(this.x/laneWidth)
       const along=o.kind==='barrels'?d+barrelTravel(d,o.s,o.branch,nearest,this.speed):d
       if(along>(o.kind==='barrels'?.72:.52))continue
       const safe=o.kind==='load'?Math.abs(this.x-loadX(o.lane,d,o.s,this.speed))>1.82:
         o.kind==='barrels'?this.y>.91||
           !hasBarrel(o.s,nearest,this.variant+this.deliveries)&&Math.abs(this.x)>1.24:this.slide>0&&this.y===0
       if(!safe)this.damage(1)
       o.done=true
       continue
     }
     if(o.kind==='cart'){
       if(d<0){o.done=true;continue}
       if(d>.96||this.x*o.lane>cartHalfLength-cartAxle(d)+.32)continue
       this.touch(o)
       o.done=true
       this.damage(1)
       continue
     }
     if(d>(o.kind==='gap'?1:.45))continue
     if(d<-(o.kind==='gap'?1:.45)){o.done=true;continue}
     if(this.onWire)continue
     const hit=o.kind==='chimney'?dx<1.02:o.kind==='linen'?!this.slide:o.kind==='gap'?this.y<.08:this.y<.8
     if(hit){
       o.done=true
       if(o.kind==='linen'){
         // The cloth still moves during the grace period after a previous hit.
         this.linenContact=this.touch(o)
         this.damage(.5)
       }else{
         if(o.kind==='crate')this.crateContact=this.touch(o)
         this.damage(1)
       }
     }
   }
 }
}
