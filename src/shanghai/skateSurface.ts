import {crossings} from './avenue'

// One plan for the visible covers, wheel contact and rolling resistance.
export const covers=[{s:560,length:2.4},{s:634,length:1.55}]
export function surface(s:number){
 for(const c of covers)if(Math.abs(s-c.s)<c.length/2)return 'metal'
 for(const c of crossings)if(Math.abs(s-c.s)<6)return 'asphalt'
 return 'stone'
}
