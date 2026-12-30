import type {Item,Kind} from './course'

// A signed lane always describes the way around the obstructed pair.
// A ladder or a barrow is low enough to vault as well.
export const hazards={
 rafters:['Charpente brisée','jump'],ladder:['Échelle','either'],
 scaffold:['Échafaudage','slide'],bricks:['Briques','jump'],
 jars:['Jarres','avoid'],barrow:['Étal renversé','either'],
 bucket:['Seau de chantier','avoid'],reel:['Bobine','jump']
} as const
export type Hazard=keyof typeof hazards
export const isHazard=(k:Kind):k is Hazard=>Object.hasOwn(hazards,k)
export function hazardCue(kind:Hazard,lane:number,soon:boolean){
 const [title,action]=hazards[kind]
 if(action==='slide')return soon?'↓ Glissez':'↓ '+title
 if(action==='jump')return soon?'↑ Sautez':'↑ '+title
 const side=lane<0?'← Gauche':'Droite →'
 return (soon?'':title+' · ')+side+(action==='either'?' ou ↑':'')
}

// The interception plane is shared with the animation. At contact the
// ladder lies across two lanes and the bucket is at the end of its arc.
export function clearHazard(kind:Hazard,side:number,x:number,height:number,sliding:boolean){
 if(kind==='reel'&&Math.abs(x)>1.02)return true
 if(kind==='scaffold')return sliding&&height===0
 if(hazards[kind][1]!=='jump'&&x*side>1.17)return true
 if(kind==='jars')return height>(x*side<-.95?1.64:1.4)
 if(kind==='bucket')return x*side< -1.02&&height>1.04
 return height>({rafters:.77,ladder:.74,barrow:.94,bricks:.88,reel:1.04})[kind]
}

// Replace whole stations. These are outside the shuffled festival windows
// so no static prop, pressure plate or follower can remain underneath.
const stations:Record<number,Hazard>={
 26:'rafters',129:'ladder',428:'jars',1244:'barrow',1776:'bucket',
 1917:'reel',2488:'scaffold',2832:'bucket',2943:'bricks',
 3248:'scaffold',3588:'ladder',4297:'rafters'
}
// Potential extra beats inside long approaches. Keep some streets quiet.
const pockets:[number,Hazard,Hazard][]=[
 [682,'reel','scaffold'],[996,'barrow','jars'],[1496,'reel','jars'],
 [1966,'bucket','reel'],[2507,'bricks','ladder'],[3135,'bricks','bucket'],
 [3320,'scaffold','ladder'],[3391,'bucket','bricks'],[3885,'ladder','bricks'],
 [4004,'rafters','scaffold'],[4243,'reel','ladder'],[4513,'barrow','jars'],[4655,'jars','barrow']
]
export const workZone=(s:number,before:number,after:number)=>pockets.some(([at])=>s>=at-4-before&&s<=at+4+after)
export function streetHazards(route:Item[],draw:()=>number,speedAt:(s:number)=>number){
 const obstacles=route.filter(o=>o.kind!=='florin')
 // Keep fixed landmarks first, so an earlier random event never
 // duplicates a mandatory station around the next corner.
 const repeats=(k:Hazard,s:number)=>obstacles.some(o=>o.kind===k&&Math.abs(o.s-s)<125)
 function place(o:Item,k:Hazard){
   if(!stations[o.s]&&repeats(k,o.s))return false
   o.kind=k
   const trick=hazards[k][1]
   o.lane=trick==='jump'||trick==='slide'?0:draw()<.5?-1:1
   for(const c of route){
     if(c.kind!=='florin'||c.branch!==o.branch||c.s<o.s-13||c.s>o.s+3)continue
     c.lane=o.lane
   }
   return true
 }
 for(const o of obstacles)if(!o.branch&&stations[o.s])place(o,stations[o.s])
 for(const o of obstacles){
   if(o.branch)continue
   if((o.kind==='barrels'||o.kind==='portcullis'||o.kind==='load')&&draw()<.57){
     if(o.s>=850&&o.s<980)place(o,'reel')
     else if(o.s>=1000&&o.s<1490)place(o,o.s<1320?'jars':'barrow')
     else if(o.s>=1800&&o.s<2000)place(o,'bucket')
     else if(o.s>=2100&&o.s<2470)place(o,'jars')
     else if(o.s>=3000&&o.s<3600)place(o,draw()<.5?'bricks':'scaffold')
     else if(o.s>=4500)place(o,'barrow')
   }
 }
 for(const [at,a,b] of pockets){
   if(draw()>.62+at*.00005)continue
   const seconds=at<1500?1.26:1.02
   const room=Math.max(19.2,speedAt(at)*seconds)
   let lo=at-4,hi=at+4
   for(const o of obstacles){
     const space=o.kind==='seal'?15:room
     if(o.s<at)lo=Math.max(lo,Math.ceil(o.s+space))
     else hi=Math.min(hi,Math.floor(o.s-space))
   }
   if(lo>hi)continue
   const s=lo+Math.floor(draw()*(hi-lo+1))
   const o:Item={s,kind:a,lane:0,branch:0,done:false}
   const first=draw()<.5?a:b
   if(!place(o,first)&&!place(o,first===a?b:a))continue
   obstacles.push(o)
   route=route.filter(c=>c.kind!=='florin'||Math.abs(c.s-s)>=2.9)
   route.push(o)
 }
 return route.sort((a,b)=>a.s-b.s)
}
