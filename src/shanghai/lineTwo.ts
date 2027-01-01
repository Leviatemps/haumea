import {boarding,leaving} from './metroPath'

// A single odometer drives the train, people, doors and displays. The player
// cannot be trapped by a pause or by a slow frame while crossing the sill.
const ease=(n:number)=>{
 const u=Math.min(1,Math.max(0,n))
 return u*u*(3-2*u)
}
export const stop=boarding-42,closing=leaving+13,departure=closing+15
export function trainShift(s:number){
 const incoming=Math.min(1,Math.max(0,(stop-s)/74))
 const outgoing=Math.min(1,Math.max(0,(s-departure)/58))
 return 44*incoming*incoming-28*outgoing*outgoing
}
export function doorTravel(s:number){
 return ease((s-stop-1)/14)*(1-ease((s-closing)/14))
}
export function railSignal(s:number){
 if(s<stop)return 'arriving'
 if(s<stop+15)return 'opening'
 if(s<leaving-12)return 'open'
 if(s<departure)return 'closing'
 return 'departing'
}

// Pairs use separate edges of the vestibule. The person leaving has priority.
// Each waits at the edge facing along the platform after clearing the door.
export type Exchange={door:number,enter:boolean,delay:number}
export function exchangePosition(person:Exchange,s:number){
 const {door,enter,delay}=person
 const exit=door===leaving,sign=enter?1:-1
 const begin=(exit?leaving-47:stop+10)+(enter?8:0)+delay
 const u=Math.max(0,Math.min(1,(s-begin)/20)),t=ease(u)
 const z=door+(exit?1:-1)*sign*4.25
 const x=enter?2.36+2.18*t:4.54-2.18*t
 const shift=(enter?Math.min:Math.max)(0,trainShift(s))
 const turn=ease((u-.71)/.29)
 return {x,z:z+shift,yaw:sign*(Math.PI/2+turn*1.14),
   walk:4*u*(1-u),metres:2.18*t}
}

export const platformCues=[
 {s:stop-69,clip:'arrival',offset:0,duration:4.15,level:.48},
 {s:stop-66,clip:'brakes',offset:0,duration:5,level:.38},
 {s:stop-7,clip:'doors',offset:0,duration:1.55,level:.245},
 {s:stop+12,clip:'arrival',offset:4.37,duration:1.75,level:.45},
 {s:closing-10,clip:'doors',offset:0,duration:1.55,level:.265},
] as const
export function platformCueIndex(previous:number,s:number){
 if(previous>=s||s-previous>3)return -1
 return platformCues.findIndex(c=>previous<c.s&&s>=c.s)
}
