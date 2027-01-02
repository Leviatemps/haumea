import {motorEvent,trafficContact} from './scooter'
import type {Hazard} from './course'

// Keep the simulation independent of the renderer. All motion is a function
// of station, so a replay and a slow frame see exactly the same openings.
export const eveningLabels={
 merge:'Insertion',chicane:'Chicane',works:'Travaux',convoy:'Taxis',
 reverse:'Sortie de garage',tire:'Pneu en mouvement',van:'Fourgon',gate:'Passage étroit',
 doorway:'Porte',bikeLane:'Cycliste',parcel:'Porteur',wash:'Linge',pot:'Casiers',hood:'Hotte',
 rail:'Barrière',shutter:'Rideau métallique',taxicab:'Portière du taxi',exit:'Groupe de fêtards',
 bins:'Bacs à déchets',cases:'Malles de scène',tipsy:'Passant éméché',tray:'Serveur',courier:'Scooter',scuffle:'Altercation'
}
export type Evening=keyof typeof eveningLabels
function ease(t:number,a:number,b:number){
 const u=Math.min(1,Math.max(0,(t-a)/(b-a)))
 return u*u*(3-2*u)
}
export const nightFloor=(s:number)=>64*(1-ease(s,3000,3160))
export const nightSlope=(s:number)=>nightFloor(s+.5)-nightFloor(s-.5)
export const dusk=(s:number)=>ease(s,2990,3170)
export const dark=(s:number)=>ease(s,3090,3210)
// The same bays are reserved by vendors and their stall models.
export const nightStalls=[
 [3780,-1],[3785,1],[3790,-1],[3795,1],[3800,1],[3810,-1],[3815,1],[3820,-1],
 [3830,1],[3835,-1],[3840,-1],[3845,1],[3850,-1],[3860,1],[3865,-1],[3870,1],
 [3875,-1],[3885,1],[3890,-1],[3900,1],[3905,-1]
] as const
export function eveningEvents(seed:number){
 const side=seed&1?-1:1,flip=seed&2?-1:1
 const events:Hazard[]=[]
 function add(s:number,evening:Evening,lane=0){
   const kind=evening==='bikeLane'?'cycle':evening==='wash'||evening==='hood'?'beam':evening==='tire'||evening==='pot'?'duct':evening==='rail'||evening==='cases'?'duct':evening==='shutter'?'beam':evening==='courier'?'scooter':'work'
   const width=kind==='beam'||kind==='duct'?3.4:evening==='parcel'?1.08:evening==='bins'?1.09:evening==='tray'?.84:.74
   events.push({s,evening,lane,width,kind})
 }
 const offset=((seed>>2)%4)*2
 add(3050+offset,'rail')
 add(3110-(seed%3)*3,'shutter')
 add(3168,'taxicab',side)
 add(3204+offset,seed&4?'tray':'tipsy',0)
 add(3245,'exit',flip)
 add(3276+offset,'rail')
 add(3308,seed&4?'tipsy':'tray',flip)
 add(3338+offset,'courier',side)
 add(3373,'shutter')
 add(3403+(seed>>3),'scuffle',-side)
 add(3431,seed&8?'tray':'tipsy',-side)
 // Keep a clear threshold for each lighting change.
 add(3472+offset,'tray',0)
 add(3509,'exit',-flip)
 add(3542,'cases')
 add(3576+(seed%4),'shutter')
 add(3608,'cases')
 add(3650,'bins',side)
 add(3681+offset,'tipsy',0)
 add(3718,'courier',-side)
 add(3752+(seed%4),seed&16?'scuffle':'exit',flip)
 add(3794,'tray',-flip)
 add(3827+offset,'rail')
 add(3867,'taxicab',-side)
 add(3898,'shutter')
 add(3932+offset,'bins',0)
 add(3968,'courier',flip)
 // Reserve a sightline beyond each bend. A lane change is never
 // required during the camera's two sharpest rotations.
 add(4026,'reverse',side)
 add(4060,'tire',-side)
 add(4104,'shutter')
 add(4155,'van',-flip)
 add(4185,'tire',flip)
 add(4221,'doorway',-side)
 add(4254+offset,'bikeLane',0)
 add(4295,'gate')
 add(4327,'wash')
 add(4366,'pot')
 add(4399,'hood')
 add(4435,'parcel',flip)
 add(4469,'doorway',side)
 // Median gaps alternate with side exits, always reachable in one gesture.
 add(4553,'merge',side)
 add(4604,'convoy',0)
 add(4647+offset,'chicane',-flip)
 add(4695,'works',0)
 add(4736,'merge',-side)
 add(4778,'convoy',0)
 add(4818,'works',flip)
 add(4857,'chicane',0)
 add(4942,'rail')
 add(4973,'courier',side)
 return events
}

export function party(o:Hazard){
 switch(o.evening){
   case 'scuffle':return 2
   case 'exit':return 3
   case 'tipsy':case 'tray':case 'parcel':return 1
   default:return 0
 }
}
export const openDoor=(d:number)=>1.15*ease(d,-41,-16)*(1-ease(d,4,18))
export const shutterBottom=(d:number)=>1.24+2.42*(1-ease(d,-50,-15))
// Geometry and contacts share these dimensions, including the leading
// edge of the opening door and the position of the moving bicycle.
export const reverseX=(d:number)=>7.1-5.73*ease(d,-43,-9)
export const leafAngle=(d:number)=>1.44*ease(d,-36,-10)*(1-ease(d,6,20))
export const tireX=(d:number)=>Math.max(-4.2,Math.min(4.2,d*.16))
export const bikeX=(d:number)=>.22*Math.sin(d*.079)
// The outer leaf folds clear of the cargo opening before it swings
// into the centre lane. Only its final extent reaches the runner.
export const vanSwing=(d:number)=>2.87*ease(d,-52,-12)
export const vanX=2.05
export const gateHalf=1.09
export const tables=[[4237,-1],[4449,1]] as const
export const kitchens=[[4357,1],[4377,-1],[4388,1],[4411,-1]] as const
export const wheelRepairs=[[4011,1],[4076,-1],[4138,1],[4168,-1]] as const
export function eveningX(o:Hazard,s:number,index=0){
 const d=s-o.s,phase=o.s*.37,side=o.lane||Math.sign(Math.cos(phase))||1
 const far=1-ease(d,-55,-16)
 switch(o.evening){
   case 'parcel':return side*(1.94+.23*Math.sin(d*.063))
   case 'bikeLane':return bikeX(d)
   case 'reverse':return -side*reverseX(d)
   case 'van':return -side*vanX
   case 'taxicab':return -side*2.39
   case 'exit':return -side*([0,1.94,2.77][index]+far*[4.6,3.55,3.59][index])
   case 'scuffle':return -side*(index*1.94+(.28+.23*Math.sin(phase+d*.13))*(index?-1:1))
   case 'tray':return o.lane*1.94+side*(4.15-Math.abs(o.lane)*1.94)*far
   case 'tipsy':return o.lane*1.94+.41*Math.sin(phase+.083*d)+.14*Math.sin(.163*d-phase)+.49*side*far
   default:return o.lane*1.94
 }
}
export function partyPose(o:Hazard,s:number,index:number){
 const d=s-o.s,x=eveningX(o,s,index)
 const dx=eveningX(o,s+.05,index)-eveningX(o,s-.05,index)
 const exit=o.evening==='exit',dispute=o.evening==='scuffle',tray=o.evening==='tray'
 const travel=o.evening==='parcel'?-.043*d:exit?(.57*index-.61):dispute?.24*Math.sin(d*.14+index*3):-.048*d
 const yaw=dispute?(index?1:-1)*o.lane*Math.PI/2:
   exit?o.lane*(Math.PI-.46-1.11*(1-ease(d,-30,-12))):Math.PI-Math.atan2(dx,.0048)
 const walk=dispute?.14:exit?Math.min(1,Math.abs(dx)*104):tray?1:.76
 const metres=exit?Math.abs(x)-index*1.32:dispute?travel:.048*d+(tray?2.82*(1-ease(-d,16,55)):0)
 return {x,z:o.s+travel,yaw,walk,metres}
}
export function struck(o:Hazard,s:number,x:number){
 for(let i=0;i<party(o);i++){
   const a=partyPose(o,s,i)
   if(Math.hypot(x-a.x,s-a.z)<o.width)return i
 }
 return -1
}
export function eveningContact(o:Hazard,s:number,x:number,y:number,slide:number){
 const d=s-o.s
 if(motorEvent(o))return trafficContact(o,s,x)
 if(o.evening==='reverse')return Math.abs(d)<1.2&&Math.abs(x+o.lane*reverseX(d))<2.56
 if(o.evening==='van'){
   const u=vanX+x*o.lane,a=vanSwing(d),dz=d+2.4
   return Math.abs(d)<2.57&&Math.abs(u)<1.28||
     Math.abs((u-1)*Math.sin(a)-dz*Math.cos(a))<.32&&Math.abs(-(u-1)*Math.cos(a)-dz*Math.sin(a)-.55)<.82
 }
 if(o.evening==='gate')return Math.abs(d)<1.3&&Math.abs(x)>gateHalf-.27
 if(o.evening==='doorway'){
   const a=leafAngle(d),u=3.14-x*o.lane
   return Math.abs(u*Math.cos(a)+d*Math.sin(a))<.32&&Math.abs(u*Math.sin(a)-d*Math.cos(a)-.81)<1.09
 }
 if(o.evening==='bikeLane')return Math.abs(d*1.22)<1.03&&Math.abs(x-bikeX(d))<.74
 if(o.evening==='tire')return Math.abs(d)<.48&&Math.abs(x-o.lane*tireX(d))<.62&&y<.65
 if(o.evening==='pot')return Math.abs(d)<.43&&y<.59
 if(o.evening==='wash'||o.evening==='hood')return Math.abs(d)<.43&&(!slide||y>.1)
 if(o.evening==='taxicab'){
   const side=-o.lane
   const door=openDoor(d)
   // Body and hinged door share the model's dimensions and pivot.
   const dx=2.39-x*side-.96,dz=d-.47
   return Math.abs(x-side*2.39)<1.25&&Math.abs(d)<2.54||
     Math.abs(dx*Math.cos(door)+dz*Math.sin(door))<.32&&
     Math.abs(dx*Math.sin(door)-dz*Math.cos(door)-.68)<.87
 }
 if(o.evening==='courier')return Math.abs(d)<.8&&Math.abs(x)<.74
 if(o.evening==='bins')return Math.abs(d)<.74&&Math.abs(x-o.lane*1.94)<o.width
 if(o.evening==='rail'||o.evening==='cases')return Math.abs(d)<.43&&y<.65
 if(o.evening==='shutter')return Math.abs(d)<.43&&(!slide||y>.1)
 return struck(o,s,x)>=0
}
