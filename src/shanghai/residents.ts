import {dialogue} from './acting'
import {patios,type Patio} from './terraces'
import {visits,units,passage,front,type Visit} from './shops'
import {at,streets,crossings,corners,pedestrianGreen} from './avenue'
import {random} from './materials'
import {smooth,walker,partySize,type Hazard} from './course'
import {wardrobe} from './wardrobe'

const skin=[0xc9916c,0xe0b28a,0xd19a73,0x9e664e,0xe7be9e,0xba8363]
type Role='phone'|'chat'|'stroll'|'pair'|'cross'|'coffee'|'shop'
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
   const bulk=.86+frame*.092
   const weight=(older?.65:.81)+traits()*.35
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
     shift:weight*(relaxed?1.06:.84),rise:weight*(brisk?.81:.595),
     clearance:(older?.49:brisk?.88:.63)+motion()*.24,
     lean:(older?.078:role==='phone'&&!earCall?.047:brisk?.038:.009)+.026*drift,
     stance:(female?.081:.093)+.019*motion()
   }
   const layer=motion(),collar=motion(),fabric=motion(),part=motion()
   return {s,x,role,visit,staff,tile,gait,layer,collar,fabric,part,service:0,patio:undefined as Patio|undefined,meeting:s,heading,speed,phase,partner,encounter:undefined as Encounter|undefined,female,older,scale,hair,...outfit,build,width,bulk,weight,drift,focus,blinkRate,earphones,watch,earCall,
     length:(older?1.09:1.26)*scale*outfit.stride,offset:r()*8,style:r(),skin:pick(skin),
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
   return people
 }
 for(const [from,to] of streets)for(const side of [-1,1]){
   const end=Math.min(to-2,401)
   let s=Math.max(from+3,1)+r()*3
   while(s<end){
     const phase=r()*6.28,kind=r(),dir=r()<.5?0:Math.PI
     const speed=.77+r()*.68
     const pair=kind<.18,still=kind>=.18&&kind<.39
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
 for(const s of [11,43,82,111,163,185,235,291,356,382,397]){
   const k=r()<.5?1:-1
   const role=r()
   people.push(person(s+r()*1.8,k*3.24,role<.3?'phone':role<.64?'coffee':'stroll',Math.PI,.86+r()*.4,r()*6.28,0))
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
   const customer=person(shop.s+shop.offset,shop.side*front,exiting&&shop.kind===1?'coffee':'shop',
     dir*Math.PI/2,visit.pace,r()*6.28,0,visit)
   if(exiting||delivery)customer.style=.74
   if(delivery){customer.hat=true;customer.top=0xd87324}
   people.push(customer)
 }
 for(const shop of units){
   if(shop.kind!==0&&shop.kind!==1&&shop.kind!==6&&r()<.68)continue
   const salon=shop.kind===6
   const worker=person(shop.s-shop.offset*.79+(salon?.547:0),shop.side*(salon?front+1.24:10.78),
     'shop',salon?Math.PI+shop.side*.22:-shop.side*Math.PI/2,0,r()*6.28,shop.kind,undefined,true)
   worker.top=shop.kind===1?0x20503b:shop.kind===6?0x292d32:0xf8e8d1
   worker.style=.51
   people.push(worker)
   if(shop.kind===1&&shop.s>0&&(shop.id+seed)%3===0)baristas.push(worker)
   if(shop.kind===2&&(shop.id+seed)%3===1){
     const u=shop.s-shop.offset*.79,phase=r()*6.28
     for(const side of [-1,1])people.push(person(u+.412*side,shop.side*7.68,'shop',
       shop.side*Math.PI/2+.34*shop.side*side,0,phase,side))
   }
 }
 // Cast the playable groups separately from background walkers. The
 // first pair strolls towards us, the later group has stopped for directions.
 for(const hazard of events){
   if(hazard.kind!=='group')continue
   const phase=r()*6.28,walking=hazard.s<60
   for(let i=0;i<partySize(hazard,seed);i++){
     const a=walker(hazard,hazard.s,i)
     const heading=walking?Math.PI:(i===0?1.83:i===1?-1.31:Math.PI-.21)
     const actor=person(a.z,a.x,walking?'pair':i===1?'phone':'chat',heading,walking?1.12:0,
       phase,i===0?1:i===1?-1:0)
     actor.encounter={hazard,index:i}
     actor.meeting=hazard.s
     actor.earCall=false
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
 return people
}
export type Resident=ReturnType<typeof residents>[number]

const sides:Record<number,number>=Object.fromEntries(crossings.map(c=>[c.s,c.side]))
export function location(p:Resident,s:number,seed=0){
 const delta=s-p.s
 // The street clock is based on route progress. Replays, pausing and seeking
 // all restore the same gathering without accumulating off-screen drift.
 const pace=1.2*(10.4+.0056*p.meeting)
 const elapsed=delta/pace
 const dir=Math.cos(p.heading)
 let x=p.x
 let z=p.s,walk=p.speed>0?1:0,metres=0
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
   const f=passage(p.visit,s),q=at(f.z,f.x)
   return {x:q.x,z:q.z,yaw:q.a+p.heading,walk:f.walk,metres:f.travel,cycle:f.travel/p.length+p.offset,
     talking:false,gaze:Math.sin(p.phase+elapsed),elapsed,side:f.x,station:f.z}
 }
 if(p.encounter){
   const {hazard,index}=p.encounter
   const a=walker(hazard,s,index)
   z=a.z;x=a.x;metres=a.step
 }else if(p.role==='cross'){
   const travel=Math.max(0,delta-pedestrianGreen)/pace
   walk=smooth(travel,0,.4)
   metres=p.speed*(travel>=.4?travel-.2:travel*travel*2.5*(1-travel/.8))
   z=p.s+dir*(metres-7.03)
   // The taxi is on the centreline. Wait at the kerb on the occupied side.
   if(p.partner===sides[p.s]*(seed%2?-1:1)){z=p.s-dir*7.03;walk=metres=0}
 }else if(p.speed){
   const section=streets.find(([lo,hi])=>p.s>=lo&&p.s<=hi)!
   const margin=dir>0?p.s-section[0]-1:section[1]-p.s-1
   const limit=dir>0?section[1]-p.s-1:p.s-section[0]-1
   // The phase of two companions may differ, but they share their forward speed.
   const tempo=p.role==='pair'?.07:.12
   const target=p.speed*(elapsed+tempo*(Math.sin(p.phase+elapsed)-Math.sin(p.phase)))
   // Walkers slow to a halt before the kerb.
   const stop=target<0?margin:limit
   const d=Math.abs(target),range=Math.min(1.8,stop*.46)
   const blend=Math.max(0,Math.min(1,(d-stop+range)/(2*range)))
   walk=1-blend
   metres=Math.sign(target)*(d>=stop+range?stop:d-range*blend*blend)
   z+=metres*dir
   const yielding=Math.abs(x)<3.6?smooth(delta,-12,-2)*(1-smooth(delta,1,7)):0
   x+=Math.sign(x)*(.31*yielding+.182*p.drift*Math.sin(p.phase+.89*elapsed)*walk)
 }
 const q=at(z,x),gaze=dialogue((s-p.meeting)/pace,p.phase)
 const talking=p.staff?gaze>.22:(p.role==='chat'||p.role==='pair'||!!p.encounter||!!p.service)&&p.partner*gaze>.13
 const cycle=metres/p.length+p.offset
 return {x:q.x,z:q.z,yaw:q.a+p.heading,walk,metres,cycle,talking,gaze,elapsed,side:x,station:z}
}
