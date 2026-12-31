import {center,clearCrossing,ease,split,type Item} from './course'
import {pennants} from './quarter'
import {random} from './paint'
import type {Neighbour} from './neighbours'
import type {Wildlife} from './wildlife'

export type Craft='painter'|'juggler'|'flag'|'audience'
export type Act={craft:Craft,phase:number,tempo:number,color:number,yaw:number}
export const promenade={start:4849,end:4894,seed:30,stops:[4859,4873,4887]}
type Reservation={s:number,side:number,radius:number}

// Wide, paved areas only. The first court faces the workbenches, the
// market pitches fit between awnings. Vary both placement and casting.
export function artists(seed:number,route:Item[],reserved:Reservation[],animals:Wildlife,tour=false){
 const r=random(Math.imul(seed^0x9704a2,0x34570d91))
 const people:Neighbour[]=[]
 const add=(craft:Craft,s:number,side:number,space:number,yaw:number,act?:Act)=>{
   const i=Math.floor(r()*65536)
   const show={craft,phase:act?.phase??r()*6,tempo:act?.tempo??(.93+.15*r()),color:Math.floor(r()*4),yaw}
   people.push({s,side,space,x:center(s)+space*side,i,role:'artist',act:show,activity:'watch'})
   return show
 }
 const cast=(craft:Craft,s:number,side:number)=>{
   const yaw=craft==='painter'?-side*2.86:craft==='flag'?-side*.37:side*.19
   const act=add(craft,s,side,craft==='painter'?3.74:3.26,yaw)
   if(craft==='juggler'){
     add('audience',s-1.47,side,4.18,-side*2.58,act)
     if(r()<.59)add('audience',s-.39,side,4.57,-side*1.85,act)
   }
   reserved.push({s,side,radius:6.7})
 }
 if(tour){
   const [a,b,c]=promenade.stops
   cast('painter',a,-1);cast('juggler',b,1);cast('flag',c,-1)
   return people
 }
 const stations:number[]=[]
 function place(craft:Craft,spots:number[]){
   const start=Math.floor(r()*spots.length)
   for(let j=0;j<spots.length;j++){
     const at=spots[(start+j)%spots.length]
     if(pennants.some(post=>Math.abs(post-at)<2.6))continue
     if(split(at-10)||split(at+10)||!clearCrossing(at,12)||stations.some(s=>Math.abs(s-at)<165))continue
     if(route.some(o=>o.kind!=='florin'&&o.kind!=='seal'&&Math.abs(o.s-at)<7))continue
     if(animals.some(a=>Math.abs(a.at-at)<15&&a.kind!=='swift'))continue
     const bank=r()<.5?1:-1
     for(const side of [bank,-bank]){
       if(reserved.some(v=>v.side===side&&Math.abs(v.s-at)<v.radius+6))continue
       if(at<1000&&side!==-1)continue
       cast(craft,at,side)
       stations.push(at)
       return
     }
   }
 }
 place('juggler',[1010,1040,1060,1070,1090,1310,1330,1370,1420,1480,2078,2396])
 place('painter',[631,2072,2080,2134,2310,2329,2375,2398,2451,2470])
 place('flag',[4561,4585,4640,4676,4693,4757,4781,4807,4832,4862,4883,4914,4957,4980])
 return people
}

const mod=(n:number,p:number)=>n-p*Math.floor(n/p)
// Three-ball cascade. A ball travels from one inner hand to the
// opposite outer palm in 2.45 beats, then rides it for 0.55 beats.
export function palmPath(k:number,beat:number){
 const u=mod(beat-(k<0?1:0),2)
 const returning=u<1.45
 const p=returning?u/1.45:(u-1.45)/.55
 const x=returning?.125+.25*ease(p,0,1):.375-.25*ease(p,0,1)
 return {x:k*x,y:1.215-(returning?.052:.149)*Math.sin(Math.PI*p),z:.342}
}
export function ballPath(index:number,beat:number,tempo:number){
 const u=mod(beat-index,3),n=Math.floor((beat-index)/3)*3+index
 const k=mod(n,2)===0?1:-1
 if(u>=2.45){
   const p=palmPath(-k,beat)
   return {...p,y:p.y+.103}
 }
 const f=u/2.45,span=2.45*.379/tempo
 return {x:k*(.125-.5*f),y:1.318+4.905*span*span*f*(1-f),z:.342+.041*Math.sin(Math.PI*f)}
}

// One analytic clock drives the prop, hands, gaze and positional sound.
export function performance(act:Act,t:number,seconds:number,id:number){
 const time=t*act.tempo+act.phase
 const beat=time/.379
 const stroke=time/1.69,progress=mod(stroke,1)
 const brush=ease(progress,.05,.69)
 const lift=Math.sin(Math.PI*ease(progress,.69,1))
 const strokeNo=Math.floor(stroke)
 const line=.13*Math.sin(strokeNo*2.41+act.phase)
 const next=.13*Math.sin((strokeNo+1)*2.41+act.phase)
 const v=1.38+line+(next-line)*ease(progress,.69,1)+.14*brush-.14*ease(progress,.69,1)
 const u=.22+.26*brush-.26*ease(progress,.69,1)
 const arc=time*2.83
 const angle=.195+.32*Math.sin(arc)
 const clapping=ease(seconds,1.52,1.05)*(1-ease(seconds,-.06,-.55))
 const clap=time*(2.88+.12*(id%5))+.14*id+.056*Math.sin(time*5)
 const hands=(.042+.174*Math.sin(Math.PI*clap)**2)*clapping+.209*(1-clapping)
 return {beat,stroke,u,v,lift,angle,arc,clap,clapping,hands}
}

export function actorHand(craft:Craft,k:number,side:number,p:ReturnType<typeof performance>){
 if(craft==='juggler')return palmPath(k,p.beat)
 if(craft==='painter')return k===side?{x:k*(p.u-.069),y:p.v-.068,z:.41-.108*p.lift}:{x:k*.215,y:1.079,z:.31}
 if(craft==='audience')return {x:k*p.hands,y:1.048+p.clapping*.304,z:.32+.049*p.clapping}
 const length=k===side?.217:-.214
 return {x:side*(.041+Math.sin(p.angle)*length),y:1.226+Math.cos(p.angle)*length,z:.337}
}
