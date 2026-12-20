// The entry valley returns to the ordinary track before the first timed turn.
export function valley(s:number){
  if(s<12||s>132)return 0
  if(s<48)return 2.5*(1-Math.cos(Math.PI*(s-12)/36))
  if(s<90)return 1+4*Math.cos(Math.PI*(s-48)/42)
  return -1.5*(1+Math.cos(Math.PI*(s-90)/42))
}
export function winding(s:number,seed:number){
  if(s<=18||s>=132)return 0
  const p=(s-18)/114
  return (seed&4?-1:1)*6.5*Math.sin(Math.PI*p)*Math.sin(2*Math.PI*p)
}
// Crossfall is zero at both joins. Positive x is the inside of a right turn.
export function bank(dir:number,offset:number){
  if(Math.abs(offset)>=12)return 0
  const c=Math.cos(offset*Math.PI/24)
  return -.20*dir*c*c
}
