export const tidalIndex=5
export const refuges=[15,111,207] as const
export function tidalRise(offset:number){
  for(const start of refuges){
    const d=offset-start
    if(d>=0&&d<=27)return 2.55*Math.min(1,d/9,(27-d)/9)
  }
  return 0
}
