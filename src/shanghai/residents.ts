import {exchangePosition,type Exchange} from './lineTwo'
import {manifest,type Journey} from './passengers'
import {dialogue} from './acting'
import {patios,type Patio} from './terraces'
import {office,garage,inShop,servesCoffee,meal,serving,visits,units,passage,front,type Visit} from './shops'
import {doors,metroX} from './metroPath'
import {cruise as routePace,entry,at,streets,crossings,corners,pedestrianGreen,walkSignal} from './avenue'
import {random} from './materials'
import {party,partyPose,nightStalls,tables,kitchens,wheelRepairs} from './evening'
import {along,branchX,cleaning,lane,unload,traveler,alight,ladder,smooth,walker,partySize,type Hazard} from './course'
import {wardrobe} from './wardrobe'

const skin=[0xc9916c,0xe0b28a,0xd19a73,0x9e664e,0xe7be9e,0xba8363]
type Role='porter'|'jogger'|'phone'|'chat'|'stroll'|'pair'|'cross'|'coffee'|'shop'
export type Activity='mahjong'|'roll'|'repair'|'porter'|'reveler'|'dance'|'tray'|'doorman'|'smoke'|'embrace'|'couple'|'map'|'walk'|'child'|'parent'|'elder'|'escort'|'commuter'|'photo'|'taxi'|'glasses'|'hair'|'diner'|'waiter'|'cook'|'salon'|'counter'
type Encounter={hazard:Hazard,index:number}
export function residents(seed:number,events:readonly Hazard[]=[],upstairs=false){
 const r=random(seed*985+9453)
 const motion=random(17421+seed*939)
 const tailor=random(2047+seed*10007)
 // Separate random streams keep new faces and movement from shifting shops or traffic.
 const traits=random(4913+seed*309)
 const groups=[[0,12,2,14,16],[18,4,20,6,22],[24,26,28],[30,8,32,10,34]]
 const cursor=Array.from({length:8},()=>Math.floor(traits()*17))
 let previous=-1
 const pick=(a:number[])=>a[Math.floor(r()*a.length)]
 function person(s:number,x:number,role:Role,heading:number,speed:number,phase:number,partner:number,visit?:Visit,staff=false){
   const female=r()<.5,age=r(),older=age>.855
   const build=Math.floor(traits()*12)
   const frame=build%4,stature=Math.floor(build/4)
   const scale=(female?.862:.92)+r()*.083-(older?.038:0)+.044*(stature-1)
   const outfit=wardrobe(tailor,s,female,older,previous)
   previous=outfit.cut
   const hair=Math.floor(r()*10)+(female?10:0)
   const group=older?3:age>.66?2:age>.346?1:0
   const list=groups[group],slot=group*2+Number(female)
   const tile=list[cursor[slot]++%list.length]+Number(female)
   const width=outfit.width*.75+.25+(.076*(frame-1.5))
   const bulk=.836+frame*.098+.074*(age-.45)
   const weight=(older?.65:.81)+traits()*.35
   const load=.09*(frame-1.5)+(older?.11:0)+(role==='coffee'?.071:0)
   const drift=traits()-.5
   const focus=traits()
   const blinkRate=1.09+traits()*1.04
   const earphones=!older&&role!=='chat'&&traits()<.22
   const watch=traits()<.27
   const earCall=role==='phone'&&traits()<.36
   const brisk=speed>1.17,relaxed=role==='coffee'||role==='stroll'
   const gait={
     bias:motion()*2-1,delay:.095+motion()*.44,
     toe:.021+motion()*.14,contact:(older?.643:brisk?.577:.607)+motion()*.024,
     shift:weight*(relaxed?1.06:.84)*(1+load),rise:weight*(brisk?.81:.595)*(1-load*.57),
     clearance:(older?.49:brisk?.88:.63)+motion()*.24,
     lean:(older?.078:role==='phone'&&!earCall?.047:brisk?.038:.009)+.026*drift,
     stance:(female?.081:.093)+.019*motion()+.017*load
   }
   const layer=motion(),collar=motion(),fabric=motion(),part=motion()
   const unit=Math.abs(x)>6.7?units.find(u=>u.side===Math.sign(x)&&Math.abs(s-u.s)<=u.plot*.5):undefined
   const silhouette=age*.32+frame*.17+stature*.09
   return {voicePair:false,job:undefined as 'cleaner'|'visitor'|'colleague'|'handler'|'chase'|'office'|undefined,exchange:undefined as Exchange|undefined,silhouette,unit,journey:undefined as Journey|undefined,activity:'walk' as Activity,seat:0,serveSide:0,s,x,role,visit,staff,tile,gait,layer,collar,fabric,part,service:0,patio:undefined as Patio|undefined,meeting:s,heading,speed,phase,partner,encounter:undefined as Encounter|undefined,female,older,scale,hair,...outfit,build,width,bulk,weight,drift,focus,blinkRate,earphones,watch,earCall,
     length:(older?1.09:1.26)*scale*outfit.stride*(1-load*.25),offset:r()*8,style:r(),skin:pick(skin),
     hairColor:older?pick([0x645d56,0x999891,0x383430]):pick([0x1f1b1b,0x17181c,0x352421,0x432d24])}
 }
 const people:ReturnType<typeof person>[]=[]
 const baristas:ReturnType<typeof person>[]=[]
 if(upstairs){
   for(const [i,deck] of patios.entries()){
     const k=deck.side,phase=r()*6.28,variant=(i+seed)%3
     function guest(dz:number,dx:number,role:Role,yaw:number,partner=0,speed=0){
       const guest=person(deck.s+dz,k*(deck.edge+dx),role,yaw,speed,phase,partner)
       guest.patio=deck;guest.meeting=deck.s
       people.push(guest)
       return guest
     }
     if(variant!==2){
       guest(-2.78,1.27,'chat',-k*.36,1)
       guest(-1.37,1.16,'chat',Math.PI+k*.25,-1)
     }
     if(variant!==0){
       const actor=guest(3.64,.96,r()<.55?'phone':'coffee',-k*1.89)
       actor.earCall=seed%2===0
     }
     if(variant===2||deck.kind==='garden'){
       guest(1.23,1.76,'stroll',Math.PI,0,1.04+r()*.21)
     }
   }
   // Same rigs on both banks. Matching each group to one meeting station
   // keeps conversations, positions and reactions in phase across replays.
   for(const hazard of events)if(hazard.evening){
     const n=party(hazard),phase=r()*6.28
     for(let i=0;i<n;i++){
       const q=partyPose(hazard,hazard.s,i)
       const actor=person(hazard.s,q.x,n>1?'chat':'stroll',q.yaw,1,phase,i===2||n===1?0:i?-1:1)
       actor.encounter={hazard,index:i};actor.hat=false
       if(hazard.evening==='tipsy'){actor.activity='reveler';actor.style=.29}
       if(hazard.evening==='parcel'){actor.activity='porter';actor.style=.31}
       if(hazard.evening==='tray'){
         actor.activity='tray';actor.cut=4;actor.top=0xfff3d9;actor.base=0x20232b
         actor.shorts=actor.skirt=false;actor.style=.42
       }
       if(hazard.evening==='scuffle')actor.style=.41
       people.push(actor)
     }
   }
   for(const k of [-1,1])for(let i=0;i<29;i++){
     const s=3165+i*10
     const phase=r()*6.28
     function guest(dz:number,x:number,role:Role,yaw:number,partner=0,speed=0){
       const a=person(s+dz,k*x,role,yaw,speed,phase,partner)
       a.meeting=s
       people.push(a)
       return a
     }
     if([3215,3285,3355,3425].includes(s)&&k===(s===3285||s===3425?-1:1)){
       const cook=guest(0,6.42,'shop',-k*Math.PI/2)
       cook.activity='cook';cook.top=0xe6e1ca; cook.hat=true
       guest(.4,4.7,'shop',k*Math.PI/2)
       continue
     }
     if(i===8||i===28||i===15){
       const host=guest(-1.6,5.92,'shop',-k*1.95)
       host.cut=0;host.top=host.base=0x23202c;host.shorts=host.hat=host.skirt=false;host.activity='doorman';host.scale=1.05
       for(let j=0;j<2+(seed+i)%3;j++)guest(-2.87-j*.85,5.18+r()*.42,j%2?'phone':'shop',k*.31)
       continue
     }
     const kind=r()
     if(i===0){guest(1.63,4.54,'stroll',-k*2).activity='taxi';continue}
     if(i===1&&k>0){
       const driver=guest(-.38,4.19,'chat',Math.PI+.34,1)
       driver.top=0xb6dfeb;driver.base=0x203044;driver.hat=driver.shorts=driver.skirt=false;driver.cut=4
       guest(-1.61,4.1,'chat',.13,-1)
       continue
     }
     if(i===3&&k<0||i===20&&k>0){
       const a=guest(-.23,5.3,'pair',.07,1),b=guest(.23,5.3,'pair',Math.PI+.07,-1)
       a.activity=b.activity='embrace';b.scale=a.scale
       a.style=b.style=.29
     }else if(kind<.32){
       guest(-.74,5.37,'chat',.13*k,1)
       guest(.46,5.54,'chat',Math.PI-.29*k,-1)
       if(r()<.37)guest(-.38,4.61,'coffee',k*1.16)
     }else if(kind<.53){
       guest(-.86,5.71,'stroll',-k*1.87).activity='smoke'
     }else if(kind<.82){
       const dir=r()<.5?Math.PI:0,v=.78+r()*.61
       const pair=r()<.4
       const a=guest(-.44,4.37,pair?'pair':'stroll',dir,pair?1:0,v)
       if(pair)a.activity=guest(-.44,5.16,'pair',dir,-1,v).activity='couple'
     }else if(kind<.96)guest(-.69,5.87,'phone',-k*2.7)
   }
   // Locals stay on the fringes. Only scheduled encounters can block a lane.
   for(const k of [-1,1]){
     for(let i=0;i<13;i++){
       const s=3458+i*7.9+2.7*r()
       for(let j=0;j<(r()<.48?1:2);j++){
         const a=person(s+j*1.17,k*(3.74+r()*1.14),'stroll',-k*(1.4+r()*1.04),0,r()*6.28,0)
         a.activity='dance';a.hat=false;a.style=.41
         people.push(a)
       }
     }
     for(const s of [3572,3603,3638,3703,3731,3785,3816,3846,3886,3904,3923,3986]){
       if(r()<.23)continue
       const market=s>=3780&&s<3910
       const x=market?3.81:4.08,phase=r()*6.28
       const a=person(s,k*x,market?'shop':'chat',market?k*1.34:.23*k,0,phase,1)
       a.meeting=s;people.push(a)
       if(!market&&r()<.53){
         const b=person(s+1.25,k*(x+.13),'chat',Math.PI-.28*k,0,phase,-1)
         b.meeting=s;people.push(b)
       }
     }
   }
   for(const [s,k] of nightStalls){
     if(r()<.27)continue
     const vendor=person(s+2.5,k*6.19,'shop',-k*Math.PI/2,0,r()*6.28,0)
     vendor.meeting=s+2.5;vendor.activity='cook';vendor.hat=r()<.44
     vendor.top=pick([0xede2c2,0x354158,0x8e3333,0x4c715f])
     vendor.style=.33;people.push(vendor)
   }
   for(const [s,k] of [[3224,-1],[3413,1],[3662,-1],[3764,1],[3947,-1]]){
     const a=person(s+2*r(),k*(s<3450?4.26:3.72),'stroll',Math.PI,.28+r()*.45,r()*6.28,0)
     a.meeting=a.s;a.activity='reveler';a.hat=false;a.style=.31
     people.push(a)
   }
   for(const [s,k] of tables){
     for(let j=0;j<4;j++){
       const a=Math.PI*j/2
       const player=person(s-.82*Math.cos(a),4.34*k-.82*Math.sin(a),'chat',a,0,s*.138,j%2?-1:1)
       player.seat=.45;player.activity='mahjong';player.meeting=s;player.style=.35
       people.push(player)
     }
   }
   for(const [s,k] of kitchens){
     const chef=person(s,k*4.32,'shop',-k*Math.PI/2,0,r()*6.28,0)
     chef.meeting=s;chef.activity='cook';chef.hat=true;chef.top=0xe6dbca;chef.style=.37
     people.push(chef)
   }
   for(const [s,k] of wheelRepairs){
     const mechanic=person(s,k*4.11,'shop',k*Math.PI/2,0,r()*6.28,0)
     mechanic.meeting=s;mechanic.activity='repair';mechanic.cut=4;mechanic.top=0x46525b
     mechanic.skirt=mechanic.shorts=false;mechanic.base=0x233541;mechanic.style=.37
     people.push(mechanic)
   }
   for(const o of events)if(o.evening==='tire'){
     const a=person(o.s,-o.lane*4.46,'shop',o.lane*Math.PI/2,0,r()*6.28,0)
     a.meeting=o.s;a.activity='roll';a.style=.27;a.top=0x485560;people.push(a)
   }
   for(const [s,k] of [[4209,-1],[4246,1],[4274,-1],[4316,1],[4339,-1],[4430,1],[4481,-1]]){
     const phase=r()*6.28
     for(const j of [-1,1]){
       const a=person(s+j*.65,k*(3.25+r()*.24),'chat',j<0?.12*k:Math.PI-.13*k,0,phase,j)
       a.meeting=s
       if(j>0&&r()<.48)a.activity='smoke'
       people.push(a)
     }
   }
   for(const [a,b] of [[4518,4640],[4768,4890],[4920,5000]]){
     for(let s=a;s<b;s+=8+16*r()){
       const k=r()<.5?1:-1
       const walker=person(s,k*(4.68+.46*r()),r()<.32?'phone':'stroll',r()<.5?Math.PI:0,.83+r()*.43,r()*6.28,0)
       walker.meeting=s;people.push(walker)
     }
   }
   // Keep the sheltered shop entrances and the river rail free of through traffic.
   for(const [s,k] of [[4524,1],[4544,-1],[4594,1],[4634,-1],[4774,1],[4814,-1],[4844,1],[4884,-1],[4914,-1],[4964,-1]]){
     const phase=r()*6.28
     if(r()<.6){
       const partner=person(s+1.23,k*6.23,'chat',Math.PI+k*.25,0,phase,-1)
       partner.meeting=s
       people.push(person(s,k*5.87,'chat',k*.31,0,phase,1),partner)
     }else people.push(person(s,k*6.17,r()<.5?'phone':'shop',k*1.48,0,phase,0))
   }
   for(const s of [4908,4931,4966,4987])people.push(person(s,5.58,r()<.46?'coffee':'phone',1.22+r()*.68,0,r()*6.28,0))
   return markPairs(people)
 }
 for(const [from,to] of streets)for(const side of [-1,1]){
   const end=Math.min(to-2,entry-15)
   let s=Math.max(from+3,1)+r()*3
   while(s<end){
     const phase=r()*6.28,kind=r(),dir=r()<.5?0:Math.PI
     const speed=.77+r()*.68
     const pair=kind<.18,still=kind>=.18&&kind<.39
     if(side>0&&Math.abs(s-garage.s)<7){s+=4;continue}
     const role:Role=still?'chat':pair?'pair':kind<.54?'phone':kind<.69?'coffee':kind<.9?'stroll':'shop'
     const v=still||role==='shop'?0:speed
     const yaw=still?-side*.37:role==='shop'?side*1.41:dir
     const x=side*(pair?5.39:still?6.18:role==='shop'?6.34:dir?5.47:6.34)
     people.push(person(s,x,role,yaw,v,phase,pair||still?1:0))
     if(pair)people.push({...person(s+r()*.32,side*6.28,'pair',dir,speed,phase,-1),meeting:s})
     if(still)people.push({...person(s+1.23,x-.22*side,'chat',Math.PI+.24*side,0,phase,-1),meeting:s})
     s+=(pair||still?4.6:2.6)+r()*4.21
   }
 }
 // Small groups at the perimeter of each square leave the inside line open.
 for(const c of corners){
   const x=-c.side*4.68,phase=r()*6.28
   people.push(person(c.s-3,x,'chat',-.15*c.side,0,phase,1))
   people.push({...person(c.s-1.91,x-.12*c.side,'chat',Math.PI+.19*c.side,0,phase,-1),meeting:c.s-3})
   people.push(person(c.s+5,c.side*4.65,'phone',Math.PI-.45*c.side,0,r()*6.28,0))
 }
 // A few walkers near the runner, between the planters and the inlaid stripe.
 // Keep away from overhead gates, the wall run and the pedestrian signals.
 for(const s of [11,43,82,111,163,185,235,291,356,382,397,420,477,493,563,582,636,680,696]){
   const k=r()<.5?1:-1
   const role=r()
   const side=s===43?(seed%2?-1:1):s===291?-1:k
   people.push(person(s+r()*1.8,side*3.24,role<.3?'phone':role<.64?'coffee':'stroll',Math.PI,.86+r()*.4,r()*6.28,0))
 }
 for(const c of crossings){
   for(const k of [-1,1]){
     // Offset from all three playable lanes. Start after through traffic has cleared.
     people.push(person(c.s,k*3.12,'cross',k<0?0:Math.PI,1.42,r()*6.28,k))
   }
 }
 for(const visit of visits(seed)){
   const {shop,exiting,delivery}=visit
   const dir=shop.side*(exiting?-1:1)
   const customer=person(shop.s+shop.offset,shop.side*front,exiting&&shop.kind===1&&!delivery?'coffee':'shop',
     dir*Math.PI/2,visit.pace,r()*6.28,0,visit)
   if(office(shop)){
     customer.job='office';customer.role='coffee';customer.shorts=customer.hat=false
     customer.top=[0x435268,0x726958,0x473d4d,0x344c49][(seed+shop.id)%4]
   }
   if(exiting||delivery)customer.style=.74
   if(exiting&&shop.kind===1)customer.style=.42
   if(delivery){
     customer.hat=true;customer.top=0xd87324;customer.bag=0xf79c29
     customer.scale=.97;customer.width=1;customer.earphones=false
   }
   people.push(customer)
 }
 for(const shop of units){
   if(shop===garage||office(shop))continue
   if(shop.kind!==0&&shop.kind!==1&&shop.kind!==6&&r()<.68)continue
   const salon=shop.kind===6
   const worker=person(shop.s-shop.offset*.79+(salon?.547:0),shop.side*(salon?front+1.24:10.78),
     'shop',salon?Math.PI+shop.side*.22:-shop.side*Math.PI/2,0,r()*6.28,shop.kind,undefined,true)
   worker.top=shop.kind===1?0x20503b:shop.kind===6?0x292d32:0xf8e8d1
   worker.style=.51
   if(shop.kind===0){
     worker.activity='cook'
     worker.x=shop.side*(front+1.79)
     worker.scale=.97
     worker.shorts=false
   }
   people.push(worker)
   if(servesCoffee(shop,seed))baristas.push(worker)
   if(shop.kind===2&&(shop.id+seed)%3===1){
     const u=shop.s-shop.offset*.79,phase=r()*6.28
     for(const side of [-1,1])people.push(person(u+.412*side,shop.side*7.68,'shop',
       shop.side*Math.PI/2+.34*shop.side*side,0,phase,side))
   }
 }
 // Cast the playable groups separately from background walkers. The
 // first pair strolls towards us, the later group has stopped for directions.
 for(const hazard of events){
   if(hazard.rail==='cart'){
     const f=cleaning(hazard,hazard.s)
     const worker=person(f.worker,metroX(f.worker,hazard.lane*lane),'stroll',Math.PI,1.23,r()*6.28,0)
     worker.encounter={hazard,index:0}
     worker.job='cleaner';worker.meeting=hazard.s
     worker.top=0x187687;worker.hat=worker.shorts=worker.skirt=worker.earCall=false
     worker.scale=1;worker.style=.7;worker.length=1.28
     people.push(worker)
     continue
   }
   if(hazard.rail==='traveler'){
     for(let i=0;i<2;i++){
       const a=traveler(hazard,hazard.s,i)
       const chatting=hazard.lane===0
       const role=chatting?'chat':i===(seed+hazard.s)%2?'phone':'stroll'
       const actor=person(a.z,metroX(a.z,a.x),role,Math.PI,.8,r()*6.28,chatting?(i?1:-1):0)
       actor.earCall=false;actor.length=1.1+.19*actor.focus
       actor.encounter={hazard,index:i}
       actor.meeting=hazard.s
       people.push(actor)
     }
     continue
   }
   if(hazard.scene==='trolley'){
     const f=unload(hazard,hazard.s,seed)
     const actor=person(hazard.s,f.worker,'stroll',f.yaw,1.56,r()*6.28,0)
     actor.job='handler';actor.encounter={hazard,index:0}
     actor.hat=true;actor.style=.42;actor.shorts=actor.skirt=false;actor.scale=1
     actor.top=0x187687;actor.base=0x26374a;actor.cut=6
     people.push(actor)
     continue
   }
   if(hazard.scene==='door'){
     const actor=person(hazard.s-.84,hazard.lane*2.67,'stroll',0,1.22,r()*6.28,0)
     actor.encounter={hazard,index:0}
     actor.meeting=hazard.s;actor.style=.52
     people.push(actor)
     continue
   }
   if(hazard.scene==='ladder'||hazard.scene==='sofa'){
     for(const side of [-1,1]){
       const actor=person(hazard.s-.26,side*2.85,'porter',Math.PI,1.03,r()*6.28,0)
       actor.meeting=hazard.s;actor.encounter={hazard,index:side}
       actor.scale=1;actor.style=.12;actor.hat=true;actor.cut=6
       actor.top=0xe2691b;actor.base=0x203546;actor.skirt=actor.shorts=false
       actor.bag=0xffbc2f
       people.push(actor)
     }
     continue
   }
   if(hazard.kind==='crowd'){
     let phase=0
     for(let i=0;i<partySize(hazard,seed);i++){
       const a=walker(hazard,hazard.s,i)
       if(a.side!==1)phase=r()*6.28
       const role=a.side?'pair':hazard.scene==='jog'?'jogger':(i+hazard.s)%2?'phone':'coffee'
       const actor=person(a.z,a.x,role,role==='jogger'?0:Math.PI,a.speed,phase,-a.side)
       if(role==='jogger'){
         actor.earphones=actor.shorts=true;actor.skirt=false;actor.cut=1
         actor.top=hazard.lane>0?0x268e98:0xc6532f
         actor.style=.1;actor.length=1.97;actor.swing=1.13
         Object.assign(actor.gait,{contact:.39,clearance:1.46,lean:.12,rise:1.31})
       }
       if(role==='phone')actor.earCall=false
       if(hazard.s===410&&i===0){
         actor.job='visitor';actor.style=.17;actor.earphones=false
       }
       if(hazard.scene==='bus'&&i===2){
         actor.job='chase';actor.role='stroll';actor.earCall=false;actor.style=.32
         actor.swing=1.16;actor.length=1.56;actor.gait.lean=.078
       }
       actor.encounter={hazard,index:i}
       actor.meeting=hazard.s
       people.push(actor)
     }
     continue
   }
   if(hazard.kind!=='group')continue
   const phase=r()*6.28,walking=hazard.s<60||hazard.scene==='crossing'
   for(let i=0;i<partySize(hazard,seed);i++){
     const a=walker(hazard,hazard.s,i)
     const heading=walking?Math.PI:(i===0?1.83:i===1?-1.31:Math.PI-.21)
     const courier=hazard.scene==='crossing'&&i===0
     const actor=person(a.z,a.x,courier?'stroll':walking?(hazard.scene==='crossing'&&i===1?'phone':'pair'):i===1?'phone':'chat',heading,a.speed,
       phase,i===0?1:i===1?-1:0)
     actor.encounter={hazard,index:i}
     actor.meeting=hazard.s
     actor.earCall=false
     if(courier){
       actor.hat=true;actor.cut=6;actor.skirt=actor.shorts=false
       actor.top=actor.bag=seed%3?0x277ead:0xd36824
       actor.gait.lean=.078;actor.gait.rise*=.65;actor.length*=.9
     }
     if(hazard.s<60&&i===0){
       actor.job='colleague';actor.watch=true;actor.style=.24
       actor.top=actor.older?0x735441:0x426596
     }
     if(hazard.s<60&&i===1){
       actor.role='coffee';actor.style=.34;actor.earphones=false
     }
     if(i===2){actor.style=.14;actor.phase+=.52}
     people.push(actor)
   }
 }
 // The café customers are cast last so the extra actors never alter
 // the faces, clothes, or offsets assigned to the obstacle groups.
 for(const worker of baristas){
   const side=Math.sign(worker.x)
   worker.x=side*(front+.429)
   worker.service=1
   worker.shorts=false
   worker.scale=Math.max(.94,worker.scale)
   const guest=person(worker.s,side*(front-.435),'shop',side*Math.PI/2,
     0,worker.phase,-1)
   guest.service=-1
   guest.style=.4
   guest.scale=Math.max(.94,guest.scale)
   people.push(guest)
 }
 // Give the existing pedestrians individual errands, without reseeding the
 // playable groups. Two members of a family keep the same walking speed.
 let pairs=seed%5,solos=seed%4
 for(const [i,p] of people.entries()){
   if(p.encounter||p.visit||p.staff||p.service||!p.speed)continue
   if(p.role==='pair'&&p.partner===1){
     const other=people[i+1],family=pairs++%5
     if(family===1){
       p.activity=other.activity='couple'
       other.s=p.s
       other.x=p.x+Math.sign(p.x)*.79
       other.drift=p.drift
       p.speed=other.speed=Math.min(1.16,p.speed)
     }else if(family===3){
       p.activity='map'
       p.speed=other.speed=.71
     }
     if(family===0||family===2){
       const child=family===0
       p.activity=child?'parent':'escort'
       other.activity=child?'child':'elder'
       p.speed=other.speed=child?1.03:.78
       p.style=.38
       other.older=!child
       other.tile=(child?[12,14,16,2][Math.floor(traits()*4)]:[30,32,34][Math.floor(traits()*3)])+Number(other.female)
       other.scale=child?.655:.901
       other.length=child?.805:1.027
       other.width*=child?.94:1.07
       other.hairColor=child?0x261d16:0xa59c90
       other.style=child?.14:.84
       other.gait.lean=child?.021:.096
       other.gait.rise=child?1.17:.51
       other.gait.clearance=child?1.08:.62
       if(child){
         other.top=[0xd46441,0x249b9e,0xd4a03e,0x5886b6][i%4]
         other.bag=[0xe6a13b,0x447593,0xd15d49][i%3]
       }
     }
   }else if(p.role==='stroll'||p.role==='phone'&&!p.earCall){
     const n=solos++%6
     if(n===0&&!p.older&&Math.abs(p.x)>4){
       p.activity='commuter';p.speed=1.69;p.swing=1.16;p.style=.72
       p.gait.lean=.079;p.top=[0x344356,0xacc2cf,0x444442,0x673f34][i%4];p.base=0x263344;p.role='stroll';p.watch=true
     }else if(n===1&&p.role==='stroll'){
       p.activity='glasses';p.style=.91
     }else if(n===2&&p.role==='stroll'&&!p.hat){
       p.activity='hair'
     }
   }
 }
 for(const shop of units){
   if(shop===garage||office(shop))continue
   const k=shop.side,plan=meal(shop,seed),phase=r()*6.28
   if(plan?.diners){
     const center=shop.s+plan.z
     for(let i=0;i<plan.diners;i++){
       const side=i===0?1:-1
       const guest=person(center+.786*side,plan.x,'shop',side===1?Math.PI:0,0,phase,side)
       guest.activity='diner';guest.seat=plan.seat
       guest.meeting=center;guest.style=.34;guest.hat=false
       guest.scale=.93+.071*r()
       if(plan.diners===1)guest.partner=0
       people.push(guest)
     }
     if(plan.serve){
       const server=person(center,k*8.15,'shop',-k*Math.PI/2,1,phase,0,undefined,true)
       server.activity='waiter';server.serveSide=plan.dir
       server.scale=.97;server.top=0xf5ebd2;server.base=0x392921
       server.hat=false;server.shorts=false;server.style=.37
       people.push(server)
     }
   }
   if((shop.kind===6&&(shop.id+seed)%3!==0)||(shop.kind===1&&!servesCoffee(shop,seed))){
     const salon=shop.kind===6
     const guest=person(shop.s-shop.offset*.79+(salon?0:.91),k*(front+(salon?1.09:.359)),
       'shop',k*Math.PI/2,0,phase,0)
     guest.activity=salon?'salon':'counter'
     guest.seat=salon?.944:.758;guest.style=.43;guest.hat=false
     if(salon)guest.top=0x354351
     people.push(guest)
   }
 }
 // The photographer stands at the open edge of the square. The waiting
 // passenger is on the side from which the taxi actually approaches.
 for(const c of corners){
   if((seed+c.s)%3===1&&c.s>200)continue
   const tourist=person(c.s-6.1,-c.side*3.78,'shop',c.side*1.13,1.12,r()*6.28,0)
   tourist.activity='photo';tourist.style=.11;people.push(tourist)
 }
 for(const c of crossings){
   if(c.kind!=='taxi')continue
   const side=c.side*(seed%2?-1:1)
   const passenger=person(c.s-8.37,side*3.59,'shop',side*.51,0,r()*6.28,0)
   passenger.activity='taxi';passenger.style=.75;people.push(passenger)
 }
 if(events.length)for(const ticket of manifest(seed)){
   const {s,x,journey,heading,speed,phase,partner,meeting}=ticket
   const role=journey==='talk'?'chat':journey==='scroll'||journey==='standPhone'?'phone':journey==='wait'&&r()<.28?'coffee':'stroll'
   const guest=person(s,x,role,heading,speed,phase,partner)
   guest.journey=journey;guest.meeting=meeting
   guest.earCall=false
   if(x>3){
     if(journey!=='stand'&&journey!=='standPhone')guest.seat=.57
     guest.scale=Math.min(1.02,guest.scale)
     guest.earphones=journey==='rest'||journey==='ride'&&r()<.57
     if(guest.seat)guest.gait.lean=journey==='rest'?.14:journey==='read'?.115:journey==='scroll'?.081:.012+r()*.043
   }
   people.push(guest)
 }
 if(events.length)for(const door of doors)for(const enter of [false,true]){
   const exchange={door,enter,delay:r()*1.7}
   const position=exchangePosition(exchange,door)
   const passenger=person(position.z,position.x,'stroll',position.yaw,1.42,r()*6.28,0)
   passenger.exchange=exchange
   passenger.style=enter?.14:.43
   people.push(passenger)
 }
 // Keep background pedestrians off the bus bay, the metro stairwell and
 // parked vehicles. The playable passengers have their own paths.
 return markPairs(people.filter(a=>a.encounter||a.visit||a.staff||a.service||a.seat||Math.abs(a.x)>6.7||
   !events.some(o=>{
     // A pair shares one reservation. Filtering each shoulder separately
     // could leave a parent alone on the edge of a bus bay.
     const side=Math.sign(a.x),s=a.role==='pair'||a.role==='chat'?a.meeting:a.s
     if(o.kind==='gantry'&&Math.abs(a.x)<4&&Math.abs(s-o.s)<5)return true
     if(o.scene==='tailgate'&&side>0&&Math.abs(s-o.s)<5)return true
     if(o.scene==='trolley'&&side===(seed%2?-1:1)&&Math.abs(s-o.s)<9)return true
     if(o.scene==='terrace'&&Math.abs(a.x)<4&&Math.abs(s-o.s)<6)return true
     if(o.kind==='scooter'&&side===o.lane&&Math.abs(s-o.s-10)<11)return true
     if(o.scene==='bus')return side===-1&&Math.abs(s-o.s-1)<10
     if(o.scene==='metro')return side===(-o.lane||1)&&Math.abs(s-o.s-2)<7.5
     return o.scene==='door'&&side===o.lane&&Math.abs(a.x)<4.95&&Math.abs(s-o.s)<6
   })))
}
// Avoid disembodied exchanges. Only link actual adult conversational
// partners with the two recorded timbres, after filtering bus bays.
function markPairs<T extends {meeting:number,partner:number,role:Role,female:boolean,activity:Activity,voicePair:boolean}>(people:T[]){
 for(let i=1;i<people.length;i++){
   const a=people[i-1],b=people[i]
   if(a.meeting===b.meeting&&a.partner*b.partner<0&&a.female!==b.female&&
     a.activity!=='child'&&b.activity!=='child'&&(a.role==='pair'||a.role==='chat')){
     a.voicePair=true
   }
 }
 return people
}
export type Resident=ReturnType<typeof residents>[number]

const sides:Record<number,number>=Object.fromEntries(crossings.map(c=>[c.s,c.side]))
export function location(p:Resident,s:number,seed=0){
 const delta=s-p.s
 // The street clock is based on route progress. Replays, pausing and seeking
 // all restore the same gathering without accumulating off-screen drift.
 const pace=routePace(p.meeting)
 const elapsed=delta/pace
 const dir=Math.cos(p.heading)
 let x=p.x
 let z=p.s,walk=p.speed>0?1:0,metres=0
 if(p.s>=3160){
   const o=p.encounter,pose=o?partyPose(o.hazard,s,o.index):undefined
   const time=(s-p.meeting)/pace
   const unsteady=p.activity==='reveler'&&!o
   const beat=time*(1.9+p.focus)+p.phase
   const travel=3*Math.tanh(time*p.speed/3)*(unsteady?.8:1)+(unsteady?.071*Math.sin(beat):0)
   const station=pose?.z??p.s+dir*travel,side=pose?.x??p.x+(unsteady?.24*Math.sin(beat)+.096*Math.cos(beat*1.61):0)
   const q=at(along(station),side),gaze=dialogue(time,p.phase)
   const metres=pose?.metres??travel
   return {x:q.x,z:q.z,yaw:q.a+(pose?.yaw??p.heading+(unsteady?.35*Math.sin(beat-.6):0)),walk:pose?.walk??walk*(1-(travel/3)**2),
     metres,cycle:metres/p.length+p.offset,talking:p.activity!=='embrace'&&p.partner*gaze>.13,
     gaze,elapsed,side,station}
 }
 if(p.exchange){
   const f=exchangePosition(p.exchange,s)
   return {...f,station:f.z,side:f.x,elapsed,cycle:f.metres/p.length+p.offset,talking:false,gaze:0}
 }
 if(p.journey==='walk'){
   const t=Math.tanh(elapsed*p.speed/2.5),travel=2.5*t
   const station=p.s+dir*travel
   return {x,z:station,yaw:p.heading,walk:1-t*t,metres:travel,cycle:travel/p.length+p.offset,
     talking:false,gaze:0,elapsed,side:x,station}
 }
 if(p.patio){
   const deck=p.patio
   // Walk towards the near end of the balcony, easing to a stop at the rail.
   const time=(s-p.meeting)/pace
   const raw=time*p.speed
   const travel=5*Math.tanh(raw/5)
   const station=p.s-travel
   const gaze=dialogue(time,p.phase)
   return {x,z:deck.z+station-deck.s,yaw:p.heading,walk:walk*(1-(travel/5)**2),
     metres:travel,cycle:travel/p.length+p.offset,talking:p.partner*gaze>.13,
     gaze,elapsed:time,side:x,station}
 }
 if(p.visit){
   const f=passage(p.visit,s),q=inShop(p.visit.shop,f.z,f.x)
   const moment=p.job==='office'?(s-p.visit.at)/pace:elapsed
   return {x:q.x,z:q.z,yaw:q.a+p.heading+f.turn,walk:f.walk,metres:f.travel,cycle:f.travel/p.length+p.offset,
     talking:false,gaze:Math.sin(p.phase+elapsed),elapsed:moment,side:f.x,station:f.z}
 }
 if(p.activity==='waiter'){
   const f=serving(elapsed),dir=p.serveSide
   const station=p.s+dir*f.along,q=p.unit?inShop(p.unit,station,x):at(station,x)
   const yaw=q.a+p.heading+(1-f.turn)*dir*Math.sign(x)*Math.PI/2
   return {x:q.x,z:q.z,yaw,walk:f.walk,metres:f.along,cycle:f.along/p.length+p.offset,
     talking:false,gaze:0,elapsed,side:x,station}
 }
 if(p.activity==='photo'){
   // Ease to a standstill before lifting the camera, then resume walking.
   const before=Math.min(0,elapsed+2.32),after=Math.max(0,elapsed+.25)
   const approach=before*before/(.58-before),departure=after*after/(.58+after)
   const metres=p.speed*(departure-approach)
   const walk=1-(.58/(.58+after-before))**2
   const station=p.s+metres,q=at(station,x)
   return {x:q.x,z:q.z,yaw:q.a+p.heading*(1-walk),walk,metres,cycle:metres/p.length+p.offset,
     talking:false,gaze:0,elapsed,side:x,station}
 }
 if(p.encounter){
   const {hazard,index}=p.encounter
   if(p.job==='handler'){
     const f=unload(hazard,s,seed),q=at(z,f.worker)
     return {x:q.x,z:q.z,yaw:q.a+f.yaw,walk:f.walk,metres:f.step,cycle:f.step/p.length+p.offset,
       talking:false,gaze:0,elapsed,side:f.worker,station:z}
   }
   if(p.job==='cleaner'){
     const f=cleaning(hazard,s)
     return {x,z:f.worker,yaw:Math.PI,walk:f.walk,metres:f.step,
       cycle:f.step/p.length+p.offset,talking:false,gaze:0,elapsed,side:x,station:f.worker}
   }
   if(hazard.rail==='traveler'){
     const a=traveler(hazard,s,index),x=metroX(a.z,a.x)
     const together=p.role==='chat'?1-smooth(s,hazard.s-32,hazard.s-14):0
     const turn=(index?1:-1)*(.18+.83*together)
     const yaw=Math.PI+turn*(1-a.walk)+a.turn*a.walk
     const gaze=together*dialogue((s-hazard.s)/pace,hazard.s)
     return {x,z:a.z,yaw,walk:a.walk,metres:a.step,
       cycle:a.step/p.length+p.offset,talking:gaze*p.partner>0,gaze,elapsed,side:x,station:a.z}
   }
   if(hazard.scene==='door'){
     const f=alight(hazard,s),q=at(f.z,f.x)
     return {x:q.x,z:q.z,yaw:q.a+f.yaw,walk:smooth(s,hazard.s-19,hazard.s-14),
       metres:f.step,cycle:f.step/p.length+p.offset,talking:false,gaze:0,elapsed:(s-hazard.s)/pace,side:f.x,station:f.z}
   }
   if(hazard.scene==='ladder'||hazard.scene==='sofa'){
     const f=ladder(s,hazard.s),station=f.z+.255,q=at(station,x)
     return {x:q.x,z:q.z,yaw:q.a+Math.PI,walk,metres:f.step,cycle:f.step/p.length+p.offset,
       talking:false,gaze:0,elapsed:(s-hazard.s)/pace,side:x,station}
   }
   const a=walker(hazard,s,index)
   z=a.z;x=a.x;metres=a.step
   if(hazard.scene){
     const forward=walker(hazard,s+.1,index)
     const dx=forward.x-x,dz=forward.z-z
     const moving=Math.hypot(dx,dz)*pace*10
     const heading=Math.atan2(dx,dz)
     // Ease out of the pose before the first sidestep. Keep the head from
     // snapping through a right angle when someone starts walking.
     const face=hazard.s===410?Math.PI+(index<2?-.37:.37):Math.PI
     const yaw=face+Math.atan2(Math.sin(heading-face),Math.cos(heading-face))*smooth(moving,.02,.84)
     walk=smooth(moving,0,.51)
     const q=at(z,branchX(z,x,false)),gaze=dialogue((s-p.meeting)/pace,p.phase)
     return {x:q.x,z:q.z,yaw:q.a+yaw,walk,metres,cycle:metres/p.length+p.offset,
       talking:p.role==='pair'&&p.partner*gaze>.13,gaze,elapsed,side:x,station:z}
   }
 }else if(p.role==='cross'){
   const hesitation=p.focus>.49?Math.min(.26+.48*p.focus,-pedestrianGreen/pace-.41):0
   const blocked=sides[p.s]*(seed%2?-1:1)
   // When the signal changes, anyone already crossing continues.
   const travel=walkSignal(Math.min(0,delta),p.partner,blocked)?Math.max(0,(delta-pedestrianGreen)/pace-hesitation):0
   walk=smooth(travel,0,.4)
   metres=p.speed*(travel>=.4?travel-.2:travel*travel*2.5*(1-travel/.8))
   z=p.s+dir*(metres-7.03)
 }else if(p.speed){
   const section=streets.find(([lo,hi])=>p.s>=lo&&p.s<=hi)!
   const margin=dir>0?p.s-section[0]-1:section[1]-p.s-1
   const limit=dir>0?section[1]-p.s-1:p.s-section[0]-1
   // The phase of two companions may differ, but they share their forward speed.
   const tempo=p.role==='pair'?.07:p.older?.045:.08+.08*p.focus
   // Parent and child pause together, then turn away from the display.
   // Integrate a smooth velocity dip so a planted foot does not slide.
   const family=p.activity==='parent'||p.activity==='child'
   const t=family?(s-p.meeting)/pace:elapsed
   const eased=(u:number)=>u<=0?0:u>=1?u-.5:u*u*u*(1-u*.5)
   const delay=family?.61*(eased((t+2.55)/.61)-eased((t+.72)/.61)):0
   // Speed up after the glance at the watch. Integrating the change
   // of speed keeps the foot cycle tied to the travelled distance.
   const late=p.activity==='commuter'?.59*.79*eased((t+1.43)/.79):0
   // Walk more slowly while listening on a call, then regain pace.
   const listening=p.earCall?.34+.18*p.focus:0
   const hold=listening*.76*(eased((t+2.35)/.76)-eased((t+.72)/.76))
   const target=late-p.speed*hold+p.speed*(family?(t>=-1.94&&t<=-.72?-.415:t+1.83-delay):t+tempo*(Math.sin(p.phase+t)-Math.sin(p.phase)))
   // Walkers slow to a halt before the kerb.
   const stop=target<0?margin:limit
   const d=Math.abs(target),range=Math.min(1.8,stop*.46)
   const blend=Math.max(0,Math.min(1,(d-stop+range)/(2*range)))
   walk=1-blend
   if(listening)walk*=1-listening*(smooth(t,-2.35,-1.59)-smooth(t,-.72,.04))
   if(family)walk*=1-smooth(t,-2.55,-1.94)+smooth(t,-.72,-.11)
   metres=Math.sign(target)*(d>=stop+range?stop:d-range*blend*blend)
   z+=metres*dir
   if(p.activity==='commuter'){
     const pass=smooth(t,-3.3,-1.5)*(1-smooth(t,-.45,1.33))
     x-=Math.sign(x)*(Math.abs(x)-4.96)*pass
   }
   const yielding=Math.abs(x)<3.6?smooth(delta,-12,-2)*(1-smooth(delta,1,7)):0
   x+=Math.sign(x)*(.31*yielding+.182*p.drift*Math.sin(p.phase+.89*elapsed)*walk)
 }
 const q=p.unit?inShop(p.unit,z,x):at(z,x),gaze=dialogue((s-p.meeting)/pace,p.phase)
 const talking=p.staff?gaze>.22:(p.role==='chat'||p.role==='pair'||!!p.encounter||!!p.service)&&p.partner*gaze>.13
 const cycle=metres/p.length+p.offset
 const browsing=p.activity==='child'||p.activity==='parent'
 const pause=browsing?smooth((s-p.meeting)/pace,-2.34,-1.7)*(1-smooth((s-p.meeting)/pace,-.82,-.18)):0
 const gazeAtWindow=Math.sign(x)*dir*pause*(p.activity==='child'?1.31:.56)
 return {x:q.x,z:q.z,yaw:q.a+p.heading+gazeAtWindow,walk,metres,cycle,talking,gaze,elapsed,side:x,station:z}
}
