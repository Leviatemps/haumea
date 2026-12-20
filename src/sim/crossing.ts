// Longitudinal coordinates are local to the 48 m clearing. The player,
// rewards and suspension points all sample these same two curves.
export type Crossing = 'fork'|'swing'
export type Ride = 'zip'|'vine'
export const chooseUntil=9, launch=12, catchUntil=15, latch=18
export const handHeight=1.98
export const vinePivot=12.32
export const spanEnd=(ride:Ride)=>ride==='zip'?37:30
export const landing=(ride:Ride)=>ride==='zip'?41:36
export function suspension(ride:Ride,d:number){
  if(ride==='zip'){
    const u=(d-latch)/19
    return 2.25-1.66*u-.58*u*(1-u)
  }
  return vinePivot-handHeight-Math.sqrt(100-(d-24)**2)
}
export function rideHeight(ride:Ride,d:number,from=launch){
  const end=spanEnd(ride)
  if(d<latch){
    const t=Math.max(0,(d-from)/(latch-from))
    return suspension(ride,latch)*t*(2-t)
  }
  if(d<=end)return suspension(ride,d)
  const t=Math.min(1,(d-end)/(landing(ride)-end))
  // Ease out of the swing and soften the final descent into the landing pose.
  return suspension(ride,end)*(1-t*t*(3-2*t))+1.55*t*(1-t)
}
