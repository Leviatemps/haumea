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
 {s:bund+268,side:1,kind:'lounge',level:.48},
 {s:2040,side:-1,kind:'cafe',level:.12},
 {s:2064,side:1,kind:'lounge',level:.16},
 {s:2112,side:-1,kind:'cafe',level:.08},
 {s:2280,side:-1,kind:'garden',level:.4},
 {s:2328,side:1,kind:'garden',level:.65},
 {s:2832,side:-1,kind:'lounge',level:.14},
 {s:2880,side:1,kind:'garden',level:.26},
 {s:2952,side:-1,kind:'cafe',level:.5}
].map(a=>({...a,z:along(a.s),y:height+a.level,edge:a.s>=2000?5.65:a.s>bund?7.4:6.72}))
export type Patio=typeof patios[number]
export function patioAt(z:number,k:number){
 return patios.find(a=>a.z===z&&a.side===k)
}
