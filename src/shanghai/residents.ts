import {visits,units,passage,front,type Visit} from './shops'
import {at,streets,crossings,corners,pedestrianGreen} from './avenue'
import {random} from './materials'
import {smooth} from './course'
import {wardrobe} from './wardrobe'

const skin=[0xc9916c,0xe0b28a,0xd19a73,0x9e664e,0xe7be9e,0xba8363]
type Role='phone'|'chat'|'stroll'|'pair'|'cross'|'coffee'|'shop'
export function residents(seed:number){
 const r=random(seed*985+9453)
 const tailor=random(2047+seed*10007)
 let previous=-1
 const pick=(a:number[])=>a[Math.floor(r()*a.length)]
 function person(s:number,x:number,role:Role,heading:number,speed:number,phase:number,partner:number,visit?:Visit,staff=false){
   const female=r()<.5,age=r(),older=age>.855
   const scale=(female?.87:.925)+r()*.096-(older?.046:0)
   const outfit=wardrobe(tailor,s,female,older,previous)
   previous=outfit.cut
   const hair=female?(r()<.4?1:2):r()<.75?0:3
   const tile=(older?8:age>.51?4:0)+Number(female)+2*Math.floor(2*r())
   return {s,x,role,visit,staff,tile,meeting:s,heading,speed,phase,partner,female,older,scale,hair,...outfit,
     length:(older?1.09:1.26)*scale*outfit.stride,offset:r()*8,style:r(),skin:pick(skin),
     hairColor:older?pick([0x645d56,0x999891,0x383430]):pick([0x1f1b1b,0x17181c,0x352421,0x432d24])}
 }
 const people:ReturnType<typeof person>[]=[]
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
   if(shop.kind===2&&(shop.id+seed)%3===1){
     const u=shop.s-shop.offset*.79,phase=r()*6.28
     for(const side of [-1,1])people.push(person(u+.412*side,shop.side*7.68,'shop',
       shop.side*Math.PI/2+.34*shop.side*side,0,phase,side))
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
 const pace=1.2*(10.4+.0056*p.meeting)
 const elapsed=delta/pace
 const dir=Math.cos(p.heading)
 const x=p.x
 let z=p.s,walk=p.speed>0?1:0,metres=0
 if(p.visit){
   const f=passage(p.visit,s),q=at(f.z,f.x)
   return {x:q.x,z:q.z,yaw:q.a+p.heading,walk:f.walk,metres:f.travel,cycle:f.travel/p.length+p.offset,
     talking:false,gaze:Math.sin(p.phase+elapsed),elapsed,side:f.x,station:f.z}
 }
 if(p.role==='cross'){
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
   const target=elapsed*p.speed
   // Walkers slow to a halt before the kerb.
   const stop=target<0?margin:limit
   const d=Math.abs(target),range=Math.min(1.8,stop*.46)
   const blend=Math.max(0,Math.min(1,(d-stop+range)/(2*range)))
   walk=1-blend
   metres=Math.sign(target)*(d>=stop+range?stop:d-range*blend*blend)
   z+=metres*dir
 }
 const q=at(z,x),gaze=Math.sin((s-p.meeting)*1.53/pace+p.phase)
 const talking=p.staff?gaze>.22:(p.role==='chat'||p.role==='pair')&&p.partner*gaze>.13
 const cycle=metres/p.length+p.offset
 return {x:q.x,z:q.z,yaw:q.a+p.heading,walk,metres,cycle,talking,gaze,elapsed,side:x,station:z}
}
