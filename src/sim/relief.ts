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
// A quarter circle with 3 m of flat paving at either end of a district.
// Positive x is the inside of a right turn. Angles are in radians.
export const halfTurn=21
export const turnRadius=4*halfTurn/Math.PI
export const banks=[42,56,70] as const
export type BankAngle=typeof banks[number]
export function bank(dir:number,offset:number,degrees:BankAngle=42){
  if(Math.abs(offset)>=halfTurn)return 0
  const p=Math.min(1,(halfTurn-Math.abs(offset))/(halfTurn-4))
  return -dir*(degrees*Math.PI/180)*p*p*(3-2*p)
}
