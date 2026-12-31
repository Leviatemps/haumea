import {circle} from './encounters'
import {center,clearCrossing,ease,split,type Item} from './course'
import {pennants} from './quarter'
import {random} from './paint'
import type {Neighbour} from './neighbours'
import type {Wildlife} from './wildlife'

export const stroll={start:4806,end:4886,stops:[4840,4860,4880]}
export const scenes=['map','flowers','chess'] as const
export type Meeting={kind:typeof scenes[number],at:number,side:number,x:number,hue:number,delay:number,tempo:number}
type Space={s:number,side:number,radius:number}
export function meetings(seed:number,route:Item[],reserved:Space[],animals:Wildlife,staff:{s:number,side:number}[],tour=false){
 const r=random(Math.imul(seed^0x35fa1c,0x76293))
 const cast:Neighbour[]=[]
 function pair(kind:Meeting['kind'],at:number,side:number){
   const x=center(at)+side*3.78
   const meeting={kind,at,side,x,hue:Math.floor(4*r()),delay:tour?0:r()*1.8-.9,tempo:tour?1:.85+r()*.3}
   for(const seat of [-1,1] as const){
     const s=at+seat*.39,u=x-seat*side*.34
     let i=Math.floor(r()*65536)
     if(kind==='flowers'&&seat===1)i-=i%2
     if(tour&&((kind==='map'&&seat===1)||(kind==='flowers'&&seat===-1)||(kind==='chess'&&seat===1)))i|=1
     cast.push({meeting,seatIndex:seat,s,side,x:u,space:Math.abs(u-center(s)),i,role:'local',activity:'talk'})
   }
   reserved.push({s:at,side,radius:7})
 }
 for(const [j,kind] of scenes.entries()){
   if(tour){pair(kind,stroll.stops[j],j===1?1:-1);continue}
   // Stop between shopfronts. Leave stalls, carts, branches, animals
   // and the full sweep of each existing gathering undisturbed.
   const [start,end]=[[1010,1490],[2020,2480],[4520,4980]][j]
   const count=(end-start)/10,first=Math.floor(r()*count)
   outer:for(let i=0;i<count;i++){
     const at=start+10*((i+first)%count)
     if(!clearCrossing(at,12)||split(at-14)||split(at+14)||pennants.some(s=>Math.abs(s-at)<3))continue
     if(route.some(o=>o.kind!=='florin'&&o.kind!=='seal'&&Math.abs(o.s-at)<7))continue
     if(animals.some(a=>a.kind!=='swift'&&Math.abs(a.at-at)<14))continue
     const bank=r()<.5?1:-1
     for(const side of [bank,-bank]){
       if(staff.some(a=>a.side===side&&Math.abs(a.s-at)<3.2))continue
       if(reserved.some(a=>a.side===side&&Math.abs(a.s-at)<a.radius+7))continue
       pair(kind,at,side)
       break outer
     }
   }
 }
 return cast
}

// Local X faces the street, local Z runs between the two neighbours.
// The same continuous trajectory drives both wrists and the object.
// Anchor it to the approach, so a pause never skips the handoff.
export function meetingPose(m:Meeting,s:number,seat:number,slow:boolean,animate:boolean){
 const d=m.at-s,range=slow?10:21
 const u=animate?Math.max(-1,Math.min(1,(5+m.delay-d)*m.tempo/range)):0
 const ramp=(a:number,b:number)=>ease(u,a,b)
 const pulse=(a:number,b:number,c:number,d:number)=>ramp(a,b)*(1-ramp(c,d))
 const giver=seat===1
 const first=pulse(-.93,-.75,-.33,-.18),reply=pulse(-.21,-.06,.27,.39)
 const smile=pulse(.03,.16,.22,.38)
 const speak=giver?first:reply
 const nod=(giver?smile:pulse(-.47,-.31,-.23,-.14))
 const pass=ramp(-.66,-.055)+ramp(.055,.54)-1
 const scent=pulse(.31,.53,.74,.98)
 const point=pulse(-.16,.11,.44,.74)
 const follow=pulse(.05,.36,.66,.97)
 // e2–e4 followed by e7–e5. Each player takes a separate turn.
 const move=(white:boolean)=>{
   const a=white?-.85:-.14
   const f=ramp(a+.16,a+.41)
   return {z:(white?1:-1)*(.1625-.13*f),lift:.094*4*f*(1-f),reach:pulse(a,a+.16,a+.41,a+.59)}
 }
 const white=move(true),black=move(false)
 const turn=giver?white:black
 const map=m.kind==='map',flowers=m.kind==='flowers'
 const look=map?(giver?follow:point)*.72:flowers?.08*pass:.063*turn.reach
 const tilt=map?.49*(1-(giver?follow:point)):flowers?.23*(1-Math.abs(pass))+.25*scent:.53-.18*nod
 const lean=map?.1-.075*(giver?follow:point):flowers?.078*(1-Math.abs(pass))+(giver?0:.1*scent):.12+.128*turn.reach
 const x=map?.015:flowers?.097:.0325
 const y=map?1.18:flowers?1.205-.102*Math.abs(pass)+.19*scent:1.101+turn.lift
 const z=map?.135:flowers?.229*pass:turn.z
 const reach=map?1:flowers?(giver?1-ramp(.04,.38):ramp(-.41,-.04)):turn.reach
 return {x,y,z,reach,point,follow,look,tilt:tilt+.135*nod,lean,speak:m.kind==='chess'?.29*speak:speak,white,black}
}

export function localPoint(m:Meeting,x:number,z:number){
 return {x:m.x-m.side*(.754*x+.657*z),z:-m.at+.657*x-.754*z}
}

// One late arrival in a broad arcade. Reserve both the conversation
// and the approach, including the last two metres walked by the visitor.
export const gathering=4820
export function reunion(seed:number,reserved:Space[],route:Item[],animals:Wildlife,tour:boolean){
 const r=random(Math.imul(seed+31,0x353b17))
 const spots=tour?[gathering]:Array.from({length:92},(_,i)=>4520+i*5)
 const start=Math.floor(r()*spots.length)
 for(let j=0;j<spots.length;j++){
   const at=spots[(start+j)%spots.length]
   if(!tour&&(split(at-14)||split(at+14)||!clearCrossing(at,11)||route.some(o=>o.kind!=='florin'&&Math.abs(o.s-at)<8)||
     animals.some(a=>a.kind!=='swift'&&Math.abs(a.at-at)<10)))continue
   const preferred=tour?1:r()<.5?1:-1
   const side=[preferred,-preferred].find(bank=>!reserved.some(v=>v.side===bank&&Math.abs(v.s-at)<v.radius+8))
   if(!side)continue
   const points=[{s:at-.36,x:center(at)+3.22*side},{s:at-.70,x:center(at)+4.44*side},{s:at+1.04,x:center(at)+3.68*side}]
   const parts=circle(points,'chat',r)
   reserved.push({s:at,side,radius:8})
   return points.map(({s,x},j):Neighbour=>({s,x,side,i:Math.floor(65536*r()),role:'walker',
     activity:'talk',part:parts[j],arrival:at,space:Math.abs(x-center(s))}))
 }
 return []
}

// A braking ramp integrates speed to distance, including the final step.
export function joinWalk(seconds:number){
 const left=Math.max(0,seconds-.64)
 const u=Math.min(1,left/.59)
 const distance=1.19*(Math.max(0,left-.59)+.295*u*u)
 const travel=2.65*Math.tanh(distance/2.65)
 return {travel,motion:u*(1-(travel/2.65)**2),arrival:ease(seconds,2.38,.54)}
}
