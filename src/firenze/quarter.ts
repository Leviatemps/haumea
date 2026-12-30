import {random} from './paint'
import {center,clearCrossing,level,makeRoute,sector,split} from './course'

// Shared by the buildings and their occupants. Every workbench has a
// platform, every seller has a stall, and the street crossings stay clear.
export const workshops=[613,637,666,694,711,735,756,780,805,829,855,883,915,938,956,982,
 3011,3037,3087,3113,3136,3161,3194,3238,3260,3282,3328,3357,3384,3411,3437,3462,3493].map((s,i)=>{
 const side=[-1,1,1,-1,1,-1,-1][i%7]
 return {s,side,x:center(s)+side*4.85,y:level(s),weaver:s<1000&&i%3===1}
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
 pace:number,alert:number,space:number
}
// Generate pockets of activity once per delivery, away from moving cargo,
// openings and junctions. Only the pavement outside the lanes is occupied
// when the courier arrives.
export function population(seed:number){
 const r=random(seed^0x29ea13)
 const people:Resident[]=[]
 for(let s=1005;s<4988;s+=4.5+r()*4.6){
   const k=sector(s),wide=k===2||k===4||k===9
   if(k===6||k===8||split(s-8)||split(s+8)||!clearCrossing(s,8))continue
   if(danger.some(o=>Math.abs(o.s-s)<5))continue
   const side=r()<.5?1:-1
   const role=()=>{
     if((k===5||k===9)&&r()<(k===5?.63:.23))return 'guard'
     if((k===3||k===7||k===2)&&r()<(k===3?.42:.16))return 'porter'
     return r()<.14?'monk':'walker'
   }
   function place(at:number,bank:number,kind:string,activity:Resident['activity'],direction:number){
     const space=wide?2.99+r()*.54:2.81+r()*.15
     people.push({s:at,side:bank,i:Math.floor(r()*65535),role:kind,activity,space,
       pace:direction*(kind==='porter'?.71+r()*.25:.83+r()*.55),
       alert:r()<.42?0:10+r()*11,x:center(at)+space*bank})
   }
   const job=role()
   if(wide&&r()<.32){
     place(s-.77,side,'walker','talk',-1)
     place(s+.77,side,r()<.25?'monk':'walker','talk',1)
   }else{
     const action=wide&&job==='walker'&&r()<.23?'cross':
       job==='guard'?(r()<.45?'patrol':'watch'):job!=='porter'&&r()<.3?'watch':'pass'
     place(s,side,job,action,r()<.5?1:-1)
     if(action!=='cross'&&r()<(wide?.44:.18))place(s+1.6*r()+.48,-side,role(),'watch',1)
   }
 }
 return people
}
