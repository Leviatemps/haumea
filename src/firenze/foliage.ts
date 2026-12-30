import * as T from 'three'
import {random} from './paint'
import {sprays} from './sprays'

export function foliage(mobile:boolean){
 const geo=sprays('broad',mobile),olive=sprays('olive',mobile),cypress=sprays('cypress',mobile)
 const distant=new Map<T.BufferGeometry,T.BufferGeometry>([
   [geo,sprays('broad',mobile,true)],[olive,sprays('olive',mobile,true)],[cypress,sprays('cypress',mobile,true)]
 ])
 const clock={value:0}
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,alphaTest:.32})
 material.onBeforeCompile=shader=>{
   shader.uniforms.breezeTime=clock
   shader.vertexShader='uniform float breezeTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vec3 planted=(instanceMatrix*vec4(position,1.)).xyz;
     float phase=planted.x*.53+planted.z*.36+breezeTime*1.14;
     float tip=fract(uv.y*2.);
     float reach=tip*(.4+max(0.,position.y));
     transformed.x+=reach*(.032*sin(phase)+.013*sin(phase*2.7+planted.y*3.));
     transformed.z+=reach*.021*cos(phase*.79+planted.x*1.9);
   `)
   // Use the same outward normals on both sides of each leafy spray.
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
     #include <normal_fragment_begin>
     normal *= faceDirection;
   `)
 }
 return {geo,olive,cypress,distant,material,clock}
}

type Plant=(x:number,y:number,s:number,w:number,h:number,d:number,tint:number,angle?:number)=>void
type Branch=(x:number,y:number,s:number,w:number,h:number,d:number,tint:number,tex?:number,rx?:number,ry?:number,rz?:number)=>void
export function nursery(bough:Plant,fruit:Plant,branch:Branch,olive:Plant=bough){
 function vine(x:number,y:number,s:number,span:number,side:number,bloom:boolean){
   const r=random(Math.floor(671*s+116*x))
   const phases=r()*6
   for(let i=0;i<span/.52;i++){
     const z=s-span*.5+.26+i*.52
     const u=x-side*(.07+r()*.16),a=y-.12*r()
     const length=.32+1.23*r()**2+.32*Math.sin(phases+i*.91)
     bough(u,a,z,.75,.66,.97,i%3?0x718033:0x49672e,r()*6)
     for(let j=0;j<length;j+=.41){
       const w=.54-.27*j/length
       bough(u-side*.073,a-j-.22,z+.075*Math.sin(5*j),w,.75,w,r()>.6?0x85923a:0x506721,r()*6)
     }
     if(bloom&&r()<.64){
       const n=7+Math.floor(r()*9)
       for(let j=0;j<n;j++){
         const w=.144*(1-.65*j/n),phase=j*2.39
         const tint=[0xa375be,0xcb9dda,0x9664a9,0xdfbce5][(i+j)%4]
         fruit(u-side*(.303+.47*w*Math.cos(phase)),a-.14-j*.049,z+.083+.59*w*Math.sin(phase),w,w*1.3,w,tint)
       }
     }
   }
 }
 function tree(x:number,y:number,s:number,height:number,lemon:boolean){
   const r=random(Math.floor(9871*s+x*625))
   const bark=lemon?0x876846:0x8c816d
   const leaves=lemon?bough:olive
   const palette=lemon?[0x6d913d,0x849e40,0x9bb346]:[0x91aa78,0xb7bf8a,0x94a76d]
   // Normalised local coordinates make every fork start on its parent.
   type Point=[number,number,number]
   function grow(from:Point,a:number,run:number,rise:number,width:number):Point{
     const dx=Math.cos(a)*run,dz=Math.sin(a)*run
     const [u,v,w]=from
     branch(x+height*(u+dx*.5),y+height*(v+rise*.5),s+height*(w+dz*.5),
       width*height,Math.hypot(run,rise)*height*1.09,width*height,bark,18,0,a,-Math.atan2(run,rise))
     return [u+dx,v+rise,w+dz]
   }
   const turn=r()*6.28
   const foot=grow([0,0,0],turn,.027+r()*.041,.146,lemon?.099:.131)
   const fork=grow(foot,turn+2.6,.028+r()*.042,.14+.089*r(),lemon?.068:.092)
   const n=4+Math.floor(r()*3)
   for(let j=0;j<n;j++){
     const a=turn+j*6.28/n+.44*r(),high=j===n-1
     const joint=grow(fork,a,high?.034:.115+.087*r(),high?.32:.12+.155*r(),.039+.016*r())
     const sprigs=2+Math.floor(r()*2)
     for(let i=0;i<sprigs;i++){
       const angle=a+(i-1)*1.32+r()*.52
       const [u,v,w]=grow(joint,angle,.081+.095*r(),.065+.13*r(),.019+.013*r())
       const size=height*(lemon?.34+.164*r():.4+.176*r())
       const cx=x+u*height,cy=y+v*height,cz=s+w*height
       const h=size*(lemon?.86:.59)
       leaves(cx,cy,cz,size,h,size*.89,palette[Math.floor(3*r())],angle)
       const end=angle+.67+r()
       leaves(cx+size*.22*Math.cos(end),cy+h*(.12+r()*.26),cz+size*.22*Math.sin(end),
         size*.73,h*.78,size*.68,palette[1],end)
       if(lemon&&r()<.59){
         const len=.077+.038*r()
         fruit(cx+size*.15*Math.cos(angle),cy-h*.251,cz+size*.15*Math.sin(angle),len,len*1.34,len,r()<.5?0xffcc34:0xedd54b)
       }
     }
   }
 }
 return {vine,tree}
}
