import {at,curved,pace as routePace,entry,streets} from './avenue'
import {random} from './materials'
import {ease} from './transfer'

export const signs=[
 ['手工面','HANDMADE NOODLES'],['咖啡','COFFEE'],['时装','FASHION'],['便利店','MINI MART'],
 ['鲜花','FLORIST'],['药房','PHARMACY'],['理发店','HAIR STUDIO']
]
export const front=8.85
export const units=streets.flatMap(([from,to],street)=>{
 const n=Math.round((to-from)/10),width=(to-from)/n
 const rng=random(2471+street)
 return Array.from({length:n},(_,i)=>[-1,1].map(side=>{
   const s=from+(i+.5)*width
   const kind=(i*3+(side>0?1:0)+street*2)%7
   // The two ends of a façade meet the next plots exactly, even on the
   // outside of a sweep. A shop and its door move in one rigid frame.
   const left=at(s-width/2,side*front),right=at(s+width/2,side*front)
   const dx=right.x-left.x,dz=right.z-left.z
   const a=Math.atan2(dx,dz)
   const frame={a,x:(left.x+right.x)/2-side*front*Math.cos(a),
     z:(left.z+right.z)/2+side*front*Math.sin(a)}
   const span=curved(s-width/2,s+width/2)?Math.hypot(dx,dz):width
   return {s,width:span,plot:width,frame,side,kind,id:street*100+i*2+Number(side>0),
     sliding:[1,3,5].includes(kind),offset:(rng()<.5?-1:1)*span*.226}
 })).flat()
})
export const garage=units.find(u=>u.id===319)!
export type Unit=typeof units[number]
// Two glazed office entrances in the commercial district. Keep a
// separate exit schedule so a missed shop visit cannot strand a worker.
export const office=(u:Unit)=>u.id===403||u.id===802
export function inShop(u:Unit,s:number,x:number){
 const {a,x:cx,z:cz}=u.frame,z=s-u.s
 return {x:cx+x*Math.cos(a)+z*Math.sin(a),z:cz+z*Math.cos(a)-x*Math.sin(a),a}
}
// Distribute take-away exchanges among the cafés instead of repeating
// one handoff in every shop along the extended boulevard.
const cafes=units.filter(u=>u.kind===1&&u.s>0)
export function servesCoffee(shop:Unit,seed:number){
 return shop.kind===1&&shop.s>0&&(cafes.indexOf(shop)+seed)%6===0
}
export function visits(seed:number){
 const r=random(461+seed*97873)
 const courier=seed%2===0?301:207
 let last=-20
 const visits=units.flatMap(shop=>{
   const {s,offset}=shop
   if(shop===garage||s<24||s>entry-15||s-last<13||r()<.32)return []
   last=s
   const exiting=r()<.53,at=s+offset-24-r()*6,pace=1.26+r()*.34
   const delivery=r()<.15&&[0,1,3].includes(shop.kind)||shop.id===courier
   return [{shop,exiting:delivery||exiting,at,pace,delivery}]
 })
 if(!visits.some(v=>v.delivery)){
   const shop=units.find(u=>u.id===courier)!
   const old=visits.find(v=>Math.abs(v.shop.s-shop.s)<13)
   const delivery={shop,exiting:true,at:shop.s+shop.offset-27,pace:1.41,delivery:true}
   if(old)Object.assign(old,delivery)
   else visits.push(delivery)
 }
 for(const shop of units.filter(office)){
   const existing=visits.find(v=>v.shop===shop)
   const employee={shop,at:shop.s+shop.offset-19-seed%5,exiting:true,pace:1.55+.08*(seed%4),delivery:false}
   if(existing)Object.assign(existing,employee)
   else visits.push(employee)
 }
 return visits.sort((a,b)=>a.shop.s-b.shop.s)
}
export type Visit=ReturnType<typeof visits>[number]
export function passage(visit:Visit,s:number){
 const {shop,at,pace,exiting}=visit
 const clock=(s-at)/routePace(shop.s)
 const dir=exiting?-1:1
 // A courier pauses by the collection shelf, then accelerates to the door.
 const depth=visit.delivery?collection(clock,pace).depth:clock*pace*dir
 const inside=depth>0
 const bend=inside?0:ease(-depth,1.11,2.4)
 const lateral=Math.min(1.91,Math.max(-2.01,depth+.46*bend))
 const travel=dir*lateral
 const walk=inside?1-ease(depth,visit.delivery?1.49:1.68,1.91):1-ease(-depth,2.51,2.79)
 const away=Math.sign(shop.offset)
 const turn=bend*away*shop.side*Math.PI*.5
 const shift=away*Math.min(1.19,Math.max(0,-depth-1.6))*bend
 const open=ease(clock,shop.sliding?-.89:-1.05,-.36)-ease(clock,.4,shop.sliding?1.06:1.17)
 return {open,walk,turn,travel:travel-dir*Math.abs(shift),x:shop.side*(front+lateral),z:shop.s+shop.offset+shift}
}

// Both the furniture and the cast use this plan. Keep the entrance, hatch
// and parked scooters free even when the street is mirrored.
export function table(shop:Unit){
 if(shop.s<0||shop.kind>1||shop.kind===1&&shop.id!==10&&shop.id!==104&&shop.id!==311)return
 const dir=-Math.sign(shop.offset)
 const z=dir*(1.22+.24*Math.cos(shop.id*1.72))
 return {x:7.39*shop.side,z,dir,seat:.48,radius:.464}
}

export function meal(shop:Unit,seed:number){
 const plan=table(shop)
 if(!plan)return
 const n=(shop.id*17+seed*7)%11
 const diners=n===0||n===8?0:n===1||n===4||n===7?1:2
 return {...plan,diners,serve:diners>0&&shop.kind===0&&n>4}
}

// Approach parallel to the façade, turn at the table, lower a bowl, release.
// The server's hand and the dish share one clock and one landing point.
export function serving(seconds:number){
 const end=seconds+2.46
 const walk=ease(end,-1.62,-1.26)*(1-ease(end,-.53,0))
 const turn=ease(end,-.64,.07)
 const reach=ease(end,0,.54)-ease(end,.77,1.29)
 const drop=ease(end,.28,.66)
 const u=Math.max(0,Math.min(1,(end+.53)/.53))
 const along=Math.max(-1.25,Math.min(0,end+.53)-.265+.53*(u-u*u*u+.5*u*u*u*u))
 const release=end>=.7
 return {walk,turn,reach,drop,along,release,
   bowlY:1.143-.284*drop,bowlZ:.317+.146*(release?1:reach)}
}

// The handle stays still until the hand touches it. The bag lifts vertically
// before it clears the shelf, then follows the courier out of the doorway.
export function collection(clock:number,pace:number){
 const start=-1.91/pace
 const lift=ease(clock,start-.48,start-.12)
 const reach=ease(clock,start-.93,start-.48)*(1-ease(clock,start,start+.64))
 return {depth:Math.min(1.91,-clock*pace),lift,reach,held:clock>=start-.48}
}
