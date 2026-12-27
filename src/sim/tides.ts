export const tidalIndex=5
export const tidalLength=450
// A 30 m exit keeps the next junction on the 48 m district grid.
export const tideExtra=240
export const refuges=[66,216,366] as const
export const tideSpeed=12.5
export function immersion(d:number){
  const u=Math.max(0,Math.min(1,(d+42)/42,(480-d)/30))
  return u*u*(3-2*u)
}
export function tidalRise(offset:number){
  const stairs=Math.max(0,Math.min(3.6,(offset-330)*.1,(450-offset)*.1))
  for(const start of refuges){
    const d=offset-start
    if(d>=0&&d<=27)return stairs+1.8*Math.min(1,d/9,(27-d)/9)
  }
  return stairs
}
