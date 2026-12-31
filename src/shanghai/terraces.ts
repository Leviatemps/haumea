import {along,height} from './course'
import {bund} from './transfer'

// Distances refer to the route; every deck shares its host building's
// local coordinates, including the river crossing after the flight.
export const patios=[
 {s:524,side:-1,kind:'cafe',level:1.04},
 {s:612,side:1,kind:'garden',level:1.04},
 {s:678,side:-1,kind:'lounge',level:-.48},
 {s:744,side:-1,kind:'garden',level:.83},
 {s:854,side:1,kind:'cafe',level:.55},
 {s:942,side:-1,kind:'lounge',level:.16},
 {s:1076,side:1,kind:'garden',level:1.39},
 {s:1172,side:-1,kind:'cafe',level:.88},
 {s:1268,side:1,kind:'lounge',level:.48}
].map(a=>({...a,z:along(a.s),y:height+a.level,edge:a.s>bund?7.4:6.72}))
export type Patio=typeof patios[number]
export function patioAt(z:number,k:number){
 return patios.find(a=>a.z===z&&a.side===k)
}
