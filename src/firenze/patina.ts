import * as T from 'three'
import {paint,random} from './paint'
import {sector,type Branch} from './course'

// One plate of transparent impressions. Keep the two wheel tracks
// continuous along adjoining street panels. All other marks have margins.
const marks=['hay','sawdust','leaves','mud','rut','spill','lime','moss',
 'pool','silt','gravel','chips','oil','marble','soot','flowers'] as const
export type Mark=typeof marks[number]
type District={stone:number,plank:number,rate:number,marks:Mark[]}
export const districts:District[]=[
 {stone:0xf8ebd9,plank:0xe9d2b8,rate:.08,marks:['hay','leaves','soot','mud']},
 {stone:0xf9e6d3,plank:0xe2cbae,rate:.21,marks:['sawdust','oil','sawdust','chips','spill']},
 {stone:0xf6e6cb,plank:0xdcbf9f,rate:.23,marks:['hay','leaves','mud','hay','spill','pool']},
 {stone:0xcacdd0,plank:0xc4b099,rate:.225,marks:['silt','pool','silt','mud','oil','moss']},
 {stone:0xfff9ea,plank:0xf5dfcc,rate:.054,marks:['flowers','leaves','flowers']},
 {stone:0xdedbc9,plank:0xcab69c,rate:.121,marks:['moss','gravel','leaves','moss']},
 {stone:0xe9dfd4,plank:0xd6c6b5,rate:.19,marks:['lime','gravel','chips','lime','sawdust']},
 {stone:0xfff8f2,plank:0xe1c3a9,rate:.072,marks:['marble','lime','marble']},
 {stone:0xe1c0aa,plank:0xdcc0a5,rate:.086,marks:['chips','soot','leaves']},
 {stone:0xf7f2ef,plank:0xf1dfd1,rate:.031,marks:['marble','leaves','flowers']}
]
export type Impression={kind:Mark,dx:number,ds:number,w:number,d:number}
export function quarter(s:number,b:Branch){
 if(s>=210&&s<354)return b===1?3:2
 if(s>=354&&s<388)return 3
 return sector(s)
}
// A mixed integer seed prevents neighbouring panels from inheriting
// successively shifted copies of the same pattern.
function seed(s:number,b:Branch){
 let n=Math.imul(s*3+b,0x9e3779b1)
 n=Math.imul(n^(n>>>16),0x21f0aaad)
 return (n^(n>>>15))>>>0
}
export function impressions(s:number,b:Branch,width:number,timber:boolean){
 const k=quarter(s,b),profile=districts[k]
 const key=seed(s,b),r=random(key)
 const result:Impression[]=[]
 if(!timber&&(k===2||k===3||k===9)&&!b){
   const run=Math.floor(s/22),route=random(seed(run+9000,0))
   if(route()<(k===9?.045:.255)){
     const center=(route()-.5)*1.6,edge=Math.min(s%22,22-s%22)
     for(const side of [-1,1])result.push({kind:'rut',dx:center+side*.82,ds:0,w:.092+.099*Math.min(1,edge/5),d:2})
   }
 }
 // Competing sites yield one irregularly spaced deposit, never two
 // matching blobs opposite one another. Keep the centre of the road clear.
 if(key/4294967296>=profile.rate)return result
 for(const d of [-4,-2,2,4])if(seed(s+d,b)<key)return result
 const choices=profile.marks
 let kind=choices[Math.floor(r()*choices.length)]
 if(timber&&kind==='pool')kind='silt'
 const grains=['hay','leaves','gravel','chips','sawdust','flowers'].includes(kind)
 const w=Math.min(width*.34,(grains?.73:.45)+r()**1.5*(grains?2.08:1.55))
 const d=(grains?.75:.43)+r()*(grains?1.13:1.32)
 const reachesRiver=k===3&&['silt','moss','pool'].includes(kind)
 const side=r()<(reachesRiver?.86:.5)?1:-1
 const reach=Math.min((width-w)*.5-.14,5.25)
 const dx=side*(reach-(.06+.35*r()**1.8)*reach)
 result.push({kind,dx,ds:(r()-.5)*(2-d),w,d})
 return result
}
function drawMark(p:CanvasRenderingContext2D,k:Mark,rand:()=>number){
 const oval=(x:number,y:number,w:number,h:number,color:string,a=0)=>{
   p.beginPath();p.ellipse(x,y,w,h,a,0,Math.PI*2);p.fillStyle=color;p.fill()
 }
 if(k==='rut'){
   // Fragments of compacted earth, with a soft groove between them.
   const g=p.createLinearGradient(0,0,256,0)
   g.addColorStop(0,'#61432700');g.addColorStop(.49,'#50331f73');g.addColorStop(1,'#61432700')
   p.fillStyle=g;p.fillRect(0,0,256,256)
   for(let j=0;j<90;j++)oval(128+(rand()-.5)*142,rand()*256,rand()*12,rand()*22,'#452c1825')
   return
 }
 const light=k==='lime'||k==='marble',green=k==='moss'
 const stain=light?'#f7e6cb':green?'#536226':k==='spill'?'#854929':k==='soot'?'#39342b':
   k==='silt'?'#79664e':k==='oil'?'#423329':'#79522f'
 const scattered=['leaves','flowers','chips','hay','gravel'].includes(k)
 // A meandering deposit with uneven edges. Powder feathers out, oil
 // gathers in small beads, and debris has no dark circular backing.
 const angle=(rand()-.5)*2.7
 const span=38+rand()*55,phase=rand()*6.28,spread=5+rand()*23
 function spot(){
   const along=rand()*2-1,u=along*span
   const v=Math.sin(phase+along*3)*15+(rand()+rand()-1)*spread*(1.3-along*.65)
   return [128+u*Math.cos(angle)-v*Math.sin(angle),128+u*Math.sin(angle)+v*Math.cos(angle)]
 }
 if(!scattered){
   const liquid=k==='spill'||k==='oil'
   for(let j=0;j<32;j++){
     const [x,y]=spot(),size=(liquid?4:11)+rand()**2*(liquid?17:Math.min(39,112-span))
     const g=p.createRadialGradient(x,y,0,x,y,size)
     g.addColorStop(0,stain+(liquid?'94':'55'));g.addColorStop(1,stain+'00')
     p.fillStyle=g;p.fillRect(x-size,y-size,size*2,size*2)
   }
   for(let j=0;j<105;j++){
     const [x,y]=spot(),w=.4+rand()**3*5
     oval(x,y,w,w*(liquid?.76:.35),j%5?stain+'71':'#f3d9ac68',angle)
   }
 }
 if(k==='pool'){
   const rx=58+rand()*36,ry=29+rand()*26
   p.save();p.beginPath()
   for(let i=0;i<96;i++){
     const a=i*Math.PI/48,f=.83+.19*Math.sin(3*a+phase)+.12*Math.sin(7*a-phase)+rand()*.106
     const u=Math.cos(a)*rx*f,v=Math.sin(a)*ry*f
     p.lineTo(128+u*Math.cos(angle)-v*Math.sin(angle),128+u*Math.sin(angle)+v*Math.cos(angle))
   }
   p.closePath();p.strokeStyle='#49392d93';p.lineWidth=6;p.stroke();p.clip()
   const g=p.createLinearGradient(0,58,0,202)
   for(const [a,c] of [[0,'#452e25'],[.26,'#846648'],[.42,'#e1ba91'],[.79,'#89a5ab'],[1,'#57453c']] as const)g.addColorStop(a,c)
   p.fillStyle=g;p.fillRect(0,0,256,256)
   for(let i=0;i<22;i++){
     p.fillStyle=i%2?'#ffebc353':'#5339263b'
     p.fillRect(29+rand()*179,70+rand()*125,rand()*47,1+rand()*3)
   }
   p.restore()
 }
 const palette:Partial<Record<Mark,string[]>>={
   leaves:['#827239','#b08038','#69732c','#a55b2a'],flowers:['#fdf1dd','#d9805c','#b24740'],
   gravel:['#766151','#958473','#d4b28d'],marble:['#eedec6','#fff6e2','#bdb2ab'],
   chips:['#9f5129','#d47940','#b98769'],moss:['#79813e','#535d24','#97944b'],
   sawdust:['#e8c084','#b97c42','#f4bd6d'],hay:['#f1bf6d','#fddd95','#c58d48']
 }
 if(!palette[k])return
 const colors=palette[k]!,long=k==='hay'||k==='sawdust'
 const count=(long?60:k==='moss'?80:20)*(.36+rand()*.86)
 for(let j=0;j<count;j++){
   const [x,y]=spot(),w=long?6+rand()*21:2+rand()*7
   const h=long?.68+rand():w*.59,a=rand()*Math.PI,c=colors[j%colors.length]
   p.save();p.translate(x,y);p.rotate(a)
   oval(1,2,w,h,'#34251965')
   p.fillStyle=c
   p.beginPath();p.moveTo(-w,0);p.lineTo(.18*w,-h);p.lineTo(w,.3*h)
   p.lineTo(.49*w,h);p.lineTo(-.53*w,.69*h);p.closePath();p.fill()
   p.fillStyle='#fff3ce73';p.fillRect(-w*.8,0,w*1.42,.84)
   p.restore()
 }
}
// Measure the distance to a break in a paired wheel track, including
// the last paving panel before a fork, a gap or a change of cart line.
export function rutEdges(s:number,tracks:Set<number>){
 const joins=(t:number)=>Math.floor(s/22)===Math.floor(t/22)&&tracks.has(t)
 return [Number(joins(s-2)),Number(joins(s+2))]
}
// Four independent drawings per material in the original 1024² texture.
// Signed endpoint values identify wet patches and preserve track fades.
export function roadUV(kind:Mark,variant=0){
 const i=marks.indexOf(kind)+16*variant
 return [i%8/8,(7-(i>>3))/8,Number(kind==='pool')]
}
export function patchData(kind:Mark,s:number,x:number,tracks:Set<number>){
 const r=random(seed(Math.round(97*s+31*x),0))
 const [u,v,wet]=roadUV(kind,Math.floor(r()*4))
 const alpha=wet?-.78-r()*.18:kind==='rut'?.35+r()*.24:.48+r()*.49
 const [start,end]=kind==='rut'?rutEdges(s,tracks):[1,1]
 return [u,v,start*alpha,end*alpha]
}
export function roadMaterial(){
 const map=paint(1024,1024,p=>{
   for(let variant=0;variant<4;variant++)marks.forEach((k,i)=>{
     const [u,v]=roadUV(k,variant)
     p.save();p.translate(u*1024,(.875-v)*1024);p.scale(.5,.5)
     p.beginPath();p.rect(9,9,238,238);p.clip()
     drawMark(p,k,random(seed(2203+i+variant*16,0)));p.restore()
   })
 })
 const mat=new T.MeshLambertMaterial({map,transparent:true,opacity:.81,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 mat.onBeforeCompile=shader=>{
   shader.vertexShader='attribute vec4 patchUV; varying float wet; varying float coverage;\n'+shader.vertexShader.replace(
     '#include <uv_vertex>',`#include <uv_vertex>
     vMapUv=clamp(vMapUv,vec2(.014),vec2(.986))*.125+patchUV.xy;
     wet=step(patchUV.z,-.01);
     coverage=abs(mix(patchUV.z,patchUV.w,uv.y));`)
   shader.fragmentShader='varying float wet; varying float coverage;\n'+shader.fragmentShader.replace(
     '#include <opaque_fragment>',`diffuseColor.a*=coverage;
     if(wet>.5&&diffuseColor.a>.61){
       float glint=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
       outgoingLight=mix(outgoingLight,vec3(.92,.78,.55),.09+glint*.33);
     }
     #include <opaque_fragment>`)
 }
 return mat
}
