import type {Item} from './course'

// Five 3 m slabs. The shoulders taper for 3 m at each end.
export const neckLength=15
export const neckStart=(at:number)=>Math.ceil(at/3)*3
export const squeeze=(d:number)=>Math.max(0,Math.min(1,d/3,(neckLength-d)/3))
export const loopSqueeze=(d:number)=>Math.max(0,Math.min(1,(d-12)/9,(60-d)/9))
export function neckAt(items:readonly Item[],s:number){
  for(const item of items){
    if(item.s>s)break
    if(item.neck===undefined)continue
    const d=s-neckStart(item.s)
    if(d>=0&&d<neckLength)return item
  }
}
