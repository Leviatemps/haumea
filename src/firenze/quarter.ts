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
 stroll?:boolean,load?:'jug'|'linen'|'grain'
 activity:'pass'|'cross'|'talk'|'watch'|'patrol'
 pace:number,alert:number,space:number,part?:Part,fabric?:boolean
}
export const pennants=[1007,1040,1081,1256,1312,1364,1390,1437,1486]
function group(members:Resident[],kind:Part['scene']['kind'],r:()=>number){
 const parts=circle(members.map(({x,s})=>({x,s})),kind,r)
 members.forEach((member,i)=>member.part=parts[i])
}

// On the broader market street, turn the pair diagonally, clear of the
// awning posts. Only the produce stalls have a fruit-sorting animation.
function counter(staff:Resident[],r:()=>number,s:number,side:number,x:number,cloth:boolean){
 // Stagger deals so neighbouring counters rarely mirror each other.
 let gap=Infinity
 for(let j=staff.length-1;j>=0;j--)if(staff[j].role==='buyer'){gap=s-staff[j].s;break}
 const sale=gap>13&&(gap>55||r()<.48)
 const inset=s>600?.78:side===1?.22:0
 const half=Math.sqrt(1.1**2-inset**2)/2
 const sorter=!sale&&!cloth&&r()<.73
 const at=(z:number,role:string):Resident=>({
   x,s:z,role,side,fabric:cloth,space:Math.abs(x-center(z,s<600?-1:0)),i:Math.floor(r()*65535),
   activity:sale?'talk':'watch',pace:0,alert:sorter?0:10+9*r()
 })
 const vendor=at(s+(sale?half:0),sorter?'sorter':'seller')
 staff.push(vendor)
 if(sale){
   const buyer=at(s-half,'buyer')
   buyer.x-=side*inset
   buyer.space=Math.abs(buyer.x-center(buyer.s,s<600?-1:0))
   group([vendor,buyer],'bargain',r);staff.push(buyer)
 }
}

// The two rows on the first branch are staggered by two metres. Leave
// the second row empty until the two routes have separated completely.
export function firstMarket(seed:number){
 const r=random(seed^0x45b2c5),staff:Resident[]=[]
 for(let i=0;i<15;i++){
   const s=219+i*8
   if(i===0||r()<.84)counter(staff,r,s,-1,-7.76,i%3===1)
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
     // Leave space for the remount, trestles and the horse's turn.
     // Filter after drawing each costume to keep the rest of town stable.
     if(!(k===5&&(bank>0&&at>2572&&at<2608||at>2890&&at<2921)))people.push(p)
     return p
   }
   const job=role()
   if(wide&&r()<.47){
     const tight=k===2&&(staff.some(a=>a.side===side&&Math.abs(a.s-s)<3)||
       pennants.some(at=>Math.abs(at-s)<2.1)||Math.abs(s%10-5)<3.6)
     const count=tight?2:2+Math.floor(r()*4)
     const members:Resident[]=[]
     const angle=(r()-.5)*(tight?.24:count===2?2.16:.76)
     for(let j=0;j<count;j++){
       const stagger=Math.sin(s*9.3+seed+j*17)
       const a=angle+j*Math.PI*2/count+(tight||count===2?0:.146*stagger)
       const at=s+(count===2?.72:.91+.08*stagger)*Math.cos(a)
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
 // Keep passers out of the customers' elbow room, including the
 // excursion along the pavement of a moving pedestrian.
 const buyers=staff.filter(a=>a.role==='buyer')
 const blocked=new Set<Part['scene']>()
 const clear=people.filter(p=>{
   if(p.s>=1500)return true
   const conflict=buyers.some(b=>p.side===b.side&&Math.abs(p.s-b.s)<(p.activity==='pass'?3.8:.86)&&
     Math.abs(p.space-b.space)<.78)
   if(conflict&&p.part)blocked.add(p.part.scene)
   return !conflict
 })
 const residents=clear.filter(p=>!p.part||!blocked.has(p.part.scene))
 // Reserve carrying jobs for moving workers. Space them in metres, not
 // by headcount, so a busy quay never becomes a procession of loads.
 const loads=['jug','linen','grain'] as const
 let nextLoad=0,previous=-1
 for(const p of residents){
   if(p.role==='porter'){
     if(p.activity==='pass'&&p.s>=nextLoad){
       const index=(previous+1+Math.floor(r()*2))%loads.length
       p.load=loads[index];previous=index
       nextLoad=p.s+128+94*r()
     }else p.role='walker'
   }
   if((p.role==='guard'||p.role==='monk')&&p.i%3===0){
     p.role='walker'
     if(p.activity==='patrol')p.activity='pass'
   }
   if(p.role==='walker'&&p.activity==='pass'&&r()<.58){
     p.stroll=true
     p.pace=Math.sign(p.pace)*(.64+.32*r())
     p.alert=0
   }
 }
 return residents
}
