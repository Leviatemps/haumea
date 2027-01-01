import {along,height,exit} from './course'
import {bund} from './transfer'

// Distances refer to the route; every deck shares its host building's
// local coordinates, including the river crossing after the flight.
export const patios=[
 {s:exit+44,side:-1,kind:'cafe',level:1.04},
 {s:exit+132,side:1,kind:'garden',level:1.04},
 {s:exit+198,side:-1,kind:'lounge',level:-.48},
 {s:exit+264,side:-1,kind:'garden',level:.83},
 {s:exit+374,side:-1,kind:'cafe',level:.55},
 {s:exit+462,side:-1,kind:'lounge',level:.16},
 {s:bund+76,side:1,kind:'garden',level:1.39},
 {s:bund+172,side:-1,kind:'cafe',level:.88},
 {s:bund+268,side:1,kind:'lounge',level:.48}
].map(a=>({...a,z:along(a.s),y:height+a.level,edge:a.s>bund?7.4:6.72}))
export type Patio=typeof patios[number]
export function patioAt(z:number,k:number){
 return patios.find(a=>a.z===z&&a.side===k)
}
