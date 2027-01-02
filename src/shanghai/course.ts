import {pickup,dropoff,approachBike,driving,motorEvent,throttle} from './scooter'
import {eveningEvents,eveningContact,eveningX,eveningLabels,nightFloor,party,struck,type Evening} from './evening'
import {station,stationEnd,stationName,railLabels,metroX,onboard,doors,type Rail} from './metroPath'
import {surface} from './skateSurface'
import {bund,river,duration} from './transfer'
import {garageStation,entry,liftHeight,bridgeY,cruise,pace,bends,crossings,crossingX,turnSpeed} from './avenue'
// s measures travelled metres, including the vertical part inside the lift.
// z is horizontal distance down the avenue, independent of lift progress.
export {entry}
export const height=liftHeight,exit=entry+height,finish=5000,lane=1.94
export const clamp=(n:number,a=0,b=1)=>Math.min(b,Math.max(a,n))
export const smooth=(t:number,a:number,b:number)=>{
 const f=clamp((t-a)/(b-a))
 return f*f*(3-2*f)
}
export const along=(s:number)=>s-clamp(s-entry,0,height)+(s>bund?river:0)
export const floor=(s:number)=>s<entry?bridgeY(s):s>=3000?nightFloor(s):clamp(s-entry,0,height)
export type Move='left'|'right'|'up'|'down'
export type Kind='platform'|'solar'|'gantry'|'cycle'|'planter'|'hoist'|'cargo'|'crowd'|'group'|'car'|'trench'|'taxi'|'bike'|'cart'|'work'|'scooter'|'beam'|'fan'|'gap'|'duct'|'crane'
export type Scene='robot'|'produce'|'awning'|'irrigation'|'louvre'|'garage'|'tailgate'|'terrace'|'sofa'|'freight'|'door'|'lorry'|'ladder'|'shutter'|'falling'|'cycle'|'trolley'|'metro'|'bus'|'split'|'jog'|'crossing'
export type Hazard={s:number,kind:Kind,lane:number,width:number,evening?:Evening,scene?:Scene,rail?:Rail,delay?:number,turn?:boolean,express?:boolean,alternate?:boolean}
const warnings:Record<Scene,string>={robot:'Robot de livraison',produce:'Cagettes',awning:'Store',irrigation:'Canal',louvre:'Verrière',garage:'Sortie de garage',tailgate:'Hayon',terrace:'Terrasse',sofa:'Canapé',freight:'Colis',door:'Portière',lorry:'Camion',ladder:'Échelle',shutter:'Rideau',
 falling:'Barrière',cycle:'Cycliste',trolley:'Chariot',metro:'Sortie du métro',bus:'Arrêt de bus',
 split:'Foule',jog:'Joggeur',crossing:'Traversée'}
export const label=(o:Hazard)=>o.evening?eveningLabels[o.evening]:o.turn?'Taxi en virage':o.express?'Livreur':o.s===410&&!o.alternate?'Touristes':o.rail?railLabels[o.rail]:o.scene?warnings[o.scene]:names[o.kind]
export const spans=[
 {start:exit+176,end:exit+216,side:1,lead:30,grace:.16},
 {start:exit+401,end:exit+446,side:-1,lead:21,grace:.08},
 {start:2180,end:2232,side:1,lead:23,grace:.09},
 {start:2728,end:2784,side:-1,lead:22,grace:.08}
]
// Taller towers keep the bottom of the longer Pudong swings clear.
export const anchorRise=(span:typeof spans[number])=>span.start>bund?52:30
// Vertical profile in metres, parameterised by distance for all four cranes.
function swingHeight(u:number){
 if(u<.11)return 1.2*(1-((u-.11)/.11)**2)
 const rise=u<.51?4.9:5.25
 return -3.7+rise*Math.sin((u-.51)*Math.PI/.8)**2
}
export const shortGaps=[{start:exit+86,end:exit+91},{start:exit+305,end:exit+319},{start:2352,end:2359},{start:2656,end:2672}]
const doubleGap=(s:number)=>shortGaps.some(g=>s===g.start&&g.end-g.start>10)
export const gaps=[...shortGaps,...spans].sort((a,b)=>a.start-b.start)
export const ramps=[{start:263,end:287,side:-1},{start:exit+250,end:exit+274,side:1}]
export const names:Record<Kind,string>={platform:'Nacelle',solar:'Panneaux solaires',gantry:'Échafaudage',cycle:'Cycliste',planter:'Jardinière',hoist:'Treuil',cargo:'Bagages',crowd:'Foule',group:'Piétons',car:'Voiture',trench:'Chantier',taxi:'Taxi',bike:'Vélo',cart:'Livraison',work:'Travaux',scooter:'Scooter',beam:'Passage bas',fan:'Ventilation',gap:'Vide',duct:'Conduite',crane:'Filin'}
export const routeCount=32
export function route(seed:number){
 const mirror=(seed&1)?-1:1
 const list:Hazard[]=[]
 const add=(s:number,kind:Kind,x=0,width=3.4,scene?:Scene)=>list.push({s,kind,lane:x*mirror,width,scene})
 // A late taxi turns across the middle of the zebra at one junction.
 // Leave the first crossing gentle and give the rider a different entrance.
 const layout=(seed>>1)&3
 for(const c of crossings){
   const turn=c.s===(layout===1||layout===2?669:366)
   const express=c.s===523&&layout!==1
   list.push({s:c.s,kind:c.kind,lane:c.side*mirror,width:c.kind==='taxi'?2.56:1.18,turn,express})
 }
 // Keep turns and crossing sightlines clear. Vary the situation as well
 // as its side without moving the fixed intersections or the wall run.
 add(19+layout%2,'gantry',layout===2?0:layout===1?-1:1)
 add(39+layout,'group',0,1.04)
 add(92+(seed%3),'trench',0,3.4,layout&1?undefined:'falling')
 add(154+layout%2*2,'scooter',layout&1?1:-1,.8)
 add(176,'car',layout&1?0:1,1.43,layout&1?'lorry':'door')
 // For a crowd, lane describes the opening between the two occupied lanes.
 const side=layout>=2?1:-1
 // The café leaves a different lane open from the first subway wave.
 add(208,'work',layout&1?-1:0,3.4,'terrace')
 add(223,'crowd',layout&1?0:side,3.4,layout&1?'split':'metro')
 add(247,'crowd',layout&1?side:0,3.4,layout&1?'metro':'split')
 if(layout&1&&seed>=8)add(garageStation,'car',mirror,1.12,'garage')
 else if(layout&1)add(296,'group',0,1.04)
 else add(297,'cycle',0,.78,'cycle')
 add(275,'duct')
 add(346,'beam',0,3.4,layout===0?'sofa':layout===1?'ladder':'shutter')
 // A faster weave before the galleries, with a clear exit into the bend.
 add(388,'crowd',-side,3.4,'jog')
 add(410,'crowd',0,3.4,'split')
 add(431,'crowd',side,3.4,'bus')
 add(482,'group',layout&1?1:0,1.04,layout&1?'crossing':undefined)
 add(skateJump,'trench')
 add(544,'beam',0,3.4,layout>=2?'ladder':'shutter')
 if(!(layout&1))add(559,'trench',0,3.4,'freight')
 else add(559,'gantry',layout===1?1:-1)
 add(575,'car',layout&1?-1:0,1.43,layout&1?'door':'lorry')
 if(layout&1)add(625,'cycle',0,.78,'cycle')
 else add(625,'scooter',1,.8)
 if(layout&1&&seed>=8)add(647,'beam',0,3.4,'tailgate')
 else if(layout===2)add(647,'gantry',-1)
 else add(647,layout&1?'beam':'trench',0,3.4,layout&1?'shutter':'falling')
 add(690,'cart',0,1.09,'trolley')
 // Clear both doorways for the full steering transition, including the camera.
 const rail=(offset:number,item:Rail,side=0)=>{
   const kind=item==='shutter'?'beam':item==='cases'?'duct':'work'
   list.push({s:station+offset,kind,rail:item,lane:side*mirror,width:kind==='work'?1.16:3.4})
 }
 rail(43,'gate')
 rail(72,'cases')
 rail(90,'cart',layout&1?0:1)
 rail(155,'bag')
 // The opening moves one lane at a time between the three pairs.
 const flow=(seed>>3)&3
 const rhythm=(flow+layout)%4
 rail([181,178,184,179][rhythm],'traveler',layout&1?1:-1)
 rail([207,209,204,205][rhythm],'traveler')
 rail([233,230,232,228][rhythm],'traveler',layout&1?-1:1)
 rail(254,'cases')
 rail(302,'cart')
 rail(330,'cases')
 rail(357,'shutter')
 // Keep takeoff and landing zones fixed, but alternate the service lanes.
 add(exit+34,'platform',rhythm%2?-1:1)
 add(exit+58+rhythm,'duct')
 add(exit+115+layout,'beam');add(exit+139,'planter',layout&1?0:1,1.15)
 add(exit+264,'duct');add(exit+284,'hoist',layout<2?-1:1,1.14)
 add(exit+354+layout,'beam');add(exit+378,'duct')
 add(exit+475,'solar',0)
 add(exit+498,flow%2?'beam':'duct')
 // On the last roof, alternate the order of jump and duck and tighten
 // the spacing without taking away the run-up after the helicopter.
 // Four rhythms after landing. First a single opening, then a short
 // sequence with a high and a low obstacle on either side of the slalom.
 const bank=(rhythm===1||rhythm===2)?-1:1
 add(bund+42,'solar',bank)
 add(bund+68+rhythm,rhythm>=2?'beam':'duct')
 add(bund+97,rhythm>=2?'duct':'beam')
 add(bund+122,'platform',-bank)
 add(bund+171,flow>=2?'duct':'beam')
 add(bund+193,'solar',flow%2?bank:0)
 add(bund+214,flow>=2?'beam':'duct')
 add(bund+236,'platform',flow%2?-bank:bank)
 add(bund+258,rhythm%2?'duct':'beam')
 add(bund+280,rhythm%2?'beam':'duct')
 add(bund+305+flow,'cargo',-bank,1.15)
 // Markets gradually give way to the conservatory, bridge and worksite.
 // Leave a full approach before each swing and a clear landing beyond it.
 const cart=(s:number,side:number)=>add(s,'cargo',side,1.08,'robot')
 cart(2039+flow,bank)
 add(2065,'duct',0,3.4,'produce')
 add(2094-rhythm,'beam',0,3.4,'awning')
 cart(2121,-bank)
 add(2146,'duct',0,3.4,'produce')
 add(2269,'planter',bank,1.15)
 add(2298+layout,'beam',0,3.4,'louvre')
 add(2325,'duct',0,3.4,'irrigation')
 add(2388,'planter',0,1.15)
 add(2421,'solar',0)
 add(2454+flow,'duct')
 add(2484,'platform',bank)
 add(2516,'beam')
 add(2543+rhythm,'solar',0)
 add(2570,'hoist',bank,1.14)
 add(2598,layout%2?'duct':'beam')
 add(2625,'platform',-bank)
 add(2699,'hoist',bank,1.14)
 cart(2823,0)
 add(2851+rhythm,'beam',0,3.4,'louvre')
 add(2877,'duct',0,3.4,'irrigation')
 add(2903,'solar',bank)
 add(2929+flow,'cargo',0,1.15)
 add(2956,'platform',-bank)
 add(2981,'duct')
 list.push(...eveningEvents(seed))
 // Change anticipation and departure, never the clear lane at contact.
 for(const o of list)if(o.scene==='split'||o.scene==='door'||o.scene==='crossing')
   o.delay=((seed*7+o.s)%5)-2
 for(const g of shortGaps)add(g.start,'gap')
 for(const g of spans)add(g.start,'crane')
 return list.sort((a,b)=>a.s-b.s)
}
export const garden=(s:number)=>s>=shortGaps[0].end&&s<spans[0].start
// The winch travels on rails across the deck. Its target lane is fixed
// before the warning, and it finishes braking 12 m before contact.
export function winchX(o:Hazard,s:number){
 return o.lane*(lane-2.42*(1-smooth(s,o.s-45,o.s-12)))
}
// Signed distances are sampled by the simulation and the renderer alike.
// A reversing car finishes braking before the player reaches the bumper.
export function reversing(o:Hazard,s:number,seed:number){
 const side=o.lane||((seed&1)?-1:1)
 if(o.scene==='garage'){
   const roll=1-smooth(s,o.s-48+seed%5,o.s-10)
   return {x:3.72+8.2*roll,z:0,yaw:Math.PI/2,side:1,braking:s>o.s-17}
 }
 if(o.scene==='door'){
   const pullIn=1-smooth(s,o.s-52+(o.delay??0)*2,o.s-28)
   return {x:side*(3.48-.51*pullIn),z:-5.2*pullIn,yaw:side*.097*pullIn,side,braking:s>o.s-42}
 }
 if(o.scene==='lorry'){
   const travel=5.8*(1-smooth(s,o.s-45,o.s-11))
   return {x:o.lane*lane,z:travel,yaw:0,side,braking:s>o.s-14}
 }
 const left=1-smooth(s,o.s-44,o.s-11)
 const travel=left*6.1
 // The heading is tangent to the reversing arc, including at the stop.
 const yaw=side*Math.atan(o.lane?.064:.08+.39*left)
 return {x:o.lane*lane+side*travel*(o.lane?.064:.08+.195*left),z:travel,yaw,side,braking:s>o.s-17}
}
// The rear passenger door hinges forward. Its trailing edge swings into
// the outer lane; the body of the taxi stays outside all three lines.
export function doorPose(o:Hazard,s:number){
 const delay=o.delay??0
 const angle=(1.16+.033*delay)*smooth(s,o.s-26+delay*.71,o.s-9)*(1-smooth(s,o.s+4,o.s+17+delay))
 return {angle,x:o.lane*(2.54-.595*Math.sin(angle)),z:-.12-.595*Math.cos(angle)}
}
// The passenger steps through the jamb after the leading edge has swung
// clear. They stay between the panel and rear wheel before walking aft.
export function alight(o:Hazard,s:number){
 const d=s-o.s,exit=smooth(d,-20,-6),walk=smooth(d,-11+(o.delay??0),11)
 return {x:o.lane*(2.67-.63*exit-.22*walk),z:o.s-.84-.97*walk,
   yaw:-o.lane*(1.57+1.57*walk),step:.63*exit+.97*walk,
   crouch:1-smooth(d,-17,-6),visible:d> -19}
}
export function ladder(s:number,station:number){
 const elapsed=(s-station)/pace(station)
 return {step:elapsed*1.03,z:station-elapsed*1.03,h:1.44+.032*Math.sin(elapsed*8.2)}
}
// The handler pushes the trolley away from the loading bay and lets
// go at the curb. Once released, the load coasts across the middle lane.
export function unload(o:Hazard,s:number,seed:number){
 const sign=seed%2?-1:1,delta=s-o.s
 const t=smooth(delta,-38,-19)
 const position=4.52-2.37*t
 return {x:sign*position,worker:sign*(position+1.21),step:2.37*t,
   push:1-smooth(delta,-24,-18),walk:Math.sin(t*Math.PI),yaw:-sign*Math.PI/2}
}
export function cartX(o:Hazard,s:number,seed:number){
 const d=s-o.s
 if(d< -24)return unload(o,s,seed).x
 // Continue at the release velocity, gradually easing to rolling speed.
 const u=14/19,sign=seed%2?-1:1
 const atRelease=4.52-2.37*u*u*(3-2*u),v=2.37*6*u*(1-u)/19
 const t=d+24,loss=(v*24-atRelease)/(24*24)
 return sign*(atRelease-v*t+loss*t*t)
}
// The wheels follow a circular right/left turn. Progress is continuous
// through the straight, the curve, the stop and the restart.
export function junctionPose(o:Hazard,s:number){
 const d=s-o.s,side=o.lane
 const scooter=!!o.express,r=scooter?2.45:3.9
 const angle=scooter?1.26:.68
 const left=Math.max(0,-d-4),ramp=scooter?11:16
 const speed=scooter?.78:.95
 const travel=-speed*(left<ramp?.5*left*left/ramp:left-ramp*.5)+.023*Math.max(0,d-4)**2
 const path=r*angle+travel,a=clamp(path/r,0,Math.PI/2)
 const x=(scooter?lane:1.32)+r*(Math.sin(angle)-Math.sin(a))-Math.min(0,path)
 const z=r*(Math.cos(angle)-Math.cos(a))+Math.max(0,path-r*Math.PI/2)
 return {x:x*side,z,yaw:side*(a-Math.PI/2),travel,angle:a,braking:left<ramp&&d<4}
}
// Three parallel bays. One is completely clear, one has a knee-high
// pallet, and one has a low lintel. Geometry and hit testing use this plan.
export function scaffold(o:Hazard,seed:number){
 const side=((seed+Number(o.s>500))&1)?-1:1
 const low=o.lane===side?0:side
 return {low,high:-o.lane-low}
}
// The cradle moves away from the open lane. It settles before the
// runner has to commit. Use its actual edges for the collision test.
export function cradle(o:Hazard,s:number){
 const d=s-o.s
 const u=1-smooth(d,-54,-16)
 return {x:o.lane*lane*(1.55*u-.5),y:.23+.82*u,half:1.76}
}
export function robot(o:Hazard,s:number){
 const side=o.lane||1
 const u=1-smooth(s,o.s-48,o.s-16)
 return {x:o.lane*lane+side*(4.04-Math.abs(o.lane)*lane)*u,rolling:u>0&&u<1}
}
export function obstacleX(o:Hazard,s:number,seed=0){
 if(o.evening&&o.kind!=='scooter')return eveningX(o,s)
 if(o.scene==='robot')return robot(o,s).x
 if(o.kind==='platform')return cradle(o,s).x
 if(o.turn||o.express)return junctionPose(o,s).x
 if(o.kind==='taxi'||o.kind==='bike')return crossingX(o.kind,o.lane,s-o.s)
 if(o.kind==='hoist')return winchX(o,s)
 if(o.scene==='garage')return lane
 if(o.scene==='door')return doorPose(o,s).x
 if(o.scene==='trolley')return cartX(o,s,seed)
 if(o.kind==='cycle')return .36*Math.sin((s-o.s)*.102)
 if(o.kind==='car')return reversing(o,s,seed).x
 return o.kind==='scooter'?o.lane*5.18*(1-smooth(s,o.s-30,o.s-14)):o.lane*lane
}
// Which of the two occupied lanes has a companion? Keep each party
// together in the actor list so they share a conversation and stride rate.
function companions(o:Hazard){
 if(o.s===410)return 3
 if(o.s===223)return 0
 return (o.s+o.lane+1)%3===0?1:2
}
export const partySize=(o:Hazard,seed:number)=>o.kind==='crowd'?2+Number(!!(companions(o)&1))+Number(!!(companions(o)&2)):
 o.s<60?2+(seed%2):3-(seed%2)
export function walker(o:Hazard,s:number,i:number){
 if(o.kind==='crowd'){
   const mask=companions(o),split=1+(mask&1)
   const pair=i<split?0:1
   const paired=!!(mask&(1<<pair))
   const side=paired?((pair?i-split:i)===0?-1:1):0
   const occupied=pair?(o.lane===1?0:1):(o.lane===-1?0:-1)
   const phase=(o.s+pair*3)%7
   const running=o.scene==='jog'&&!paired
   const speed=running?3.16:paired?1.01+.078*phase:1.16+.066*phase
   const elapsed=(s-o.s)/pace(o.s)
   const step=elapsed*speed
   const stagger=(pair?1:-1)*.52+side*.19*Math.cos(phase)
   // Each pair approaches together, then makes room shoulder-first.
   const spacing=.42+.055*Math.sin(phase)+.045*smooth(s,o.s-10,o.s-2)
   const drift=.18*Math.sin(phase+elapsed*.73)
   const line=occupied*lane+side*spacing+drift
   let x=line
   if(o.scene==='split'){
     // The friends start shoulder to shoulder and open the passage early.
     const photo=o.s===410
     const wait=photo?pair*2.55+side*1.34:0
     const start=o.s-(photo?25:31)+(o.delay??0)*1.5+wait
     const close=1-smooth(s,start,o.s-9+wait*.42)
     const inward=o.lane===0?Math.sign(occupied)*(photo?1.06:.78):-o.lane*.91
     x-=inward*close
     // Separate the two conversations in depth as well as across the zebra.
     const lead=(pair?1:-1)*.73*close
     if(photo){
       // The photographer lowers the camera first. The others peel off
       // in two pairs and keep walking once they reach their side.
       const time=Math.max(0,(s-start)/pace(o.s))
       const along=speed*time*time/(time+.65)
       return {x,z:o.s+stagger+1.12-along,step:along+.66*(1-close),side,speed}
     }
     return {x,z:o.s+stagger-step+lead,step:step-.36*close-lead,side,speed}
   }
   if(o.scene==='metro'||o.scene==='bus'){
     // Stagger the exit from the kerb. The farthest person leaves first.
     const curb=o.scene==='bus'?-1:-o.lane||1,late=curb*occupied===1?6:0
     const delay=o.scene==='bus'?i*5:(i%2)*3
     const u=smooth(s,o.s-47+late+delay,o.s-10+late*.5+delay*.35)
     const source=curb*(o.scene==='bus'?2.93:3.88)+side*.24
     x=line+(source-line)*(1-u)
     // The last bus passenger closes the gap to the pair in front.
     const catchUp=o.scene==='bus'&&i===2?1.6*(1-smooth(s,o.s-29,o.s-6)):0
     const z=o.s+(1-u)*(1.32+(i-1)*.49)+u*(stagger-step*.43)+catchUp
     const stride=Math.hypot(occupied*lane-source,stagger-1.32-(i-1)*.49)
     return {x,z,step:u*stride-catchUp+.43*speed*Math.max(0,elapsed+.42),side,speed}
   }
   return {x,z:o.s+stagger+(running?step:-step),step,side,speed}
 }
 const strolling=o.s<60
 const stagger=[.06,-.22,.95][i]
 const offset=[-.435,.435,0][i]
 const elapsed=(s-o.s)/pace(o.s)
 if(o.scene==='crossing'){
   const u=smooth(s,o.s-39+(o.delay??0)*2+i*4,o.s-5+i)
   const travel=(i===0?2.16:1.55)*(u-1)
   return {x:o.lane*(lane-travel)+offset,z:o.s+stagger-.49*elapsed,
     step:travel+.49*elapsed,side:0,speed:1.39}
 }
 const step=strolling?elapsed*1.12:0
 // Companions glance over their shoulders at different times.
 const edge=i===2?0:Math.sign(offset)*.112*smooth(s,o.s-12+i*2,o.s-1)
 return {x:o.lane*lane+offset+edge,z:o.s+stagger-step,step,side:0,speed:strolling?1.12:0}
}
export function approach(o:Hazard){
 // Include the stagger between cars and their forward motion at contact.
 if(motorEvent(o))return o.evening==='convoy'?6.6:o.evening==='merge'?5.7:5.2
 if(o.evening==='reverse'||o.evening==='van'||o.evening==='gate'||o.evening==='doorway')return 3.6
 if(o.evening==='bikeLane'||o.evening==='parcel')return 1.3
 if(o.evening)return o.evening==='taxicab'?2.6:o.kind==='scooter'?.8:o.evening==='bins'?.74:party(o)?1.45:.43
 switch(o.kind){
   case 'platform':return .72
   case 'solar':return .64
   case 'gantry':return .48
   case 'hoist':return .86
   case 'cargo':case 'planter':return .74
   case 'fan':return o.s<bund?.65:0
   case 'beam':return o.scene==='sofa'?.48:0
   case 'work':return o.rail==='cart'?1.32:o.scene==='terrace'?1.54:o.rail==='traveler'?1:0
   case 'car':return o.scene==='door'?2.17:2.47
   case 'cycle':return 1.6
   case 'cart':return .44
   case 'taxi':return o.turn?2.55:1.08
   case 'bike':return o.express?1.1:.44
   case 'crowd':return o.scene==='jog'?1.6:1.35
   case 'group':return .85
   case 'scooter':return .72
   default:return 0
 }
}
export function traveler(o:Hazard,s:number,index:number){
 const laneIndex=index===0?(o.lane===-1?0:-1):(o.lane===1?0:1)
 const d=s-o.s
 // Stagger the sidestep: one person notices the runner, the other
 // finishes a conversation or puts away their phone a little later.
 const sign=laneIndex||-o.lane
 const offset=(o.s+index)%3
 const start=-33+4*index+offset,stop=-9+offset
 const u=smooth(d,start,stop)
 const stride=.73+.18*offset,slide=(laneIndex?.61:.39)*sign
 const z=o.s+(index?.46:-.46)+stride*(1-u)
 const x=laneIndex*lane-slide*(1-u)
 const step=u*Math.hypot(stride,slide*.47)
 return {x,z,step,walk:4*u*(1-u),turn:Math.atan2(-slide*.47,stride)}
}
// The cleaner brakes the trolley, then waits with both hands on the bar.
// Stop before the warning becomes urgent. Wheels, feet and collision share z.
export function cleaning(o:Hazard,s:number){
 const d=s-o.s
 const t=clamp((d+51)/40)
 const step=3.12*t*t*(3-2*t)
 const z=o.s+3.12-step
 return {z,worker:z+.86,step,walk:4*t*(1-t)}

}
export function cycleTravel(delta:number){
 // Integrate the deceleration over the last few metres.
 const t=clamp((-delta-4)/18)
 return .16*delta-.21*(18*t*t*t*(1-.5*t)+Math.max(0,-delta-22))
}
// The rendering and collision tests share the same passenger positions.
export function touches(o:Hazard,s:number,x:number,seed:number,y=0,slide=0){
 if(o.evening)return eveningContact(o,s,x,y,slide)
 if(o.kind==='platform'){
   const f=cradle(o,s)
   return Math.abs(s-o.s)<=.72&&Math.abs(x-f.x)<f.half+.21
 }
 if(o.kind==='solar')return Math.abs(s-o.s)<=.64&&Math.abs(x-o.lane*lane)>1.01
 if(o.kind==='gantry'){
   const {low,high}=scaffold(o,seed)
   return Math.abs(s-o.s)<=.48&&((Math.abs(x-low*lane)<.98&&y<.56)||
     (Math.abs(x-high*lane)<.98&&(!slide||y>.15)))
 }
 if(o.turn||o.express){
   const pose=junctionPose(o,s),dx=x-pose.x,dz=s-o.s-pose.z
   const c=Math.cos(pose.yaw),r=Math.sin(pose.yaw)
   return Math.abs(dx*c-dz*r)<(o.turn?1.12:.59)&&Math.abs(dx*r+dz*c)<(o.turn?2.45:1.12)
 }
 if(o.rail==='cart'){
   const f=cleaning(o,s)
   return Math.abs(x-o.lane*lane)<o.width&&s>=f.z-.51&&s<=f.worker+.39
 }
 if(o.rail==='traveler'){
   for(let i=0;i<2;i++){
     const a=traveler(o,s,i)
     if(Math.abs(x-a.x)<1.17&&Math.abs(s-a.z)<.53)return true
   }
   return false
 }
 if(o.kind==='group'||o.kind==='crowd'){
   for(let i=0;i<partySize(o,seed);i++){
     const a=walker(o,s,i)
     if(Math.hypot(a.x-x,a.z-s)<.569)return true
   }
   return false
 }
 if(o.scene==='sofa')return Math.abs(s-ladder(s,o.s).z)<.5
 if(o.scene==='terrace')return Math.abs(s-o.s)<1.54&&Math.abs(x-o.lane*lane)>1.05
 if(o.scene==='trolley')return Math.abs(s-o.s)<.46&&Math.abs(x-cartX(o,s,seed))<o.width
 if(o.scene==='door'){
   const person=alight(o,s)
   if(Math.hypot(person.x-x,person.z-s)<.54)return true
   const d=doorPose(o,s),dx=(x-d.x)*o.lane,dz=s-o.s-d.z
   const sin=Math.sin(d.angle),cos=Math.cos(d.angle)
   return Math.abs(dx*sin+dz*cos)<.82&&Math.abs(dx*cos-dz*sin)<.32
 }
 if(o.kind==='cycle')return Math.abs(x-obstacleX(o,s))<o.width&&Math.abs(s-o.s-cycleTravel(s-o.s))<1.04
 if(o.kind==='car'){
   const car=reversing(o,s,seed),dz=s-o.s-car.z,dx=x-car.x
   const c=Math.cos(car.yaw),r=Math.sin(car.yaw)
   return Math.abs(dx*c-dz*r)<(o.scene==='lorry'?1.33:1.17)&&Math.abs(dx*r+dz*c)<2.44
 }
 return Math.abs(x-obstacleX(o,s,seed))<o.width
}
const low=(o:Hazard)=>o.kind==='trench'||o.kind==='cart'||o.kind==='duct'
const dodge=(o:Hazard)=>o.kind==='platform'||o.kind==='solar'||o.kind==='gantry'||o.kind==='cycle'||o.kind==='planter'||o.kind==='hoist'||o.kind==='cargo'||o.kind==='group'||o.kind==='crowd'||o.kind==='car'||o.kind==='taxi'||o.kind==='bike'||
 o.kind==='scooter'||o.kind==='work'||o.kind==='fan'
export const channel=(o:Hazard)=>motorEvent(o)||o.evening==='gate'||o.evening==='reverse'||o.evening==='van'||o.evening==='exit'||o.evening==='scuffle'||o.evening==='taxicab'||!!o.turn||o.kind==='platform'||o.kind==='solar'||o.kind==='gantry'||o.kind==='crowd'||o.scene==='terrace'||o.rail==='traveler'
export function safeLane(o:Hazard,seed:number){
 if(o.turn)return -o.lane
 if(channel(o))return o.lane
 if(o.kind==='scooter')return -o.lane
 const x=obstacleX(o,o.s,seed)
 if(Math.abs(x)>=o.width)return 0
 // Pass behind the side the car is backing out of.
 return o.kind==='car'?-reversing(o,o.s,seed).side:((seed+o.s)%2?1:-1)
}
export function district(s:number){
 if(s>=72&&s<114)return 'Passerelle de Nanjing'
 if(s>=257&&s<290)return 'Ruelle du marché'
 if(s>=471&&s<511)return 'Galerie de Fuzhou'
 if(s<bends[0].s)return 'Nanjing Road'
 if(s<198)return bends[0].label
 if(s<bends[1].s)return 'Marché de quartier'
 if(s<bends[2].s)return bends[1].label
 if(s<523)return bends[2].label
 if(s<bends[3].s)return 'Rue des libraires'
 if(s>=station&&s<stationEnd)return stationName(s)
 if(s<entry)return bends[3].label
 if(s<exit)return 'Ascenseur panoramique'
 if(s<shortGaps[0].end)return 'Toits du Bund'
 if(garden(s))return 'Jardins suspendus'
 if(s<spans[0].end)return 'Grue du Bund'
 if(s<shortGaps[1].end)return 'Toit solaire'
 if(s<spans[1].start)return 'Passerelle panoramique'
 if(s<spans[1].end)return 'Grue du port'
 if(s<=bund)return 'Héliport du Bund'
 if(s>=dropoff)return 'Quai du Huangpu'
 if(s>=pickup)return 'Scooter · Puxi'
 if(s>=4422)return 'Lilong · Cour des lanternes'
 if(s>=4348)return 'Cuisine de quartier'
 if(s>=4200)return 'Lilong · Shikumen'
 if(s>=4000)return 'Garages du viaduc'
 if(s>=3910)return 'Sous le viaduc'
 if(s>=3780)return 'Marché de nuit'
 if(s>=3630)return 'Ruelle de service'
 if(s>=3560)return 'Coulisses du club'
 if(s>=3450)return 'Club Lune · Piste'
 if(s>=3408)return 'Club Lune'
 if(s>=3288)return 'Fumin · Terrasses'
 if(s>=3198)return 'Julu · Rue des bars'
 if(s>=3154)return 'Puxi · Les quais'
 if(s>=3000)return 'Huangpu · Crépuscule'
 if(s>=2920)return 'Tour de Shanghai'
 if(s>=2784)return 'Parvis des tours'
 if(s>=2706)return 'Grue du levant'
 if(s>=2560)return 'Chantier de Pudong'
 if(s>=2400)return 'Pont du Dragon'
 if(s>=2232)return 'Serre des nuages'
 if(s>=2157)return 'Traversée du ciel'
 if(s>=2000)return 'Marché suspendu'
 return s<bund+150?'Lujiazui':'Passerelle de Pudong'
}
export const skateJump=503,skateLength=150
export const liftDuration=7.6
// Wait for the shoulders and feet to clear the door before re-enabling jumps.
export const insideGate=(s:number)=>s>=entry-15&&s<exit+3.8
// The branches share an odometer. Each alternative occupies the same
// event slots so a choice cannot skip a hit or rewind the pickup cursor.
export const forks=[
 {start:369,end:375,merge:450,side:-1,left:'Rue',right:'Galerie',reward:[150,100]},
 {start:794,end:820,merge:984,side:1,left:'Quai',right:'Rame',reward:[100,200]},
 {start:bund+126,end:bund+158,merge:bund+256,side:-1,left:'Technique',right:'Jardin',reward:[250,150]}
]
export const forkAt=(s:number)=>forks.find(f=>s>=f.start&&s<f.merge)
export function branchX(s:number,x:number,alternate:boolean){
 const f=forkAt(s)
 if(!f)return metroX(s,x)
 if(f===forks[1])return alternate?x:metroX(s,x)
 const mix=smooth(s,f.end,f.end+12)*(1-smooth(s,f.merge-16,f.merge))
 return (alternate?1:-1)*mix*2.15+x*(1-.41*mix)
}
function alternate(o:Hazard):Hazard|undefined{
 const f=forkAt(o.s)
 if(!f||o.s<f.end)return
 const make=(kind:Kind,rail?:Rail,lane=0,width=3.4):Hazard=>({s:o.s,kind,rail,lane,width,alternate:true})
 if(f===forks[0])return o.s===388?make('duct'):o.s===410?make('beam'):make('work',undefined,0,1.08)
 if(f===forks[1]){
   if(o.rail==='bag')return make('duct','cases')
   if(o.rail==='cases')return make('work','bag',0,1.1)
   if(o.s<895)return make('work','gate',0,1.12)
   if(o.s<920)return make('beam','shutter')
   return make('duct','cases')
 }
 if(o.s===bund+171)return make('planter',undefined,0,1.15)
 if(o.s===bund+193)return make('duct')
 if(o.s===bund+214)return make('planter',undefined,-1,1.15)
 return make('beam')
}

export class Run{
 readonly choices=[0,0,0]
 readonly branches:Hazard[]=[]
 readonly alternatives=new Map<Hazard,Hazard>()
 private clean=true
 routeBonus=0
 bump?:{hazard:Hazard,index:number,side:number,s:number,female?:boolean}
 conversation?:{meeting:number,x:number,s:number}
 private contact(o:Hazard,s:number){
   if(this.invulnerable>0)return
   if(o.evening){
     const index=struck(o,s,this.x)
     if(index>=0&&party(o))this.bump={hazard:o,index,s,side:clamp((eveningX(o,s,index)-this.x)*1.12,-.72,.72)}
     return
   }
   const onTrain=o.rail==='traveler'
   const passenger=o.scene==='door'
   if(!onTrain&&!passenger&&o.kind!=='crowd'&&o.kind!=='group')return
   const n=passenger?1:onTrain?2:partySize(o,this.seed)
   for(let index=0;index<n;index++){
     const a=passenger?alight(o,s):onTrain?traveler(o,s,index):walker(o,s,index)
     const dx=a.x-this.x
     if(onTrain?Math.abs(dx)<1.17&&Math.abs(a.z-s)<.53:Math.hypot(dx,a.z-s)<(passenger?.54:.569)){
       this.bump={hazard:o,index,s,side:clamp(dx*1.12,-.72,.72)}
       return
     }
   }
 }
 // Preview both exits without intercepting the previous obstacle's input.
 get forkPreview(){
   if(this.deciding)return ''
   const f=forks.find(f=>this.distance<f.start&&this.distance>=f.end-2.5*cruise(f.end))
   return f?f.left+'  /  '+f.right+' · bientôt':''
 }
 get deciding(){
   // An early choice must not steer the runner back into the turning taxi.
   // Keep the evasive lane until the rear bumper is behind the runner.
   const s=this.distance,first=forks[0]
   if(s>=first.end-21&&s<first.start){
     const n=this.next
     if(!n||n.s>first.start||n.kind==='taxi'&&(n.turn?this.lane===-n.lane:this.lane!==n.lane))return first
   }
   const f=forkAt(s)
   return f&&s<f.end?f:undefined
 }
 get onQuay(){return this.choices[1]===-1&&forkAt(this.distance)===forks[1]}
 isAlternate(s:number){
   const f=forkAt(s)
   return !!f&&this.choices[forks.indexOf(f)]===-f.side
 }
 pathX(s:number,x=0){return branchX(s,x,this.isAlternate(s))}
 get branchName(){
   const f=this.deciding??forkAt(this.distance)
   if(!f)return ''
   const side=this.choices[forks.indexOf(f)]
   if(!side&&this.deciding)return 'Choisis ta voie'
   return (side||f.side)<0?f.left:f.right
 }
 get choiceHint(){
   const f=this.deciding
   if(!f)return ''
   const side=this.choices[forks.indexOf(f)]
   return side?this.branchName+'  ·  +'+f.reward[side<0?0:1]+' sans choc':'← '+f.left+'   ·   '+f.right+' →'
 }

 distance=0;time=0;lane=0;x=0;y=0;vy=0;slide=0;jumps=0;air=0
 braking=0
 private brakeTime=0
 private steerVelocity=0
 get motoring(){return driving(this.distance)}
 sideLoad=0;impact=0;recovery=0
 hearts=3;coins=0;bonus=0;invulnerable=0;hit='';wall=0;lift=0
 attached=false;holding=false;released=false;missed=false;feedback='';notice=0
 // Absolute stations keep the wrist, line and release animation in sync with input.
 castAt=-Infinity;letGoAt=-Infinity
 private edgeHeight=0
 private edgeX=0
 readonly obstacles:Hazard[]
 readonly tokens:{s:number,x:number,y:number,taken:boolean,alt?:{x:number,y:number}}[]=[]
 // A successful clearance arms the pickup. Count only distance after
 // touchdown, including any subsequent ollies in the same section.
 boardPending=false
 boardStart:number|null=null
 boardMissed=false
 boardMount=0
 boardTarget=skateJump+3.8
 boardX=0
 boardTurn=0
 boardExit=0
 boardLateral=0
 boardPace=1
 boardBrake=0
 boardLand=0
 boardImpact=0
 boardHold=false
 boardBoost=0
 boardFlip=0
 boardLaunchTime:number|null=null
 boardCamera=0
 boardBank=0
 private steerBoard(dt:number){
   // Analytic critically damped lateral motion. Retain velocity through a
   // reversal while keeping the collision centre on the rendered board.
   const target=lane*this.lane,delta=this.x-target
   const response=this.jumps?14:17,k=Math.exp(-response*dt)
   const impulse=this.boardLateral+response*delta
   this.x=clamp(target+(delta+impulse*dt)*k,-lane,lane)
   this.boardLateral=(this.boardLateral-response*impulse*dt)*k
   this.boardCamera+=(this.x-this.boardCamera)*(1-Math.exp(-dt*12))
   this.boardBank+=(turnSpeed(this.distance)-1-this.boardBank)*(1-Math.exp(-dt*6))
   const material=surface(this.distance)
   const resistance=material==='metal'?.055:material==='stone'?.023:0
   const drag=this.jumps?0:resistance+.038*Math.abs(this.boardTurn)+(this.slide?.048:0)
   const targetSpeed=1-drag+.023*(material==='asphalt'?1:0)
   this.boardPace+=(targetSpeed-this.boardPace)*(1-Math.exp(-dt*4))
   const brake=clamp(drag*5+(turnSpeed(this.distance)-turnSpeed(this.distance+5))*5)
   this.boardBrake+=(brake-this.boardBrake)*(1-Math.exp(-dt*9))
   this.boardLand=Math.max(0,this.boardLand-dt)
 }
 releaseJump(){this.boardHold=false}
 boardRelease?:{x:number,y:number,vy:number,turn:number}
 // Update the intercept at physics rate. A second impulse changes the
 // landing zone gradually, without pulling the board back under a miss.
 private trackBoard(dt:number){
   const m=this.boardMetres
   if(m>skateLength-4.8){
     // If the player jumps or ducks during the last stride, fold the
     // free leg back gradually rather than switching stances in one frame.
     const target=this.jumps||this.slide?0:smooth(m-skateLength,-4.8,0)
     this.boardExit+=clamp(target-this.boardExit,-dt*7,dt*7)
   }
   if(m>=skateLength){
     this.boardRelease??={x:this.x,y:this.y,vy:this.vy,turn:this.boardTurn}
     return
   }
   const turn=m>=0?clamp(this.boardLateral*.087,-.79,.79):(lane*this.lane-this.x)*.42
   this.boardTurn+=(turn-this.boardTurn)*(1-Math.exp(-dt*19))
   if(m>=0)return
   if(!this.boardPending&&this.next?.s!==skateJump){
     this.boardMount=Math.max(0,this.boardMount-dt*7)
     return
   }
   if(this.jumps){
     const phase=smooth(this.distance-skateJump,-6,1.3)
     this.boardMount=Math.min(phase,this.boardMount+dt*4.8)
   }else this.boardMount=Math.max(0,this.boardMount-dt*7)
   const gravity=23
   const remaining=(this.vy+Math.sqrt(this.vy*this.vy+2*gravity*this.y))/gravity
   const target=this.distance+this.speed*remaining
   const landing=this.boardPending||this.jumps&&target>skateJump+1
   const follow=landing?Math.max(7,3/Math.max(.01,remaining)):6
   this.boardX+=(this.x-this.boardX)*(1-Math.exp(-dt*follow))
   if(landing)this.boardTarget+=(target-this.boardTarget)*(1-Math.exp(-dt*follow))
 }
 get boardMetres(){return this.boardStart===null?-1:this.distance-this.boardStart}
 get skating(){return this.boardMetres>=0&&this.boardMetres<skateLength}
 get boardRemaining(){return this.skating?Math.ceil(skateLength-this.boardMetres):0}
 cursor=0
 transfer=0
 get airborne(){return this.distance===bund&&this.transfer<duration}
 get trackZ(){return along(this.distance)+(this.distance===bund&&this.transfer>=duration?river:0)}
 skipFlight(){if(this.airborne)this.transfer=duration}
 constructor(readonly seed=0,from=0){
   this.distance=from
   if(from>=exit)this.lift=liftDuration
   if(from>bund)this.transfer=duration
   this.obstacles=route(seed)
   while(this.next&&this.next.s<from)this.cursor++
   for(const [i,o] of this.obstacles.entries()){
     if(o.kind==='crane')continue
     const alt=alternate(o)
     if(alt){this.alternatives.set(o,alt);this.branches.push(alt)}
     const x=lane*(dodge(o)?safeLane(o,seed):o.lane)
     const prev=this.obstacles[i-1]
     // Lead the eye into the open doors before the next lane cue.
     for(const door of doors)if(prev&&prev.s<door&&o.s>door){
       for(let dz=-9;dz<=6;dz+=3)this.tokens.push({s:door+dz,x:0,y:.9,taken:false})
     }
     const fork=forkAt(o.s)
     const runUp=fork&&fork!==forks[1]&&o.s<fork.end+16?o.s-fork.end-4:16
     const length=prev?Math.min(runUp,o.s-prev.s-approach(prev)-.8):16
     for(let j=0;j<5;j++){
       const s=o.s-length+j*(length-3.6)/4
       if(shortGaps.some(g=>s>=g.start&&s<g.end)||spans.some(g=>s<g.end+10&&s>g.start-g.lead-2))continue
       const high=(low(o)||o.kind==='gap')&&j>=3
       const point=alt?{x:lane*(dodge(alt)?safeLane(alt,seed):alt.lane),y:low(alt)&&j>=3?(j===4?2.08:1.55):.9}:undefined
       this.tokens.push({s,x,y:high?(j===4?2.08:1.55):.9,taken:false,alt:point})
     }
   }
 }
 get next():Hazard|undefined{
   const o=this.obstacles[this.cursor]
   return o&&this.isAlternate(o.s)?this.alternatives.get(o)??o:o
 }
 get done(){return this.distance>=finish||this.hearts<=0}
 get elevator(){return this.distance>=entry&&this.distance<exit}
 get span(){return spans.find(a=>this.distance>=a.start-a.lead&&this.distance<a.end)}
 get flying(){const g=this.span;return !!g&&this.distance>=g.start}
 get speed(){
   if(this.airborne)return 0
   if(this.elevator){
     const t=clamp((this.lift-.95)/(liftDuration-1.9))
     return height*6*t*(1-t)/(liftDuration-1.9)
   }
   if(this.distance>=pickup-20)return cruise(this.distance)*throttle(this.distance,this.braking)
   const ramp=this.distance>=bund?.19+.81*smooth(this.distance,bund,bund+14):1-.81*smooth(this.distance,bund-10,bund)
   const coast=this.skating?1+(this.boardPace-1)*(1-smooth(this.boardMetres,skateLength-6,skateLength)):1
   return coast*ramp*cruise(this.distance)*turnSpeed(this.distance)*(1-.66*smooth(this.distance,entry-9,entry)*(this.distance<entry?1:0))*
    (this.distance>=exit?.42+.58*smooth(this.distance,exit,exit+8):1)
 }
 get score(){return Math.floor(this.distance)*5+this.coins*25+this.bonus+this.routeBonus}
 get window(){
   const g=this.span
   return g?(this.distance-g.start)/(g.end-g.start):0
 }
 get rearDoor(){return this.distance>=exit?0:1-smooth(this.lift,.18,.88)}
 get door(){return this.distance>=exit?1:smooth(this.lift,liftDuration-.91,liftDuration-.3)}
 get promptNow(){
   const o=this.next
   if(!o||this.elevator||this.span||o.evening==='tire'&&this.lane!==0)return false
   const dt=(o.s-this.distance)/this.speed
   switch(o.kind){
     case 'gap':return this.jumps===0?dt<.37:doubleGap(o.s)&&this.jumps===1&&this.air>.24
     case 'trench':return dt<.51&&!this.jumps
     case 'cart':case 'duct':return dt<.53&&!this.jumps&&!this.wall
     case 'beam':return dt<.69&&!this.slide
     default:return false
   }
 }
 get cue(){
   if(this.airborne||this.deciding)return ''
   if(this.distance>bund-15&&this.distance<bund)return 'Embarquement'
   const g=this.span
   if(g){
     if(this.missed)return 'Rattrapage'
     if(this.released)return 'Envol'
     if(!this.holding&&!this.attached)return 'Accroche'
     return this.window>=.55?'Relâche':'Maintiens'
   }
   if(this.notice>0)return this.feedback
   if(this.distance>=pickup-24&&this.distance<pickup+6)return 'Montée en scooter'
   if(this.distance>=dropoff-14&&this.distance<dropoff+10)return 'Retour à pied'
   if(this.elevator)return this.door>.4?'Sortie sur les toits':'↑  '+Math.round(floor(this.distance))+' m'
   if(this.distance>entry-22&&this.distance<entry)return 'Ascenseur'
   const n=this.next
   if(this.wall)return 'Course murale'
   const bend=bends.find(b=>this.distance>b.s-24&&this.distance<b.s+6)
   if(bend)return bend.side>0?'→  Virage à droite':'←  Virage à gauche'
   const wall=ramps.find(a=>this.distance>a.start-13&&this.distance<a.start+5)
   if(wall)return wall.side===1?'Mur à droite  ↗':'Mur à gauche  ↖'
   if(!n||n.s-this.distance>this.speed*(1.60-.25*smooth(this.distance,150,700))+approach(n))return ''
   if(n.evening==='tire'&&this.lane!==0)return ''
   if(n.kind==='cart'&&Math.abs(this.x-obstacleX(n,n.s,this.seed))>n.width)return ''
   if(this.promptNow){
     if(n.kind==='beam')return '↓  Glisse !'
     return this.jumps?'↑  Encore !':'↑  Saute !'
   }
   if((n.kind==='gap'||low(n))&&this.jumps||n.kind==='beam'&&this.slide)return ''
   if(n.kind==='gantry'&&this.lane!==n.lane){
     const under=this.lane===scaffold(n,this.seed).high
     const t=Math.max(0,(n.s+.48-this.distance)/this.speed)
     if(under?this.slide>t:this.jumps&&this.y+this.vy*t-11.5*t*t>.56)return ''
   }
   if(channel(n))return n.s>=this.distance&&this.lane!==safeLane(n,this.seed)?'↔  Esquive':''
   if(dodge(n))return n.s>=this.distance&&Math.abs(this.x-obstacleX(n,n.s))<n.width?'↔  Esquive':''
   if(n.scene==='trolley')return '↔  Chariot ou saut'
   if((n.scene||n.rail||n.s>=4000)&&low(n))return '↑  '+label(n)
   if((n.scene||n.rail||n.s>=4000)&&n.kind==='beam')return '↓  '+label(n)
   switch(n.kind){
     case 'gap':return doubleGap(n.s)?'↑ ↑  Double saut':'↑  Saut'
     case 'cart':case 'duct':return '↑  Saut'
     case 'beam':return '↓  Glissade'
     case 'trench':return '↑  Travaux'
     default:return ''
   }
 }
 get guidance(){
   const cue=this.cue,o=this.next
   if(!o||cue!=='↔  Esquive')return cue
   const target=safeLane(o,this.seed)
   const twice=channel(o)&&Math.abs(target-this.lane)===2
   const arrow=target*lane<(channel(o)?this.lane*lane:this.x)?(twice?'← ←':'←'):(twice?'→ →':'→')
   if(o.kind==='gantry'){
     const under=this.lane===scaffold(o,this.seed).high
     if((o.s-this.distance)/this.speed<(under?.67:.51))return arrow+(under?'  ou  ↓ Glisse !':'  ou  ↑ Saute !')
   }
   return arrow+'  '+label(o)
 }
 move(key:Move,held=false){
   if(this.done||this.airborne||this.distance>=bund-17&&this.distance<bund||this.elevator||this.flying||insideGate(this.distance))return
   if(approachBike(this.distance))return
   if(this.motoring){
     if(key==='down'){this.brakeTime=.54;return}
     if(key==='up'){this.brakeTime=0;return}
   }
   const f=this.deciding
   if(f&&(key==='left'||key==='right')){
     this.choices[forks.indexOf(f)]=key==='left'?-1:1
     return
   }
   if(key==='down'){
     this.releaseJump()
     if(this.y>.01)this.vy=-14
     else this.slide=.83
   }else if(key==='up'){
     if(this.jumps>=2||this.jumps&&this.air<.10)return
     if(this.skating){
       this.boardHold=held&&!this.jumps
       if(!this.jumps){this.boardBoost=0;this.boardFlip=0;this.boardLaunchTime=this.time;this.boardLand=0}
     }
     this.vy=this.jumps?6.2:7.7
     this.jumps++;this.slide=this.air=0
   }else{
     this.lane=clamp(this.lane+(key==='right'?1:-1),-1,1)
   }
 }
 grip(down:boolean){
   if(this.done||this.airborne)return
   this.holding=down
   const span=this.span
   if(!span||this.released||this.missed)return
   if(down&&this.flying&&!this.attached){this.attached=true;this.castAt=this.distance}
   if(!down&&this.attached){
     this.letGoAt=this.distance
     this.attached=false
     if(this.window<.48)this.miss()
     else {
       this.released=true
       if(this.window>=.55&&this.window<.94)this.bonus+=250
     }
   }
 }
 private damage(what:string){
   if(this.invulnerable>0)return
   this.clean=false;this.hearts--;this.hit=what;this.invulnerable=1.28
 }
 private miss(){
   this.missed=true;this.attached=false
   this.damage('Filin')
 }
 update(dt:number){
   // Bounded simulation steps also catch fast crossings at low refresh rates.
   for(let left=dt;left>1e-8&&!this.done;left-=1/120)this.tick(Math.min(left,1/120))
 }
 private tick(dt:number){
   this.time+=dt
   this.brakeTime=Math.max(0,this.brakeTime-dt)
   this.braking+=((this.brakeTime>0&&this.motoring?1:0)-this.braking)*(1-Math.exp(-dt*9))
   const target=this.skating||this.flying||this.elevator||this.airborne?0:clamp((this.lane*lane-this.x)*.82,-1,1)
   this.sideLoad+=(target-this.sideLoad)*(1-Math.exp(-dt*12))
   this.recovery=Math.max(0,this.recovery-dt)
   this.invulnerable=Math.max(0,this.invulnerable-dt)
   this.slide=Math.max(0,this.slide-dt)
   this.notice=Math.max(0,this.notice-dt)
   if(this.airborne){
     this.transfer=Math.min(duration,this.transfer+dt)
     return
   }
   const prev=this.distance
   if(this.elevator){
     this.lift+=dt
     this.distance=this.lift>=liftDuration?exit:entry+(height-.001)*smooth(this.lift,.95,liftDuration-.95)
     return
   }
   const g=this.span
   this.distance=Math.min(finish,prev+dt*this.speed)
   const s=this.distance
   if(prev<bund&&s>=bund){
     this.distance=bund
     this.lane=this.x=this.y=this.vy=this.slide=this.jumps=this.air=this.wall=0
     this.holding=false
     return
   }
   const f=forkAt(prev)
   if(f){
     if(prev<f.end){this.lane=0;this.clean=true}
     const choice=this.choices[forks.indexOf(f)]
     if(s>=f.merge&&choice&&this.clean){
       this.routeBonus+=f.reward[choice<0?0:1]
     }
   }
   if(approachBike(s)||insideGate(s)||s>=bund-17&&s<bund)this.lane=0
   if(s>=entry&&s<exit){
     this.distance=entry;this.x=this.y=this.vy=this.slide=this.jumps=this.wall=0;return
   }
   if(this.skating)this.steerBoard(dt)
   else if(this.motoring){
     // Critically damped steering keeps a reversal continuous at low frame rates.
     const delta=this.x-this.lane*lane,k=Math.exp(-14*dt),v=this.steerVelocity+14*delta
     this.x=this.lane*lane+(delta+v*dt)*k
     this.steerVelocity=(this.steerVelocity-14*v*dt)*k
   }
   else this.x+=(lane*this.lane-this.x)*(1-Math.exp(-dt*13))
   const wall=ramps.find(a=>a.side===this.lane&&s>=a.start&&s<a.end-2)
   if(this.y>0&&wall&&Math.abs(this.x)>1.65)this.wall=wall.side
   if(!wall||this.wall!==this.lane)this.wall=0
   if(g&&s>=g.start){
     const length=g.end-g.start,u=clamp((s-g.start)/length)
     if(prev<g.start||prev===g.start&&!this.attached&&!this.missed){
       this.edgeHeight=this.y;this.edgeX=this.x
       this.castAt=this.holding?g.start:-Infinity
       this.letGoAt=-Infinity
     }
     if(this.holding&&!this.released&&!this.missed)this.attached=true
     if(!this.attached&&!this.released&&!this.missed&&u>g.grace)this.miss()
     this.wall=this.slide=0
     this.x=this.edgeX*(1-smooth(u,0,.39))
     this.lane=0;this.jumps=1;this.air+=dt
     // The takeoff and pendulum meet at the apex. A late release uses
     // the same short vault as assisted play, without an edge correction.
     const release=this.released?Math.min(.84,(this.letGoAt-g.start)/length):.84
     const before=this.y
     if(u<release){
       this.y=swingHeight(u)+this.edgeHeight*(1-smooth(u,0,.32))
       this.vy=(this.y-before)/dt
     }else{
       const launch=swingHeight(release),remaining=1-release
       const t=(u-release)/remaining
       const impulse=11.2*(remaining/.45)**1.75
       this.y=launch+(1.1-launch+impulse*(1-t))*t
       this.vy=(1.1-launch+impulse*(1-2*t))*this.speed/(remaining*length)
     }
     if(s>=g.end){
       if(!this.missed){
         this.feedback=this.released?'Traversée réussie':'Décrochage auto'
         this.notice=.68
       }
       if(this.attached)this.letGoAt=g.end
       this.attached=this.released=this.missed=this.holding=false
       this.jumps=this.y>0?1:0
       this.cursor++
     }
   }else{
     if(this.wall){
       this.y+=(1.28-this.y)*(1-Math.exp(-dt*9));this.vy=0;this.air+=dt
     }else if(this.jumps){
       if(this.skating){
         // An immediate ollie always clears a barrier. Holding up adds
         // impulse only during the rising phase, without delaying takeoff.
         if(this.boardHold&&this.jumps===1&&this.vy>0){
           const boost=Math.max(0,Math.min(this.air+dt,.265)-Math.max(this.air,.115))
           this.vy+=14*boost
           this.boardBoost+=boost/.15
         }
         if(this.jumps===2){
           // Finish the rotation before contact, including a fast drop.
           const remaining=(this.vy+Math.sqrt(this.vy*this.vy+46*this.y))/23
           this.boardFlip=clamp(this.boardFlip+dt*Math.max(1/.46,(1-this.boardFlip)/Math.max(dt,remaining-.068)))
         }
       }
       this.air+=dt;this.vy-=dt*23;this.y+=this.vy*dt
       // Reserve headroom under the carriage gangways during a double jump.
       if(this.y>1.47&&!this.onQuay&&onboard(s)>.42){
         this.y=1.47;this.vy=Math.min(0,this.vy)
       }
       if(this.y<=0){
         if(!this.skating&&!this.boardPending){
           this.impact=clamp(-this.vy/10,.35,1.25)
           this.recovery=.32
         }
         if(this.skating){
           this.boardLand=.36
           this.boardImpact=clamp(-this.vy/10,.6,1.2)
           this.boardFlip=this.boardBoost=0
           this.releaseJump()
         }
         if(this.boardPending){
           this.boardCamera=this.x
           // Interpolate within the physics step, independent of render FPS.
           this.boardStart=clamp(s-this.speed*this.y/this.vy,prev,s)
           this.boardPending=false
         }
         this.y=this.vy=this.jumps=this.air=0
       }
     }
     const n=this.next
     if(n&&n.kind!=='crane'&&s>=n.s-approach(n)){
       if(n.kind==='gap'){
         const end=shortGaps.find(a=>a.start===n.s)!.end
         if(!this.y&&s<end){
           this.damage('Vide')
           this.jumps=1;this.vy=8;this.air=0
           this.notice=.7;this.feedback='Rattrapage'
         }
         if(s>=end)this.cursor++
       }else{
         const clear=n.kind==='beam'?this.slide>0:low(n)&&this.y>(n.kind==='trench'?.53:.65)
         const hit=!clear&&touches(n,s,this.x,this.seed,this.y,this.slide)
         if(n.s===skateJump){
           this.boardPending=clear
           this.boardMissed=!clear
         }
         if(hit){
           this.contact(n,s);this.damage(label(n))
           if(n.evening==='gate')this.lane=0
         }
         const tail=n.kind==='group'?1.5:approach(n)
         if(hit||s>=n.s+tail)this.cursor++
       }
     }
   }
   if(!this.boardRelease&&s>skateJump-32&&(this.boardStart!==null||s<skateJump+25))this.trackBoard(dt)
   for(const t of this.tokens){
     if(t.s>s+.75)break
     if(t.taken||Math.abs(t.s-s)>=.74)continue
     const point=t.alt&&this.isAlternate(t.s)?t.alt:t
     if(Math.abs(point.x-this.x)<.95&&Math.abs(point.y-this.y-.9)<1.17){
       t.taken=true;this.coins++
     }
   }
 }
}
