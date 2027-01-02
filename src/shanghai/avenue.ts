// Plan coordinates use positive z for progress, converted to -Z at render time.
// Each bend totals exactly a quarter turn, with short easements at either end.
import {metroY,underground,station,stationEnd} from './metroPath'
// Centre of plot 319, the garage facing the avenue.
export const garageStation=204+(311-204)*9.5/11
export const entry=stationEnd+16,liftHeight=64
// Cruise speed in km/h. The vertical trip adds no acceleration. Curves,
// rolling resistance and station approaches still slow the actual runner.
const speeds=[[0,48],[250,54],[500,61],[station,68],[entry+liftHeight,68],[1500,74],[2000,82],[2500,86],[3000,90],[3200,91],[3450,92],[3750,93],[4000,94],[4250,95],[4500,96]]
export function pace(s:number){
 for(let i=1;i<speeds.length;i++){
   const [end,high]=speeds[i]
   if(s>end)continue
   const [start,low]=speeds[i-1]
   return (low+(high-low)*Math.max(0,s-start)/(end-start))/3.6
 }
 return 96/3.6
}
export function cruise(s:number){
 const road=pace(s)
 if(s<=station||s>=stationEnd)return road
 const rail=(50+8*Math.max(0,Math.min(1,(s-station-32)/(stationEnd-station-64))))/3.6
 return road+(rail-road)*underground(s)
}
export const bends=[
 {s:128,side:1,label:'Rue des lanternes'},
 {s:322,side:-1,label:'Rue des enseignes'},
 {s:456,side:-1,label:'Galeries de Fuzhou'},
 {s:600,side:1,label:'Avenue du Bund'}
]
export const crossings=[
 {s:64,side:1,kind:'taxi'},
 {s:198,side:-1,kind:'bike'},
 {s:366,side:-1,kind:'taxi'},
 {s:523,side:1,kind:'bike'},
 {s:669,side:1,kind:'taxi'}
] as const
// Paired arcs meet the next junction at its original heading.
export const sweeps=[
 {start:4,peak:30,end:56,degrees:-15},
 {start:374,peak:398,end:422,degrees:-30},
 {start:531,peak:559,end:587,degrees:45}
]
export function curved(from:number,to:number){
 return sweeps.some(b=>from<b.end&&to>b.start)
}
export const bridge={start:72,top:85,down:101,end:114,height:4.8,steps:30}
export function bridgeY(s:number){
 const {start,top,down,end,height}=bridge
 if(s>=station)return metroY(s)
 return height*Math.max(0,Math.min(1,(s-start)/(top-start),(end-s)/(end-down)))
}
// Round the slope breaks for the lens only, never for a foot or obstacle.
export function eyeY(s:number){
 return (bridgeY(s-2)+2*bridgeY(s-1)+3*bridgeY(s)+2*bridgeY(s+1)+bridgeY(s+2))/9
}
const half=11,ease=4,step=8,end=630
const xs=new Float64Array(end*step+1),zs=new Float64Array(xs.length)
export function heading(s:number){
 let a=0
 for(const b of bends){
   const u=s-b.s+half
   if(u<=0)break
   const v=Math.min(u,2*half-u)
   const area=v<ease?v*v/(2*ease):v-ease/2
   const part=u>=2*half?1:u<=half?area/(2*half-ease):1-area/(2*half-ease)
   a+=b.side*part*Math.PI/2
 }
 for(const b of sweeps){
   if(s<=b.start)break
   if(s>=b.end)continue
   const u=(s-b.start)/(b.end-b.start)
   a+=b.degrees*Math.PI/180*Math.sin(Math.PI*u)**2
 }
 return a
}
// Anchor the last avenue at the existing lift and integrate backwards once.
zs[end*step]=end
for(let i=end*step-1;i>=0;i--){
 const a=heading((i+.5)/step)
 xs[i]=xs[i+1]-Math.sin(a)/step
 zs[i]=zs[i+1]-Math.cos(a)/step
}
// A skywalk bypasses the plant room. Four tangent quarter-circles
// rejoin the original axis before the crane, leaving a flat landing.
export const skyStart=entry+322, radius=15, landing=8, skyEnd=skyStart+4*radius+landing
function skyFrame(s:number,side=0){
 const d=s-skyStart,half=2*radius
 const back=d>half+landing
 const u=back?skyEnd-s:Math.min(d,half)
 const reverse=u>radius
 const t=(reverse?half-u:u)/radius*(Math.PI/2)
 const x=radius*(1-Math.cos(t)),z=radius*Math.sin(t)
 const forward=reverse?half-z:z
 const a=back?-t:t
 return {x:(reverse?half-x:x)+side*Math.cos(t),
   z:(back?skyEnd-forward:d>half?s:skyStart+forward)-side*Math.sin(a),a}
}
// Pudong uses arc length, including the Dragon bridge. The rendering cells
// and gameplay stay indexed by station, even where world Z advances slowly.
export const eastStart=1700+420-liftHeight,bowStart=eastStart+700,bowEnd=bowStart+160
const headings=[
 [1700,0],[1708,0],[1738,35],[1752,35],[1772,45],[1782,45],
 [1818,-45],[1828,-45],[1848,-35],[1862,-35],[1892,0],
 [1900,0],[1920,12],[1940,0],[1960,-12],[1980,0],
 [2024,0],[2048,45],[2072,0],[2096,-45],[2120,0],
 // Constant heading through the cable span, S return through the glasshouse.
 [2140,0],[2156,9],[2244,9],[2260,0],[2284,-24],[2300,-24],[2324,0],
 [2340,9],[2350,0],[2362,0],[2372,-9],[2388,0],
 [2560,0],[2578,-45],[2608,45],[2638,-45],[2656,0],
 [2800,0],[2840,32],[2890,0],[2940,-32],[2980,0],[3000,0],
 [3015,0],[3065,-18],[3115,18],[3155,0],
 [3210,0],[3250,14],[3290,0],[3330,-14],[3370,0],[3450,0],
 [3478,0],[3506,17],[3534,0],[3560,0],[3595,-26],[3630,0],
 [3652,0],[3694,37],[3742,-34],[3780,0],[3802,0],[3842,-20],
 [3880,0],[3910,0],[3950,30],[3985,0],[4000,0],[4036,0],[4061,-45],[4097,45],[4133,-45],[4162,0],
 [4200,0],[4232,26],[4265,-14],[4297,0],[4328,0],[4362,-19],[4392,0],
 [4424,0],[4452,29],[4480,0],[4500,0]
]
const count=(headings[headings.length-1][0]-1700)*step
const eastX=new Float64Array(count+1),eastZ=new Float64Array(count+1),eastAngle=new Float64Array(count+1)
eastZ[0]=eastStart
for(let i=1,j=1;i<=count;i++){
 const s=1700+i/step
 while(s>headings[j][0])j++
 const [a,from]=headings[j-1],[b,to]=headings[j],t=(s-a)/(b-a)
 let angle=(from+(to-from)*t*t*(3-2*t))*Math.PI/180
 if(s>2400&&s<2560){
   const f=Math.PI*(s-2400)/160
   angle=Math.asin(78*Math.PI/160*Math.sin(f)**2*Math.cos(f))
 }
 eastAngle[i]=angle
 const mid=(angle+eastAngle[i-1])*.5
 eastX[i]=eastX[i-1]+Math.sin(mid)/step
 eastZ[i]=eastZ[i-1]+Math.cos(mid)/step
}
// Inward camber at the three reversals. Fade to flat on the approach slabs.
export function bankAt(s:number){
 if(s<=bowStart||s>=bowEnd)return 0
 const t=Math.PI*(s-bowStart)/160
 return -.072*Math.sin(t)*(2-3*Math.sin(t)**2)
}
function eastFrame(s:number,side:number){
 const d=(s-eastStart)*step,i=Math.min(count-1,Math.floor(d)),u=Math.min(1,d-i)
 const a=eastAngle[i]+(eastAngle[i+1]-eastAngle[i])*u
 const x=eastX[i]+(eastX[i+1]-eastX[i])*u,z=eastZ[i]+(eastZ[i+1]-eastZ[i])*u
 return {x:x+side*Math.cos(a),z:z-side*Math.sin(a)+Math.max(0,d-count)/step,a}
}
export function at(s:number,side=0){
 if(s>=eastStart)return eastFrame(s,side)
 if(s>skyStart&&s<skyEnd)return skyFrame(s,side)
 if(s>=end)return {x:side,z:s,a:0}
 if(s<=0)return {x:side+xs[0],z:zs[0]+s,a:0}
 const v=s*step,i=Math.floor(v),t=v-i,a=heading(s)
 return {x:xs[i]+(xs[i+1]-xs[i])*t+side*Math.cos(a),
   z:zs[i]+(zs[i+1]-zs[i])*t-side*Math.sin(a),a}
}
export const corners=bends.map(b=>{
 const start=b.s-half,stop=b.s+half,p=at(start),q=at(stop)
 const radius=(q.z-p.z)*Math.cos(p.a)+(q.x-p.x)*Math.sin(p.a)
 return {...b,start,stop,radius,x:p.x+Math.sin(p.a)*radius,z:p.z+Math.cos(p.a)*radius,a:p.a}
})
// Retail blocks between plazas and crossings.
export const streets=[[-18,58],[70,117],[139,192],[204,311],[333,360],[372,445],[467,517],[529,589],[611,663],[675,station]] as const
// Assign the pavement to its own 52 m render cell, even on long boulevards.
export const cellSize=52
export function slabs(from:number,to:number){
 const result=[]
 while(from<to){
   const stop=Math.min(to,(Math.floor(from/cellSize)+1)*cellSize)
   result.push({mid:(from+stop)/2,depth:stop-from})
   from=stop
 }
 return result
}
export function visibleBlock(index:number,s:number){
 const d=index*cellSize-s
 return d<202&&d> -91
}
export function turnSpeed(s:number){
 // The quarter circles are longer than their projection on the avenue.
 // Brake on approach, release gradually on the far straight.
 const edge=Math.min(s-liftHeight-skyStart,skyEnd+liftHeight-s)
 if(edge> -5)return 1-.39*(.5+.5*Math.sin(Math.PI*Math.min(5,edge)/10))
 for(const b of bends){
   const d=Math.abs(b.s-s)
   if(d<20)return 1-.23*(1+Math.cos(Math.PI*d/20))*.5
 }
 return 1
}
export const pedestrianGreen=-18
export function crossingPhase(delta:number){
 return delta< -25?'stop':delta<pedestrianGreen?'wait':delta<4?'walk':'stop'
}
// Each sidewalk has its own signal. Keep the taxi's side red until
// the turn has cleared it. The opposite curb gets the protected interval.
export function walkSignal(delta:number,side:number,blocked:number){
 return side!==blocked&&crossingPhase(delta)==='walk'
}
export function crossingX(kind:string,side:number,delta:number){
 // The taxi brakes part way into the outer lane, then departs behind the runner.
 // The delivery cyclist coasts into one lane. Both leave the centre open.
 const taxi=kind==='taxi',speed=taxi?.72:.56
 const left=Math.max(0,-delta-4),ramp=taxi?14:7
 const approach=speed*(left<ramp?.5*left*left/ramp:left-ramp*.5)
 const restart=Math.max(0,delta-4)
 return side*((taxi?3.26:1.98)+approach-restart*restart*(taxi?.025:.014))
}
