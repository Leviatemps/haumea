import {reserved} from './festivals'
import {finish,makeRoute,sector,split} from './course'
import {random} from './paint'

// Reserve clear stretches once. Ground animals need room to move before
// the next obstacle and must never straddle the join between two branches.
export const separation=145
export const maxSwifts=4
const firstSite=46
const obstacles=makeRoute().filter(o=>o.kind!=='florin'&&o.kind!=='seal')
const sites:number[]=[],squares:number[]=[]
for(let s=firstSite;s<finish-separation+firstSite;s+=2){
 if(s>146&&s<457||split(s-10)||split(s+10))continue
 if(reserved(s,9,5)||obstacles.some(o=>o.s>=s-5&&o.s<=s+9))continue
 sites.push(s)
 if([2,4,9].includes(sector(s))&&sector(s+8)===sector(s))squares.push(s)
}

type Species='cat'|'dog'|'hen'|'pigeon'|'swift'
export function wildlife(seed:number){
 const r=random(seed)
 const range=(a:number,b:number)=>a+(b-a)*r()
 const count=(min:number,max:number)=>Math.floor(range(min,max+1))
 const sign=()=>r()<.5?-1:1
 const used:number[]=[]
 const quietStart=r()<.55
 function place(kind:Species){
   const town=kind==='hen'||kind==='dog'
   const pool=town?squares:sites
   for(let tries=0;tries<70;tries++){
     const at=kind==='swift'?count(145,finish-150):pool[count(0,pool.length-1)]
     if(quietStart&&at<190)continue
     if(used.some(s=>Math.abs(s-at)<separation))continue
     used.push(at)
     const side=sign()
     const size=kind==='swift'?count(1,maxSwifts):kind==='pigeon'?1+Math.floor(r()**1.5*5):kind==='hen'?count(1,3):1
     const members=Array.from({length:size},(_,i)=>({
       side:i&&r()<.24?-side:side,phase:range(0,Math.PI*2),
       delay:i*range(.28,.65),stride:range(.78,1.25),scale:range(.86,1.09),
       x:range(.5,2.38),z:i*.66+range(-.16,.16),
       rise:range(3.2,6.6),reach:range(2.6,6.5),bend:range(-1.3,1.3),
       beat:range(15,26),tone:count(0,4)
     }))
     return {at,kind,members,alert:range(10,17),duration:range(8,14),direction:sign(),
       manner:r(),angle:range(.36,1.25),height:range(7,14)}
   }
 }
 const groups:NonNullable<ReturnType<typeof place>>[]=[]
 function add(kind:Species,n:number){
   for(let i=0;i<n;i++){
     const group=place(kind)
     if(group)groups.push(group)
   }
 }
 // Pick the most constrained habitats first. Leave empty stretches if
 // there is no suitable site, rather than packing more wildlife together.
 add('hen',count(1,3))
 add('dog',count(2,4))
 add('cat',count(2,5))
 add('pigeon',count(8,12))
 add('swift',count(4,7))
 return groups.sort((a,b)=>a.at-b.at)
}

export type Wildlife=ReturnType<typeof wildlife>

// One shared layout for ground and sky. A pause, resize or frame skip
// cannot change the animals. A restart or another delivery rolls a new one.
export function wildlifeForRun(roll=Math.random){
 let runner:object|undefined,lap=-1,groups:Wildlife=[]
 return (game:{deliveries:number})=>{
   if(game!==runner||game.deliveries!==lap){
     runner=game
     lap=game.deliveries
     groups=wildlife(Math.floor(roll()*4294967296))
   }
   return groups
 }
}
