import {workZone} from './hazards'
import type {Item,Branch} from './course'

// A window replaces only movable props. Gaps, intersections, carts and
// seals remain tied to the masonry. The last column is a deck of possible
// encounters. A rest leaves the street entirely free for that delivery.
type Window=[first:number,last:number,deck:string,branch?:Branch]
const windows:Window[]=[
 [255,255,'D',-1],[383,406,'P'],[473,493,'R'],
 // Only the textile market, workshops and riverbank get dye vats.
 // The artisans' quarter teaches all four encounters in isolation.
 [598,625,'D'],[653,682,'R'],[723,723,'HL-'],[768,792,'K'],[817,843,'P'],
 [870,870,'BL-'],[947,947,'DH-'],
 [1050,1050,'DDH'],[1071,1071,'H-'],[1191,1191,'DL',1],[1295,1295,'DB-'],[1348,1348,'DH-'],
 [1446,1446,'DB'],[1468,1468,'L-H'],
 [1729,1729,'DL',-1],[1815,1815,'BH-'],[1864,1890,'RRL'],[1974,2000,'RDL'],
 [2025,2054,'PKP'],[2120,2120,'BH-'],[2298,2298,'LH'],[2362,2385,'KPH'],[2434,2434,'L-H'],
 [2551,2578,'KKH'],[2630,2630,'H-B'],[2651,2651,'LH-'],[2880,2900,'KLR'],[2966,2966,'LH-'],[2996,2996,'HL-'],
 [3025,3048,'RRL'],[3097,3123,'RHL'],[3207,3227,'RRL'],[3293,3317,'RHL'],
 [3395,3423,'HRL'],[3500,3525,'LRR'],[3545,3566,'RLH'],[3610,3610,'LH-'],
 [3856,3880,'KRL'],[3931,3958,'KRL'],[3991,3991,'LH-'],[4150,4172,'RLH'],[4244,4244,'BH-'],
 [4354,4374,'HRL'],[4440,4440,'HL-'],[4492,4492,'HL-'],
 [4525,4549,'PPK'],[4574,4574,'BH-'],[4655,4655,'HB-'],[4704,4725,'KPP'],
 [4794,4794,'HB-'],[4929,4949,'PKP']
]
const kinds={D:'dyes',K:'lily',P:'parade',R:'winch',B:'barrels',H:'portcullis',L:'load'} as const
export type Festival=typeof kinds['D'|'K'|'P'|'R']|'portal'
export const festival=(k:Item['kind']):k is Festival=>
 k==='dyes'||k==='lily'||k==='portal'||k==='parade'||k==='winch'
const inWindow=(o:Item,[a,b,,side=0]:Window)=>o.s>=a&&o.s<=b&&o.branch===side
function fixedProp(o:Item){return !windows.some(w=>inWindow(o,w))}

// Keep ground animals away from every possible encounter position.
export function reserved(s:number,before:number,after:number){
 return workZone(s,before,after)||windows.some(([a,b])=>s>=a-6-before&&s<=b+6+after)
}

export function arrange(items:Item[],seed:number,speedAt:(s:number)=>number){
 let state=Math.imul(seed^0x5942cdef,0x27d4eb2d)>>>0
 const draw=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0) / 4294967296)
 const hazards=items.filter(o=>o.kind!=='florin')
 const result=hazards.filter(fixedProp)
 const tokens=items.filter(o=>o.kind==='florin')
 let previous=''
 for(const w of windows){
   const [start,end,deck,branch=0]=w
   // Vary the position within the street as well as the encounter.
   // Keep the entire sequence in its window and clear of neighbouring
   // hazards. A narrow, single-post opportunity gets a shorter rest.
   let lo=start-6,hi=end+6
   // After the garden fork the first two guide coins need a shared lane.
   if(start===2298)lo=Math.max(lo,2296)
   // Keep the riverside rinsing station on the Arno bank.
   if(start===1974)hi=Math.min(hi,1999)
   // Finish the gate before the approach to the mounted relay.
   if(start===2551)hi=2573
   if(start===598){lo=606;hi=621}
   // Keep the gatehouse between the awnings at 756 and 791 m.
   if(start===768)hi=Math.min(hi,781)
   // Leave the steering hint at the fork unobstructed.
   if(start===1071||start===2120||start===2651||start===3610)hi=start+2
   for(const o of hazards){
     if(o.branch&&branch&&o.branch!==branch)continue
     const room=o.kind==='seal'?15:20
     if(o.s<start)lo=Math.max(lo,Math.min(start,o.s+room))
     if(o.s>end)hi=Math.min(hi,Math.max(end,o.s-room))
   }
   for(const o of result)if(o.s<start&&(!o.branch||o.branch===branch)&&o.kind!=='seal')lo=Math.max(lo,o.s+20)
   const choices=deck.length>1&&previous?deck.replaceAll(previous,'')||deck:deck
   const code=choices[Math.floor(draw()*choices.length)]
   const side=draw()<.5?-1:1,flip=draw()<.5,position=draw()
   previous=code
   if(code==='-')continue
   const kind=kinds[code as keyof typeof kinds]
   const speed=speedAt(start)
   // Shorten the distance between guards on fast laps. Keep enough
   // time for a separate swipe and keep the guild door inside its bay.
   const beat=speed*(.91+.18*draw())
   const closeBeat=Math.min(beat,(hi-lo)/2)
   const three=kind==='parade'&&start>1000&&closeBeat>=.57*speed&&draw()<.62
   const span=kind==='parade'?three?2*closeBeat:Math.min(beat,.98*(hi-lo)):
     kind==='winch'?speed*(.73+.052*draw()):kind==='lily'?Math.min(.62*speed,16):0
   if(kind==='parade'&&span<.57*speed)continue
   if(lo+span>hi)continue
   const at=branch?start:Math.min(Math.floor(hi-span),Math.round(lo+position*(hi-span-lo)))
   const put=(s:number,kind:Item['kind'],lane:number,second=false)=>{
     const o:Item={s,kind,lane,branch,done:false,second}
     result.push(o)
     return o
   }
   if(kind==='parade'){
     if(three){
       put(at,kind,side)
       put(at+closeBeat,kind,0,true)
       put(at+span,kind,flip?-side:side,true)
     }else{
       put(at,kind,flip?side:0)
       put(at+span,kind,flip?0:side,true)
     }
   }else if(kind==='lily'){
     const plate=put(at,kind,side)
     put(at+span,'portal',side).plate=plate
   }else if(kind==='winch'){
     put(at,kind,0).follower=put(at+span,kind,0,true)
   }else put(at,kind,kind==='load'?side:kind==='dyes'?(flip?side:0):0)
 }
 // Discard the old guides in the replaced streets. Make a continuous
 // line of florins through the open lanes, including each rank of guards.
 for(const w of windows){
   const [a,b,,branch=0]=w
   for(let s=a-8;s<=b+5;s+=3){
     if(!tokens.some(c=>c.branch===branch&&Math.abs(c.s-s)<2.5))tokens.push({s,branch,kind:'florin',lane:0,done:false})
   }
 }
 const path=result.slice().sort((a,b)=>a.s-b.s)
 tokens.sort((a,b)=>a.s-b.s)
 let cursor=0
 tokens:for(const c of tokens){
   if(c.aerial){result.push(c);continue}
   if(windows.some(([a,b,,branch=0])=>c.branch===branch&&c.s>=a-13&&c.s<=b+5))c.lane=0
   while(cursor<path.length&&path[cursor].s<c.s-5)cursor++
   for(let j=cursor;j<path.length;j++){
     const o=path[j]
     if(o.s>c.s+13)break
     if(o.branch!==c.branch||o.s<c.s-5)continue
     if(Math.abs(o.s-c.s)<2.9)continue tokens
     if(o.s<c.s-2.9&&o.kind!=='load')continue
     if(o.kind==='parade'||o.kind==='lily'||o.kind==='portal'||o.kind==='load'||o.kind==='cart'){
       c.lane=o.lane
       break
     }
   }
   result.push(c)
 }
 return result.sort((a,b)=>a.s-b.s)
}

export function festivalCue(o:Item,lane:number,seconds:number){
 const where=o.lane===0?'Centre':o.lane<0?'Gauche':'Droite'
 const arrow=lane===o.lane?'':lane>o.lane?'← ':'→ '
 switch(o.kind){
   case 'dyes':return seconds>.73?'Cuve ↑ · Étoffes ↓':lane===o.lane?'↑ Sautez la cuve':'↓ Sous les étoffes'
   case 'parade':return arrow+'Cortège · '+where
   case 'lily':return arrow+'Marchez sur le lys · '+where
   case 'portal':return o.plate?.activated?'⚜ Porte ouverte':'Lys manqué'
   case 'winch':return seconds>.68?'Deux cordes · un saut':'↑ Sautez'
   default:return ''
 }
}
