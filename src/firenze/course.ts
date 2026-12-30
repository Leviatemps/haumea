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
export const forks=[
 {at:fork,left:'Marché',right:'Quais'},
 {at:1110,left:'Échoppes',right:'Galerie'},
 {at:1630,left:'Rive',right:'Pontons'},
 {at:2160,left:'Cyprès',right:'Arcades'},
 {at:2690,left:'Tour',right:'Rempart'},
 {at:3650,left:'Corniche',right:'Poutres'}
]
export const junction=(s:number)=>forks.find(f=>s>=f.at-32&&s<f.at+134)
export function split(s:number){
 const f=junction(s)
 return f?ease(s,f.at,f.at+28)*(1-ease(s,f.at+106,f.at+134)):0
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
 const rise=f&&path===1?(f.at===1630?-1.4:3)*ease(s,f.at+30,f.at+62)*(1-ease(s,f.at+74,f.at+104)):0
 return y+(z-y)*ease(s,a,b)+rise
}
export function center(s:number,path:Branch=0){
 const curve=s>600&&s<finish?ease(s,600,700)*(1-ease(s,4880,finish))*
   (5*Math.sin(s*.023)+3*Math.sin(s*.041)+6*Math.sin(s*.009)):0
 return curve+(path?split(s)*path*5:0)
}
export function district(s:number,b:Branch){
 const f=b&&junction(s)
 if(f&&s>=f.at&&s<f.at+106)return b===1?f.right:f.left
 return districts[sector(s)]
}
export const kmh=(distance:number)=>Math.min(68,32+distance*.006)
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
export const cartAxle=(remaining:number)=>Math.max(-6.1,.72-.155*remaining)
export const cartHalfLength=1.14
export const clearCrossing=(s:number,margin=4)=>crossings.every(at=>Math.abs(at-s)>margin)
export type Mechanism='barrels'|'load'|'portcullis'
export type Kind=Mechanism|'cart'|'crate'|'linen'|'chimney'|'gap'|'florin'|'seal'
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
// These stations are shared by all course variants. The scenery can be
// baked once while the route chooses the machinery and its direction.
export const moving=(kind:Kind):kind is Mechanism=>kind==='barrels'||kind==='load'||kind==='portcullis'
export const barrelTravel=(d:number)=>Math.max(-2,Math.min(11,d*.28))
export const loadX=(lane:number,d:number)=>-lane*1.14*Math.cos(d*.155+.28)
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
 [625,'L'],[682,'HB'],[723,'B'],[792,'LH'],[870,'BL'],[947,'LB'],
 [1050,'B'],[1149,'HL',-1],[1149,'BH',1],[1201,'LB',-1],[1348,'BH'],[1468,'L'],
 [1525,'L'],[1570,'B'],[1669,'BL',-1],[1669,'LH',1],[1721,'HB',-1],
 [1815,'H'],[1864,'LB'],[1917,'BL'],[1974,'H'],
 [2054,'BH'],[2199,'LH',-1],[2199,'HB',1],[2251,'BL',-1],[2362,'B'],[2434,'HL'],
 [2551,'HB'],[2578,'LB'],[2729,'BH',-1],[2729,'HL',1],[2781,'LH',-1],
 [2880,'L'],[2966,'BH'],[3048,'L'],[3123,'LB'],[3207,'HB'],[3293,'BL'],[3423,'L'],
 [3545,'HB'],[3689,'LB',-1],[3689,'BH',1],[3741,'HL',-1],[3880,'BH'],[3958,'L'],
 [4052,'B'],[4195,'HL'],[4244,'B'],[4374,'BL'],[4440,'BH'],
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
 stretch(355,598,0,[[363,'crate'],[383,'linen'],[406,'crate'],[428,'chimney',0],[451,'gap'],[473,'linen'],[493,'crate'],[510,'seal',1],[529,'chimney',-1],[551,'gap'],[576,'linen']])
 // Hand-authored rhythms. J = jump, L = slide, G = gap, C = dodge, S = seal.
 const patterns=['','JCLSJGLCJ','LJCJSLLC','CGJSLGJC','LCSCLJLC','GCJGLSCJ','CLGJCSGL','JLCLGSJC','GJSLGJCL','JLCJGLSC']
 const kinds:Record<string,Kind>={J:'crate',G:'gap',L:'linen',C:'chimney',S:'seal'}
 for(let k=1;k<=9;k++){
   const start=k===1?600:k*500,end=(k+1)*500
   const obstacles:[number,Kind,number?][]=[]
   const f=forks.find(f=>f.at>=start&&f.at<end)
   const rhythm=patterns[k]
   for(let i=0,at=start+25;at<end-17;i++,at+=20+(k*7+i*11)%10){
     if(f&&at>f.at-58&&at<f.at+142)continue
     const kind=kinds[rhythm[i%rhythm.length]]
     // Gaps align with the edges of two-metre paving panels.
     obstacles.push([kind==='gap'?at+(1-at%2):at,kind,kind==='seal'||kind==='chimney'?(k+i*2)%3-1:0])
   }
   if(!f)stretch(start,end,0,obstacles)
   else{
     stretch(start,f.at,0,obstacles.filter(([at])=>at<f.at))
     for(const side of [-1,1] as const){
       const a=f.at
       stretch(a+14,a+119,side,[[a+39,side===1?'crate':'linen'],[a+65,'seal',side],[a+91,side===1?'gap':'chimney',0]])
     }
     stretch(f.at+134,end,0,obstacles.filter(([at])=>at>f.at))
   }
 }
 // Add short beats in the long run-outs after forks, leaving time
 // to re-centre before the next seal or cart.
 let roll=(variant+Math.imul(lap,7919))>>>0
 const draw=()=>{roll=(Math.imul(roll,1664525)+1013904223)>>>0;return roll>>>16}
 put(598,'barrels')
 put(1594,'portcullis')
 put(1772,'load')
 put(2000,'barrels')
 for(const at of [2488,2630,2826,3500,3786,4492])put(at,draw()%2?'barrels':'portcullis')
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
 const omitted=new Set<Item>()
 for(const o of items){
   if(!moving(o.kind))continue
   if(o.kind==='load')o.lane=draw()%2?1:-1
   for(const c of items){
     if(c.kind!=='florin'||c.branch!==o.branch||c.s<o.s-13||c.s>o.s+5)continue
     if(Math.abs(o.s-c.s)<2.9)omitted.add(c)
     c.lane=o.lane
   }
 }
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
 return items.filter(o=>!omitted.has(o)).sort((a,b)=>a.s-b.s)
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
 items:Item[]
 upcoming:Item[]
 constructor(readonly variant=Math.floor(Math.random()*4294967296)){
   this.items=makeRoute(0,variant)
   this.upcoming=makeRoute(1,variant)
 }
 flawless=0
 trialHearts=0
 lastPrize=-100
 get trial(){return trials.find(v=>this.s>=v.start&&this.s<v.end)}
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
 private cursor=0
 get firstVisible(){return this.cursor}
 get speed(){return kmh(this.distance)/3.6}
 get choice(){const f=junction(this.s);return f&&this.s<f.at&&this.s>=f.at-(f.at===fork?23:32)?f:undefined}
 get choosing(){return !!this.choice}
 get ended(){return !this.hearts}
 get score(){return Math.floor(this.distance)*5+this.coins*10+this.seals*500+this.bonus+this.deliveries*5000+this.spins*250+this.flawless*trialPrize}
 get next(){
   for(let i=this.cursor;i<this.items.length;i++){
     const o=this.items[i]
     if(!o.done&&o.kind!=='florin'&&o.kind!=='seal'&&o.s>=this.s&&(!o.branch||o.branch===this.branch))return o
   }
   return undefined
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
   const f=junction(this.s)
   if(!f)this.branch=0
   if(f&&before<f.at&&this.s>=f.at){this.branch||=this.lane>0?1:-1;this.lane=0}
   // Keep the courier on the chosen side until the paths separate.
   const carry=f&&this.s>=f.at?this.branch*(1-ease(this.s,f.at,f.at+18)):0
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
   while(this.cursor<this.items.length&&this.items[this.cursor].s<this.s-1.1)this.cursor++
   for(let i=this.cursor;i<this.items.length;i++){
     const o=this.items[i]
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
     if(moving(o.kind)){
       const along=o.kind==='barrels'?d+barrelTravel(d):d
       if(along>(o.kind==='barrels'?.72:.52))continue
       const safe=o.kind==='load'?Math.abs(this.x-loadX(o.lane,d))>1.82:
         o.kind==='barrels'?this.y>.91:this.slide>0&&this.y===0
       if(!safe&&!this.invulnerable){this.hearts--;this.invulnerable=1.18}
       o.done=true
       continue
     }
     if(o.kind==='cart'){
       if(d<0){o.done=true;continue}
       if(d>.96||this.x*o.lane>cartHalfLength-cartAxle(d)+.32)continue
       o.done=true
       if(!this.invulnerable){this.hearts--;this.invulnerable=1.18}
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
