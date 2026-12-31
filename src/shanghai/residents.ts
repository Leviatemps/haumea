import {at,streets,crossings,corners,pedestrianGreen} from './avenue'
import {random} from './materials'
import {smooth} from './course'

const coats=[0xc9a37e,0x293848,0xe6e1d0,0x7d3445,0xd18d42,0x516f61,0x172b33,0xa85533,0x719aba,0xb7bd9b,0x353a45,0x335579,0x935865]
const denim=[0x263344,0x28272d,0x637b8f,0x736356,0x333331,0xcac1ab,0x3d4768]
const skin=[0xc9916c,0xe0b28a,0xd19a73,0x9e664e,0xe7be9e,0xba8363]
const bags=[0xac6142,0x38524a,0x303443,0xdbbc8f]
type Role='phone'|'chat'|'stroll'|'pair'|'cross'|'coffee'|'shop'
export function residents(seed:number){
 const r=random(seed*985+9453)
 const pick=(a:number[])=>a[Math.floor(r()*a.length)]
 function person(s:number,x:number,role:Role,heading:number,speed:number,phase:number,partner:number){
   const female=r()<.5,age=r(),older=age>.855
   const scale=(female?.87:.925)+r()*.096-(older?.046:0)
   const cut=Math.floor(r()*5)
   const hair=female?(r()<.4?1:2):r()<.75?0:3
   const tile=(older?8:age>.51?4:0)+Number(female)+2*(cut%2)
   return {s,x,role,tile,meeting:s,heading,speed,phase,partner,female,older,scale,cut,hair,
     length:(1.14+r()*.24)*scale,offset:r()*8,style:r(),width:(female?.89:.96)+r()*.15,
     top:pick(coats),base:pick(denim),bag:pick(bags),skin:pick(skin),shoes:pick([0x302724,0xf6f1e4,0x474852]),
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
 return people
}
export type Resident=ReturnType<typeof residents>[number]

const sides:Record<number,number>=Object.fromEntries(crossings.map(c=>[c.s,c.side]))
export function location(p:Resident,s:number,seed=0){
 const delta=s-p.s
 // The street clock is based on route progress. Replays, pausing and seeking
 // all restore the same gathering without accumulating off-screen drift.
 const elapsed=delta/(10.4+.0056*p.s)
 const dir=Math.cos(p.heading)
 const x=p.x
 let z=p.s,walk=p.speed>0?1:0,metres=0
 if(p.role==='cross'){
   const travel=Math.max(0,delta-pedestrianGreen)/(10.4+.0056*p.s)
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
 const q=at(z,x),gaze=Math.sin((s-p.meeting)*1.53/(10.4+.0056*p.meeting)+p.phase)
 const talking=(p.role==='chat'||p.role==='pair')&&p.partner*gaze>.13
 const cycle=metres/p.length+p.offset
 return {x:q.x,z:q.z,yaw:q.a+p.heading,walk,metres,cycle,talking,gaze,elapsed,side:x,station:z}
}
