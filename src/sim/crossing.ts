// Longitudinal coordinates are local to the 96 m clearing. The player,
// rewards and suspension points all sample these same two curves.
export type Crossing = 'fork'|'swing'
export type Ride = 'zip'|'vine'
export const chooseUntil=9, bridgeBreak=48
export const launch=(ride:Ride)=>ride==='zip'?12:32
export const catchUntil=(ride:Ride)=>launch(ride)+3
export const latch=(ride:Ride)=>launch(ride)+6
export const handHeight=1.98
export const vineRadius=25, vinePivot=vineRadius+2.32
export const spanEnd=(ride:Ride)=>ride==='zip'?85:58
export const landing=(ride:Ride)=>ride==='zip'?89:67
export function suspension(ride:Ride,d:number){
  if(ride==='zip'){
    const u=(d-latch(ride))/(spanEnd(ride)-latch(ride))
    return 2.25-1.66*u-.58*u*(1-u)
  }
  return vinePivot-handHeight-Math.sqrt(vineRadius**2-(d-48)**2)
}
export function rideHeight(ride:Ride,d:number,from=launch(ride)){
  const end=spanEnd(ride)
  if(d<latch(ride)){
    const t=Math.max(0,(d-from)/(latch(ride)-from))
    return suspension(ride,latch(ride))*t*(2-t)
  }
  if(d<=end)return suspension(ride,d)
  const t=Math.min(1,(d-end)/(landing(ride)-end))
  // Ease out of the swing and soften the final descent into the landing pose.
  return suspension(ride,end)*(1-t*t*(3-2*t))+1.55*t*(1-t)
}
