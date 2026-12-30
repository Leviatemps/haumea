import {center,crossings,ease,level,sector,split} from './course'
import {random} from './paint'

// Distances are world stations. The openings are architectural, never
// collision gates. Each pier is measured from the real centre of the road.
export const passages=[
 {at:119,half:4.48,depth:3.3,rise:3.42,style:'stone'},
 {at:510,half:4.53,depth:9,rise:3.15,style:'loggia'},
 {at:935,half:5.41,depth:4.6,rise:3.52,style:'stone'},
 {at:1330,half:8.06,depth:8,rise:3.74,style:'loggia'},
 {at:2119,half:7.56,depth:4,rise:3.84,style:'garden'},
 {at:2588,half:4.62,depth:7.4,rise:3.22,style:'fort'},
 {at:3222,half:4.36,depth:3.6,rise:3.38,style:'brick'},
 {at:3566,half:4.62,depth:4.5,rise:3.93,style:'stone'},
 {at:4456,half:4.79,depth:11,rise:3.18,style:'loggia'}
] as const
export const plazas=crossings.filter(s=>s>=600)
export function opening(s:number){
 for(const at of plazas)if(Math.abs(at-s)<32)return 1-ease(Math.abs(at-s),6,32)
 return 0
}
export function enclosure(s:number){
 for(const {at,depth} of passages){
   const d=Math.abs(at-s)
   if(d<depth/2+13)return 1-ease(d,depth/2,depth/2+13)
 }
 return 0
}
export function portalFrame(p:typeof passages[number]){
 const x=center(p.at),h=p.depth/2
 const y=Math.max(level(p.at-h),level(p.at),level(p.at+h))
 return {x,y,spring:y+4.45,top:y+4.45+p.rise}
}

// A shared lot boundary makes different frontage widths meet without
// moving the stations used by actors, balconies and the shop simulation.
function lotSeed(s:number,side:number){
 const n=Math.imul(1234+s*2+side,0x596cd95)
 return Math.imul(n^(n>>>16),0x21f0aaad)
}
function border(s:number,side:number){
 return s+(random(lotSeed(s,side))()-.5)*3.35
}
export function frontage(s:number,side:number){
 const a=border(s-5,side),b=border(s+5,side)
 const r=random(lotSeed(s,side))
 const k=sector(s),square=opening(s),lane=enclosure(s)
 const alley=s>=3530&&s<3590||s>=4420&&s<4480
 const airy=!alley&&(k===5||k===7||k===8)
 const wide=k===2||k===4||k===9
 const tall=!airy&&r()<.23
 const limit=alley?4.71:wide?8.38:airy?7.1:7.83
 // Sample all corners to keep even the inside of a bend outside both paths.
 let extent=-Infinity
 for(let t=s-7;t<=s+7;t++)extent=Math.max(extent,side*center(t)+5*split(t))
 const step=limit+square*5+(1-lane)*(alley?r()*1.14:r()*3.32+(airy?6:1))
 const w=7.6+4.6*r(),front=side*(extent+step)
 const roof=level(s)+(airy?-10:alley?6.14:3.4)+(tall?7.2:0)+r()*7.65+lane*2.7
 return {x:front+side*w/2,w,front,at:(a+b)*.5,d:b-a-.064,roof,alley}
}
export const courts=[
 {s:9,side:1},{s:29,side:-1},{s:109,side:-1},{s:137,side:1},
 {s:461,side:-1},{s:536,side:1},{s:565,side:-1}
]
export const sunGaps=[627,736,850,951,1025,1137,1250,1270,1349,1405,1477,1553,1746,1927,2021,2095,2134,2262,2340,2441,2550,2600,2791,2920,3052,3186,3240,3388,3502,3591,3730,3855,3935,4080,4211,4352,4476,4600,4770,4900]
