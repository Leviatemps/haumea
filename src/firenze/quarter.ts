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
export const walkers:{s:number,side:number,role:string}[]=[]
for(let s=1005,i=0;s<4990;s+=5+(i++*7%5)){
 const k=sector(s)
 if(k===6||k===8||split(s-8)||split(s+8)||!clearCrossing(s,8))continue
 if(danger.some(o=>Math.abs(o.s-s)<5))continue
 const side=[1,-1,-1,1,-1][i%5]
 const role=k===5||k===9&&i%3===1?'guard':k===3||k===7?'porter':'walker'
 walkers.push({s,side,role})
 if(k===2||k===4||k===9)walkers.push({s:s+1.35,side:-side,role:i%3===0?'monk':'walker'})
}
