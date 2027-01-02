import * as T from 'three'
import {Parts,cube,flat,glow} from './geometry'
import {paint,random} from './materials'

// Vertical mullions, floor slabs, closed blinds and offices lit in groups.
// Geometry samples a different slice of the atlas for each face of a tower.
function floorplate(){
 const r=random(84101)
 return paint(1024,1024,c=>{
   const rect=(color:string,x:number,y:number,w:number,h:number)=>{
     c.fillStyle=color;c.fillRect(x,y,w,h)
   }
   rect('#0b1427',0,0,1024,1024)
   for(let j=0;j<64;j++){
     let tint='',end=0
     for(let i=0;i<64;i++){
       const x=16*i,y=16*j
       if(i>=end){
         end=i+1+Math.floor(r()*6)
         tint=r()<.55?'':r()<.46?'#ffd596':'#b0dfff'
       }
       rect(tint||'#243555',x+1,y+1,14,12)
       if(!tint){
         rect('#111c38aa',x+1,y+1,14,r()*8+4)
       }else{
         rect('#12162780',x+1,y+5,14,8)
         rect('#ffffffaa',x+4,y+2,8,1)
         rect('#16253dbc',x+2,y+7+r()*3,5+r()*7,4)
         if(r()<.28)rect('#192035c4',x,y+1,15,r()*12)
       }
       rect('#8bb9d322',x,y,1,16)
     }
   }
   for(let i=0;i<34;i++)rect(r()<.5?'#08091c56':'#619ada21',r()*1024,0,5+r()*39,1024)
 })
}
export function pudongNight(p:Parts,pool:T.Material){
 const randomize=random(65)
 const positions:number[]=[],uv:number[]=[],colours:number[]=[],indices:number[]=[]
 const tint=new T.Color()
 const lamp=(colour:number,x:number,y:number,z:number,w:number,h:number,d:number)=>{
   p.put(cube,glow,colour,x,y,z,w,h,d)
 }
 const trims=[0xf1ad64,0x6ab8f5,0xffdca1,0x76c7cb,0xdf8773]
 function tower(x:number,z:number,h:number,w:number,style:number){
   const round=style%4===0,fin=style%4===1,stepped=style%4===2,accent=trims[style%5]
   const count=round?20:8,depth=w*(round?1:.87)
   const profile=stepped?[[0,1],[.58,1],[.59,.78],[.83,.78],[.84,.61],[1,.61]]:
     round?[[0,1],[.49,.95],[.81,.82],[1,.69]]:[[0,1],[1,1]]
   const point=(n:number,y:number,scale:number)=>{
     const a=2*Math.PI*n/count
     const u=round?Math.cos(a):[1,1,.74,-.74,-1,-1,-.74,.74][n%8]
     const v=round?Math.sin(a):[-.74,.74,1,1,.74,-.74,-1,-1][n%8]
     return [x+.5*w*u*scale,y*h,z+.5*depth*v*scale]
   }
   const strip=(a:number[],b:number[],thick:number,c:number)=>{
     const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
     p.put(cube,glow,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,thick,thick,
       Math.hypot(dx,dy,dz)+.035,Math.atan2(dy,Math.hypot(dx,dz)),-Math.atan2(dx,dz))
   }
   for(let k=1;k<profile.length;k++){
     const [lo,bottom]=profile[k-1],[hi,top]=profile[k]
     for(let j=0;j<count;j++){
       const a=point(j,lo,bottom),b=point(j+1,lo,bottom),c=point(j+1,hi,top),d=point(j,hi,top)
       const ix=positions.length/3,shade=.83+.25*Math.cos(j/count*6.28+.57)
       tint.setHex(style%3===0?0xffcea5:style%3===1?0xabc8ff:0xd9ecff).multiplyScalar(shade)
       const u=Math.floor(randomize()*54)/64,v=Math.floor(randomize()*38)/64
       const width=Math.max(1,Math.round(Math.hypot(a[0]-b[0],a[2]-b[2])*1.14))/64
       const height=Math.max(1,Math.round((hi-lo)*h*.87))/64
       uv.push(u,v,u+width,v,u+width,v+height,u,v+height)
       for(const xyz of [a,b,c,d]){
         positions.push(xyz[0],xyz[1],-xyz[2]);colours.push(tint.r,tint.g,tint.b)
       }
       indices.push(ix,ix+1,ix+2,ix,ix+2,ix+3)
       if(hi===1||stepped&&top===bottom)strip(c,d,.109,accent)
       if(fin&&j%2===0||round&&j%5===0)strip(a,d,.09,accent)
       if(hi===1&&style%3===0)strip([c[0],h-.59,c[2]],[d[0],h-.59,d[2]],.063,accent)
     }
   }
   const crown=profile.at(-1)![1]*w
   p.box(0x1e2b43,x,h+.19,z,crown*.61,.53,crown*.58)
   if(fin){
     for(const side of [-1,1]){
       p.box(0x243147,x+side*w*.17,h+1.81,z,w*.14,3.8,w*.41)
       lamp(accent,x+side*w*.17,h+3.73,z,w*.146,.19,w*.42)
     }
   }
   if(h>=24){
     p.rod(0xada5a2,x,h+2.42,z,.109,4.84,.109)
     lamp(0xff3727,x,h+4.89,z,.21,.23,.21)
   }
 }
 const heights=[24,17,42,19,32,14,29,39,20,47,25,11,34,21,30]
 for(let i=0;i<heights.length;i++)tower(54+randomize()*8,-116+i*12,heights[i],8.3+randomize()*2.9,i)
 for(let i=0;i<9;i++)tower(-43+i*11,71+randomize()*3,[22,39,26,18,30,8,11,43,22][i],8+randomize()*2,17+i)
 const geometry=new T.BufferGeometry()
 for(const [key,data,size] of [['position',positions,3],['uv',uv,2],['color',colours,3]] as const)
   geometry.setAttribute(key,new T.Float32BufferAttribute(data,size))
 geometry.setIndex(indices)
 const walls=new T.MeshBasicMaterial({map:floorplate(),vertexColors:true,side:T.DoubleSide})
 p.put(geometry,walls,0xffffff,0,0,0,1,1,1)
 // Lower, continuous base along the water with pools of amber promenade light.
 for(const side of [true,false]){
   const x=side?46.5:0,z=side?-29:61
   p.box(0x313347,x,.5,z,side?3:96,1.15,side?181:3)
   lamp(0xf8a969,x,1.13,z,side?3.11:96,.087,side?181:3.11)
   for(let i=0;i<(side?32:17);i++){
     const a=side?45.4:i*5.7-47,b=side?i*5.7-118:60
     p.box(0x232940,a,1.89,b,.067,1.72,.067)
     lamp(0xffd799,a,2.77,b,.25,.34,.25)
     p.put(flat,pool,0xffa04b,a,2.79,b,1.78,1.78,1,0,side?-.97:0)
   }
 }
}
