export const length=168
export const radius=length/(4*Math.PI)
export const grade=.15
export const angle=(d:number)=>Math.max(0,Math.min(length,d))/radius
export const descent=(d:number)=>Math.max(0,Math.min(length,d))*grade
