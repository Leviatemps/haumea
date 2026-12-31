import type {Branch,Item} from './course'

// Stations are measured along the road, independently of speed and frame rate.
export const relay={start:2560,offer:2579,last:2594,mount:2600,leave:2881,end:2900,land:2910,finish:2917}
export const jumps={
 hurdle:['Barrière','jump'],wain:['Charrette','dodge'],silks:['Oriflammes','duck'],
 sheaves:['Bottes de foin','jump'],palisade:['Palissade','dodge'],lintel:['Porte basse','duck']
} as const
export type Jump=keyof typeof jumps
export const equestrian=(kind:string):kind is Jump=>Object.hasOwn(jumps,kind)
export function clears(kind:Jump,lane:number,x:number,y:number,duck:boolean){
 switch(jumps[kind][1]){
   case 'dodge':return x*lane>1.13
   case 'duck':return duck&&y===0
   case 'jump':return y>.62
 }
}

// Only replace the movable encounters after accepting the mount. The
// standing objects and seals outside this interval keep their identities.
export function bridleway(route:Item[],seed:number){
 const road=route.filter(o=>o.s<relay.mount||o.s>=relay.land||o.kind==='seal'||o.kind==='arch'||o.s===2785)
 const side=seed%2?1:-1
 const add=(s:number,kind:Jump,lane=0,branch:Branch=0)=>road.push({s,kind,lane,branch,done:false})
 const long=!!(seed&2)
 add(2628,'hurdle')
 add(2655,'wain',side)
 for(const b of [-1,1] as const){
   add(2715,long?'sheaves':'silks',0,b)
   add(2740,b===1?'palisade':long?'silks':'hurdle',b===1?-side:0,b)
 }
 add(2832,long?'palisade':'sheaves',long?side:0)
 add(2870,'lintel')
 const markers=road.filter(o=>o.s>=2600&&o.s<=2900)
 function trail(a:number,b:number,branch:Branch){
   for(let s=a;s<b;s+=3.5){
     const close=markers.find(o=>o.branch===branch&&Math.abs(o.s-s)<3)
     if(close)continue
     const guide=markers.find(o=>o.branch===branch&&o.lane&&o.s-s<15&&o.s-s> -4)
     road.push({s,kind:'florin',lane:guide?.lane??0,branch,done:false})
   }
 }
 trail(2603,2690,0)
 for(const b of [-1,1] as const)trail(2702,2811,b)
 trail(2823,2898,0)
 return road.sort((a,b)=>a.s-b.s)
}

export function ridingCue(kind:Jump,lane:number,touch:boolean){
 const [title,type]=jumps[kind]
 if(type==='dodge')return title+' · '+(lane<0?'Gauche':'Droite')
 if(touch)return title+(type==='duck'?' · Baissez-vous':' · Sautez')
 return (type==='duck'?'↓ ':'↑ ')+title
}

// Four unequal footfalls in a gathered gallop. Keep the stance interval
// linear so a planted hoof travels backwards at the speed of the ground.
export const hoofBeats=[0,.145,.388,.545]
export const stride=7.6
export function gallop(s:number,leg:number,jump:number){
 const cycles=s/stride-hoofBeats[leg],u=cycles-Math.floor(cycles)
 const swing=Math.max(0,(u-.168)/.832)
 const lift=Math.sin(swing*Math.PI)**2
 const sweep=(.084-u+swing*swing*(3-2*swing))*stride
 const front=leg>=2
 return {advance:sweep*(1-jump)+(front?.16:-.51)*jump,
   height:lift*(front?.39:.30)*(1-jump)+(front?.61:.3)*jump,stance:u<.168&&jump===0}
}
