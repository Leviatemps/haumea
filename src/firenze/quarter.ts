import {circle,type Part} from './encounters'
import {random} from './paint'
import {center,clearCrossing,level,makeRoute,sector,split} from './course'

// Shared by the buildings and their occupants. Every workbench has a
// platform, every seller has a stall, and the street crossings stay clear.
export const workshops=[613,637,666,694,711,735,756,791,805,829,855,883,915,938,956,982,
 3011,3037,3087,3113,3136,3161,3194,3238,3260,3282,3328,3357,3384,3411,3437,3462,3493].map((s,i)=>{
 const side=[-1,1,1,-1,1,-1,-1][i%7]
 return {s,side,x:center(s)+side*4.85,y:level(s),weaver:s<1000&&(i%3===1||s===613||s===956)}
})
export function marketStall(s:number,side:number){
 if(s<1000||s>=1500||!clearCrossing(s,5)||split(s-6)||split(s+6))return false
 return (Math.floor(s/10)*7+(side===1?2:0))%5!==0
}
export function stallX(s:number,side:number){
 return center(s)+side*(5.72+.35*Math.sin(s*.76+side))
}
const danger=makeRoute().filter(o=>o.kind!=='florin'&&o.kind!=='seal')
export type Resident={
 s:number,side:number,role:string,i:number,x:number
 activity:'pass'|'cross'|'talk'|'watch'|'patrol'
 pace:number,alert:number,space:number,part?:Part,fabric?:boolean
}
export const pennants=[1007,1040,1081,1256,1312,1364,1390,1437,1486]
function group(members:Resident[],kind:Part['scene']['kind'],r:()=>number){
 const parts=circle(members.map(({x,s})=>({x,s})),kind,r)
 members.forEach((member,i)=>member.part=parts[i])
}

// At a counter the vendor and customer stand lengthwise, clear of the
// awning posts. Only the produce stalls have a fruit-sorting animation.
function counter(staff:Resident[],r:()=>number,s:number,side:number,x:number,cloth:boolean){
 const sale=r()<.39
 const sorter=!sale&&!cloth&&r()<.73
 const at=(z:number,role:string):Resident=>({
   x,s:z,role,side,fabric:cloth,space:Math.abs(x-center(z,s<600?-1:0)),i:Math.floor(r()*65535),
   activity:sale?'talk':'watch',pace:0,alert:sorter?0:10+9*r()
 })
 const vendor=at(s+(sale?.66:0),sorter?'sorter':'seller')
 staff.push(vendor)
 if(sale){
   const buyer=at(s-.66,'buyer')
   group([vendor,buyer],'bargain',r);staff.push(buyer)
 }
}

// The two rows on the first branch are staggered by two metres. Leave
// the second row empty until the two routes have separated completely.
export function firstMarket(seed:number){
 const r=random(seed^0x45b2c5),staff:Resident[]=[]
 for(let i=0;i<15;i++){
   const s=219+i*8
   if(r()<.84)counter(staff,r,s,-1,-7.76,i%3===1)
   if(s>248&&s<323&&r()<.72)counter(staff,r,s+2,1,-1.98,(i+1)%3===1)
 }
 return staff
}
export function merchants(seed:number){
 const r=random(seed^0xb29837),staff:Resident[]=[]
 for(let s=1005;s<1500;s+=10)for(const side of [-1,1]){
   if(!marketStall(s,side)||pennants.some(p=>Math.abs(p-s)<1.45))continue
   const x=stallX(s,side)-side*1.36
   const cloth=((s-605)/10+(side===1?2:0))%3===1
   counter(staff,r,s,side,x,cloth)
 }
 return staff
}

// Alternate short crowds and stretches of breathing room. Reserve space
// for both ends of a stride, shop customers, carts and each fork.
export function population(seed:number,staff=merchants(seed),route=danger){
 const hazards=route===danger?danger:route.filter(o=>o.kind!=='florin'&&o.kind!=='seal')
 const r=random(seed^0x29ea13)
 const people:Resident[]=[]
 let nextLull=1070+r()*75
 for(let s=1005;s<4988;s+=4.65+r()*3.4){
   if(s>nextLull){
     s+=17+24*r();nextLull=s+92+r()*103
   }
   if(s>=4988)break
   const k=sector(s),wide=k===2||k===4||k===9
   if(s%500<4||s%500>496||k===6||k===8||split(s-8)||split(s+8)||!clearCrossing(s,8))continue
   if(hazards.some(o=>Math.abs(o.s-s)<5))continue
   const side=r()<.5?1:-1
   const role=()=>{
     if((k===5||k===9)&&r()<(k===5?.63:.23))return 'guard'
     if((k===3||k===7||k===2)&&r()<(k===3?.42:.16))return 'porter'
     return r()<.14?'monk':'walker'
   }
   function place(at:number,bank:number,kind:string,activity:Resident['activity'],direction:number,
     space=wide?2.99+r()*(k===2?.12:.49):2.86+r()*.13){
     const p:Resident={s:at,side:bank,i:Math.floor(r()*65535),role:kind,activity,space,
       pace:direction*(kind==='porter'?.71+r()*.25:.83+r()*.55),
       alert:r()<.32?0:10+r()*11,x:center(at)+space*bank}
     people.push(p)
     return p
   }
   const job=role()
   if(wide&&r()<.47){
     const tight=k===2&&(staff.some(a=>a.side===side&&Math.abs(a.s-s)<3)||
       pennants.some(at=>Math.abs(at-s)<2.1)||Math.abs(s%10-5)<3.6)
     const count=tight?2:2+Math.floor(r()*4)
     const members:Resident[]=[]
     const angle=(r()-.5)*.24
     for(let j=0;j<count;j++){
       const a=angle+j*Math.PI*2/count
       const at=s+(count===2?.72:.94)*Math.cos(a)
       const space=(tight?3.04:k===9?3.56:3.71)+(k===9?.68:.76)*Math.sin(a)
       members.push(place(at,side,j&&r()<.13?'monk':'walker','talk',0,space))
     }
     group(members,count===2&&r()<.48?'greeting':'chat',r)
   }else{
     const action=wide&&job==='walker'&&r()<.23?'cross':
       job==='guard'?(r()<.45?'patrol':'watch'):job!=='porter'&&r()<.3?'watch':'pass'
     place(s,side,job,action,r()<.5?1:-1)
     if(action!=='cross'&&r()<(wide?.49:.27))place(s+.5+r()*.86,-side,role(),'watch',1)
   }
 }
 return people
}
