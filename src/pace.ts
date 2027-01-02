// Travelled metres and cruise speed (km/h). Shanghai's plateau spans
// the station and the lift. The same distance curve drives all worlds.
export const startKmh=48,limitKmh=96
const milestones=[
 [0,startKmh],[250,54],[500,61],[700,68],[1180,68],[1500,74],[2000,82],
 [2500,86],[3000,90],[3200,91],[3450,92],[3750,93],[4000,94],[4250,95],[4500,limitKmh]
] as const
export function cruiseKmh(distance:number){
 for(let i=1;i<milestones.length;i++){
   const [end,high]=milestones[i]
   if(distance>end)continue
   const [start,low]=milestones[i-1]
   return low+(high-low)*Math.max(0,distance-start)/(end-start)
 }
 return limitKmh
}
export const pace=(distance:number)=>cruiseKmh(distance)/3.6
