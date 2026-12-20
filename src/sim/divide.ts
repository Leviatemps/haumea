// Distances from the split approach. Both the scenery and the runner use
// these curves. The two roadbeds are independent until the far landing.
export type Path = -1 | 1
export const decisionEnd=30, splitEnd=240, downhillEnd=384
const ease=(t:number)=>{
  const u=Math.max(0,Math.min(1,t))
  return u*u*(3-2*u)
}
export function sideOffset(d:number,side:Path){
  const edge=Math.min(d,splitEnd-d)
  return side*(1.64*ease((edge-30)/12)+9.86*ease((edge-42)/30))
}
export function pathHeight(d:number,side:Path){
  if(d<=42||d>=198)return 0
  // The sanctuary rises above the ravine, the rope deck sags between pylons.
  if(side<0)return 4.2*ease((Math.min(d,240-d)-42)/30)
  return d<72||d>168?0:-3.15*Math.sin(Math.PI*(d-72)/96)**2
}
export function plunge(d:number,seed:number){
  // Two crests, with both ravines on the downhill side.
  if(d<=splitEnd)return 0
  if(d<255)return -3.5*ease((d-splitEnd)/15)
  if(d<294)return -3.5+15.5*ease((d-255)/39)
  if(d<315)return 12-6*ease((d-294)/21)
  return 6+(19+seed%7)*ease((d-315)/66)
}
export const breaks=[
  {at:87,width:6},{at:153,width:6},
  {at:280.5,width:9},{at:342,width:12}
] as const
export function breakWidth(d:number){
  return breaks.find(b=>b.at===d)!.width
}
export function jumpArc(width:number){
  return width>6?{seconds:1.55,rise:3.3,signal:.99}:{seconds:1.18,rise:2.35,signal:.79}
}
// Sequentially release planks under the runner and ahead at the two weak
// spans. This is measured in metres so pausing and replaying never desync.
export function boardAge(d:number,at:number,speed:number){
  const hole=breaks.find(b=>b.at<splitEnd&&Math.abs(at-b.at)<b.width/2)
  const release=hole?hole.at-17+(at-hole.at)*.85:at+1.35
  return (d-release)/speed
}
