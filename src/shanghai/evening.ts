import type {Hazard} from './course'

// Keep the simulation independent of the renderer. All motion is a function
// of station, so a replay and a slow frame see exactly the same openings.
export const eveningLabels={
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
   const kind=evening==='rail'||evening==='cases'?'duct':evening==='shutter'?'beam':evening==='courier'?'scooter':'work'
   const width=kind==='beam'||kind==='duct'?3.4:evening==='bins'?1.09:evening==='tray'?.84:.74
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
 return events
}

export function party(o:Hazard){
 switch(o.evening){
   case 'scuffle':return 2
   case 'exit':return 3
   case 'tipsy':case 'tray':return 1
   default:return 0
 }
}
export const openDoor=(d:number)=>1.15*ease(d,-41,-16)*(1-ease(d,4,18))
export const shutterBottom=(d:number)=>1.24+2.42*(1-ease(d,-50,-15))
export function eveningX(o:Hazard,s:number,index=0){
 const d=s-o.s,phase=o.s*.37,side=o.lane||Math.sign(Math.cos(phase))||1
 const far=1-ease(d,-55,-16)
 switch(o.evening){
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
 const travel=exit?(.57*index-.61):dispute?.24*Math.sin(d*.14+index*3):-.048*d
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
