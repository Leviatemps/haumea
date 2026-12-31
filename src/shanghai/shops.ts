import {streets} from './avenue'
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
   return {s,width,side,kind,id:street*100+i*2+Number(side>0),
     sliding:[1,3,5].includes(kind),offset:(rng()<.5?-1:1)*width*.226}
 })).flat()
})
export type Unit=typeof units[number]
export function visits(seed:number){
 const r=random(461+seed*97873)
 let last=-20
 return units.flatMap(shop=>{
   const {s,offset}=shop
   if(s<24||s>401||s-last<13||r()<.32)return []
   last=s
   return [{shop,exiting:r()<.53,at:s+offset-24-r()*7,pace:1.26+r()*.34,delivery:r()<.13}]
 })
}
export type Visit=ReturnType<typeof visits>[number]
export function passage(visit:Visit,s:number){
 const {shop,at,pace,exiting}=visit
 const clock=(s-at)/(1.2*(10.4+.0056*shop.s))
 const travel=Math.max(-1.91,Math.min(1.91,clock*pace))
 const walk=1-ease(Math.abs(travel),1.67,1.91)
 const open=ease(clock,-1.05,-.36)-ease(clock,.4,1.17)
 return {open,walk,travel,x:shop.side*(front+travel*(exiting?-1:1)),z:shop.s+shop.offset}
}
