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
 {stone:0xf8ebd9,plank:0xe9d2b8,rate:.47,marks:['hay','leaves','soot','mud']},
 {stone:0xf9e6d3,plank:0xe2cbae,rate:.71,marks:['sawdust','oil','sawdust','chips','spill']},
 {stone:0xf6e6cb,plank:0xdcbf9f,rate:.76,marks:['hay','leaves','mud','hay','spill','pool']},
 {stone:0xcacdd0,plank:0xc4b099,rate:.69,marks:['silt','pool','silt','mud','oil','moss']},
 {stone:0xfff9ea,plank:0xf5dfcc,rate:.26,marks:['flowers','leaves','flowers']},
 {stone:0xdedbc9,plank:0xcab69c,rate:.52,marks:['moss','gravel','leaves','moss']},
 {stone:0xe9dfd4,plank:0xd6c6b5,rate:.79,marks:['lime','gravel','chips','lime','sawdust']},
 {stone:0xfff8f2,plank:0xe1c3a9,rate:.35,marks:['marble','lime','marble']},
 {stone:0xe1c0aa,plank:0xdcc0a5,rate:.43,marks:['chips','soot','leaves']},
 {stone:0xf7f2ef,plank:0xf1dfd1,rate:.16,marks:['marble','leaves','flowers']}
]
export type Impression={kind:Mark,dx:number,ds:number,w:number,d:number}
export function quarter(s:number,b:Branch){
 if(s>=210&&s<354)return b===1?3:2
 if(s>=354&&s<388)return 3
 return sector(s)
}
// Offsets are measured in the tangent frame of one 2 m deck panel.
// Use a private seed per panel so changing one street never moves another.
export function impressions(s:number,b:Branch,width:number,timber:boolean){
 const k=quarter(s,b),profile=districts[k]
 const r=random(Math.imul(1777+s*11+b,0x45723d9))
 const result:Impression[]=[]
 if(!timber&&(k===2||k===3||k===9)&&!b){
   const run=Math.floor(s/22),route=random(Math.imul(run,0xa9d2c53))
   if(route()<(k===9?.22:.68)){
     const center=(route()-.5)*1.6,edge=Math.min(s%22,22-s%22)
     for(const side of [-1,1])result.push({kind:'rut',dx:center+side*.82,ds:0,w:.14+.2*Math.min(1,edge/5),d:2})
   }
 }
 if(r()>profile.rate)return result
 const sides=r()<.17?2:1,sign=r()<.5?1:-1
 for(let i=0;i<sides;i++){
   const choices=profile.marks
   let kind=choices[Math.floor(r()*choices.length)]
   if(timber&&kind==='pool')kind='silt'
   const w=Math.min(width*.41,1.3+r()*2.38)
   const d=1.1+r()*.88
   const reach=Math.min((width-w)*.5-.08,4.2)
   let dx=reach*(.62+r()*.38)
   if(!i&&r()<.21)dx*=.29
   result.push({kind,dx:(i?-sign:sign)*dx,ds:(r()-.5)*(2-d),w,d})
 }
 return result
}
function drawMark(p:CanvasRenderingContext2D,k:Mark,rand:()=>number){
 const oval=(x:number,y:number,w:number,h:number,color:string,a=0)=>{
   p.beginPath();p.ellipse(x,y,w,h,a,0,Math.PI*2);p.fillStyle=color;p.fill()
 }
 if(k==='rut'){
   for(let j=0;j<130;j++){
     const x=128+(rand()-.5)*123
     p.fillStyle=j%3?'#532b1208':'#371b110a'
     p.fillRect(x,0,rand()*17,256)
     p.fillStyle='#45231423';p.fillRect(x,rand()*246,2+rand()*12,7+rand()*48)
   }
   for(let j=0;j<78;j++)oval(128+(rand()-.5)*184,rand()*256,rand()*6,rand()*5,'#4e291c6a')
   return
 }
 const light=k==='lime'||k==='marble',green=k==='moss',wet=['pool','silt','oil','spill'].includes(k)
 const stain=light?'#f7e6cb':green?'#536226':k==='spill'?'#772b26':k==='soot'?'#201c18':wet?'#402d23':'#603b1d'
 const dense=green||wet||k==='mud'||light
 for(let j=0;j<36;j++){
   const x=63+rand()*130,y=75+rand()*106,size=19+rand()*38
   const g=p.createRadialGradient(x,y,0,x,y,size)
   g.addColorStop(0,stain+(dense?'64':'24'));g.addColorStop(1,stain+'00')
   p.fillStyle=g;p.fillRect(x-size,y-size,size*2,size*2)
 }
 for(let j=0;j<360;j++){
   const x=22+rand()*212,y=33+rand()*190,w=rand()**3*5
   oval(x,y,w,w*.69,j%4?stain+'65':'#f3d9ac77',rand()*3)
 }
 if(k==='pool'){
   // An irregular wet lip, dark masonry reflected near the banks, sky
   // along the centre. The highlight is view dependent in the material.
   p.save();p.beginPath()
   for(let i=0;i<96;i++){
     const a=i*Math.PI/48,f=.83+.19*Math.sin(5*a)+.11*Math.sin(9*a)+rand()*.106
     p.lineTo(128+Math.cos(a)*84*f,128+Math.sin(a)*67*f)
   }
   p.closePath();p.strokeStyle='#372622ab';p.lineWidth=7;p.stroke();p.clip()
   const g=p.createLinearGradient(0,49,0,204)
   for(const [a,c] of [[0,'#452e25'],[.26,'#846648'],[.42,'#ebc495'],[.79,'#89a5ab'],[1,'#57453c']] as const)g.addColorStop(a,c)
   p.fillStyle=g;p.fillRect(0,0,256,256)
   for(let i=0;i<46;i++){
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
 for(let j=0;j<(long?85:k==='moss'?140:22);j++){
   const x=41+rand()*174,y=45+rand()*162,w=long?6+rand()*22:2+rand()*7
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
export function roadMaterial(){
 const map=paint(1024,1024,p=>marks.forEach((k,i)=>{
   p.save();p.translate((i%4)*256,(i>>2)*256)
   p.beginPath();p.rect(0,0,256,256);p.clip()
   drawMark(p,k,random(2203+i*831));p.restore()
 }))
 const mat=new T.MeshLambertMaterial({map,transparent:true,opacity:.81,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 mat.onBeforeCompile=shader=>{
   shader.vertexShader='attribute vec4 patchUV; varying float wet; varying float coverage;\n'+shader.vertexShader.replace(
     '#include <uv_vertex>',`#include <uv_vertex>
     vMapUv=clamp(vMapUv,vec2(.014),vec2(.986))*.25+patchUV.xy;
     wet=step(1.5,patchUV.z);
     coverage=min(1.,mix(patchUV.z,patchUV.w,uv.y));`)
   shader.fragmentShader='varying float wet; varying float coverage;\n'+shader.fragmentShader.replace(
     '#include <opaque_fragment>',`diffuseColor.a*=smoothstep(0.,1.,coverage);
     if(wet>.5&&diffuseColor.a>.76){
       float glint=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
       outgoingLight=mix(outgoingLight,vec3(.92,.78,.55),.14+glint*.56);
     }
     #include <opaque_fragment>`)
 }
 return mat
}
export function roadUV(kind:Mark){
 const i=marks.indexOf(kind)
 return [i%4*.25,(3-(i>>2))*.25,Number(kind==='pool')]
}
