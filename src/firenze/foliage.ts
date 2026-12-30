import * as T from 'three'
import {random} from './paint'

// One shared crown of folded leaves. The stems, fruit and pots stay rigid;
// only the outer leaves receive the breeze, evaluated on the GPU.
export function foliage(mobile:boolean){
 const r=random(7284)
 const pos:number[]=[],colors:number[]=[],indices:number[]=[]
 const v=(p:T.Vector3,c:number)=>{
   pos.push(p.x,p.y,p.z);colors.push(c,c,c*.91)
 }
 const count=mobile?23:43
 for(let i=0;i<count;i++){
   const a=i*2.39996,y=2*(i+.5)/count-1,h=Math.sqrt(1-y*y)
   const n=new T.Vector3(h*Math.sin(a),y,h*Math.cos(a))
   const tangent=new T.Vector3(Math.cos(a),0,-Math.sin(a))
   const across=new T.Vector3().crossVectors(n,tangent)
   const u=n.clone().multiplyScalar(.29+.086*r())
   const axis=tangent.clone().multiplyScalar(.19+.08*r()).addScaledVector(across,(r()-.5)*.24)
   const side=axis.clone().cross(n).multiplyScalar(.44+r()*.29)
   const base=pos.length/3,shade=.62+.18*y+.33*r()
   v(u.clone().sub(axis),shade*.62)
   v(u.clone().add(side),shade)
   v(u.clone().add(axis).addScaledVector(n,.088),shade*1.22)
   v(u.clone().sub(side),shade*.82)
   v(u.clone().addScaledVector(n,.07),shade*1.08)
   for(let j=0;j<4;j++)indices.push(base+j,base+4,base+(j+1)%4)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices)
 geo.computeVertexNormals()
 const clock={value:0}
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 material.onBeforeCompile=shader=>{
   shader.uniforms.breezeTime=clock
   shader.vertexShader='uniform float breezeTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float phase=instanceMatrix[3].x*.7+instanceMatrix[3].z*.48+breezeTime*1.46;
     float reach=position.y+.54;
     transformed.x+=reach*(.041*sin(phase)+.013*sin(phase*2.8+position.z*7.));
     transformed.z+=reach*.022*cos(phase*.83+position.x*5.);
   `)
 }
 return {geo,material,clock}
}

type Plant=(x:number,y:number,s:number,w:number,h:number,d:number,tint:number,angle?:number)=>void
type Branch=(x:number,y:number,s:number,w:number,h:number,d:number,tint:number,tex?:number,rx?:number,ry?:number,rz?:number)=>void
export function nursery(bough:Plant,fruit:Plant,branch:Branch){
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
   const bark=lemon?0x695032:0x796246
   const h=height*.55,lean=(r()-.5)*.34
   branch(x-lean*h*.5,y+h*.48,s,.061*height,h*1.07,.059*height,bark,3,0,0,lean)
   branch(x-lean*h*.125,y+h*.125,s,.074*height,h*.27,.072*height,bark,3,0,0,lean)
   for(let j=0;j<5;j++){
     const a=j*2.4+r()*.55,spread=.58+r()*.45,len=height*(.26+.18*r())
     const dx=-Math.sin(spread)*Math.cos(a)*len,dz=-Math.sin(spread)*Math.sin(a)*len
     const dy=Math.cos(spread)*len,base=h*(.68+.061*j)
     const u=x-lean*base
     branch(u+dx/2,y+base+dy/2,s+dz/2,height*.038,len*1.09,height*.037,bark,3,0,a,spread)
     const cx=u+dx,cy=y+base+dy,cz=s+dz
     const size=height*(lemon?.52:.62)
     const color=lemon?[0x657d21,0x405e20,0x8c9b32]:[0x8b9660,0x627947,0x85905e]
     bough(cx,cy,cz,size,size*(lemon?.95:.63),size,color[j%3],a)
     for(let l=0;l<3;l++){
       const angle=a+l*2.05,ox=cx+size*.28*Math.cos(angle),oz=cz+size*.28*Math.sin(angle)
       bough(ox,cy+.13*size,oz,size*.69,size*(lemon?.72:.48),size*.69,color[(j+l+1)%3],angle)
       if(lemon&&r()<.75){
         const len=.127+.043*r()
         fruit(ox,cy-size*(.21+.13*r()),oz,len,len*1.39,len,0xffcf31)
       }
     }
   }
 }
 return {vine,tree}
}
