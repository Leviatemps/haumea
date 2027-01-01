import * as T from 'three'
import {at} from './avenue'
import {Parts,cube,flat,glow,matte} from './geometry'
import {type Patio} from './terraces'

const dark=0x293d4b,cream=0xffecd0,cedar=0xab6742,copper=0xc58b5b
const canopy=new T.CylinderGeometry(.13,1.66,.47,10,1,false)
const planter=new T.CylinderGeometry(.48,.34,.73,10)
const guard=new T.MeshPhongMaterial({transparent:true,opacity:.27,depthWrite:false,color:0x9dcad3,shininess:63})
const bronze=0x906448
// Draw the short return walls, structural brackets and rails in the same
// batch as the rest of the building. Only the people move each frame.
export function terrace(p:Parts,a:Patio,tree:T.Material){
 const {side:k,y,z,edge}=a
 const x=(d:number)=>k*(edge+d)
 p.box(dark,x(3.21),y-.345,z,6.53,.61,16.46)
 p.box(a.kind==='garden'?0xd3cbb6:cedar,x(3.21),y-.064,z,6.45,.128,16.36)
 p.box(copper,x(0),y-.125,z,.15,.28,16.5)
 p.put(cube,glow,0xffdb94,x(-.065),y-.37,z,.028,.052,16.18)
 for(const j of [-1,1]){
   p.put(cube,guard,0xffffff,x(3.17),y+.51,z+j*8.15,6.43,1.02,.055)
   p.box(cream,x(3.17),y+1.04,z+j*8.15,6.46,.06,.17)
   for(const d of [1.12,3,4.87])p.box(dark,x(d),y+.5,z+j*8.15,.064,1,.08)
   p.box(dark,x(3.8),y-2.04,z+j*5.86,6.16,.33,.32,0,0,-k*.519)
   p.box(bronze,x(3.73),y+.35,z+j*6.92,4.39,.7,1.18)
   p.box(0x536e39,x(3.73),y+.76,z+j*6.92,4.24,.15,1.06)
   const size=j===1?4.5:3.88
   p.put(flat,tree,0xfff0d7,x(3.69),y+.63+size*.5,z+j*6.92,size*.86,size,1,0,.26*k)
   p.put(flat,tree,0xf5ebca,x(3.69),y+.63+size*.5,z+j*6.92,size*.78,size,1,0,1.51)
 }
 p.put(cube,guard,0xffffff,x(.075),y+.55,z,.04,1.09,16.21)
 p.box(dark,x(.075),y+1.11,z,.067,.067,16.4)
 for(let j=-4;j<=4;j++)p.box(dark,x(.075),y+.54,z+2*j,.046,1.1,.053)
 // Glazed door and projecting weather canopy.
 p.box(dark,x(5.96),y+1.57,z,.54,3.14,3.37)
 for(const j of [-1,1]){
   p.box(0x567985,x(5.68),y+1.46,z+.76*j,.09,2.88,1.45)
   p.rod(cream,x(5.6),y+1.21,z+.18*j,.037,.66,.037)
 }
 p.box(dark,x(5.21),y+3.28,z,2.31,.18,4.9)
 p.put(cube,glow,cream,x(4.35),y+3.178,z,.077,.03,4.48)
 if(a.kind==='cafe'){
   for(const j of [-1,1]){
     const u=x(3.48),v=z+j*3.43
     p.rod(dark,u,y+1.35,v,.078,2.7,.078)
     p.put(canopy,matte,j===1?0xdd7642:cream,u,y+2.67,v,1,1,1)
     p.rod(dark,u,y+2.94,v,.104,.09,.104)
     p.rod(cream,u,y+.84,v,1.47,.085,1.47)
     p.rod(dark,u,y+.052,v,.72,.104,.72)
     for(const side of [-1,1]){
       p.box(dark,u,y+.277,v+1.01*side,.42,.55,.44)
       p.box(0xd49b68,u,y+.755,v+1.268*side,.51,.51,.089)
       p.rod(cream,u+.32*side,y+.946,v+.34*side,.105,.15,.105)
     }
   }
 }else if(a.kind==='lounge'){
   for(const j of [-1,1]){
     p.box(0x3e6463,x(3.63),y+.29,z+j*3.18,1.1,.58,3.63)
     p.box(0x224241,x(4.1),y+.75,z+j*3.18,.27,.54,3.63)
     for(let i=-1;i<=1;i++)p.box(cream,x(3.88),y+.777,z+j*3.18+i*1.14,.28,.45,1.09,0,0,-k*.18)
   }
   for(const j of [-1,1])p.box(bronze,x(1.95),y+1.69,z+j*5.41,.14,3.38,.14)
   for(let j=-7;j<=7;j++)p.box(cedar,x(4.02),y+3.4,z+j*.78,4.69,.16,.34)
   p.box(bronze,x(1.95),y+3.26,z,.17,.19,11.44)
 }else{
   for(const j of [-4.6,-2.16,3.96]){
     p.put(planter,matte,cream,x(3.95),y+.37,z+j,1,1,1)
     for(const a of [-.38,1.24])p.put(flat,tree,0xe4efbb,x(3.95),y+2.175,z+j,2.71,3.06,1,0,k*a)
   }
   p.box(dark,x(2.56),y+.25,z+2,.63,.5,3.1)
   p.box(cedar,x(2.56),y+.52,z+2,.75,.084,3.16)
 }
}

// Alternate setbacks, brise-soleil and vertical piers. Each section has
// integral floors so exterior bands meet the window grid at the corners.
export function highrise(p:Parts,glass:T.Material,x:number,z:number,w:number,d:number,h:number,tint:number,style:number,near:boolean){
 const levels=Math.max(2,Math.round(h/3.8)),unit=h/levels
 const trim=[0xa9bbc0,0xcca782,0x7d919e,0xd5d3c4][style]
 const setbacks=near&&style===2&&h>86
 const top=setbacks?levels-4:levels
 function mass(y:number,n:number,width:number,depth:number){
   const tall=unit*n,mid=y+tall/2
   p.box(dark,x,mid,z,width,tall,depth)
   for(const k of [-1,1]){
     p.put(flat,glass,tint,x+k*(width/2+.047),mid,z,depth,tall,1,0,k*Math.PI/2)
     p.put(flat,glass,tint,x,mid,z-k*(depth/2+.047),width,tall,1,0,k===1?0:Math.PI)
     for(const j of [-1,1])p.box(trim,x+k*width/2,mid,z+j*depth/2,.27,tall,.27)
     if(near&&(style===1||style===3)){
       const count=Math.round(depth/6.2)*(style===1?1:2)
       for(let i=1;i<count;i++)p.box(trim,x+k*(width/2+.14),mid,z+depth*(i/count-.5),.33,tall,.134)
       const front=Math.round(width/6.2)
       for(let i=1;i<front;i++)p.box(trim,x+width*(i/front-.5),mid,z+k*(depth/2+.14),.16,tall,.36)
     }
   }
   if(near)for(let j=style===0?2:4;j<n;j+=style===0?2:5){
     p.box(trim,x,y+j*unit,z,width+.67,.21,depth+.67)
     p.box(dark,x,y+j*unit-.199,z,width+.39,.192,depth+.39)
   }
   p.box(trim,x,y+tall,z,width+.51,.29,depth+.51)
 }
 mass(0,top,w,d)
 if(setbacks)mass(unit*top,4,w*.78,d*.78)
 p.box(dark,x,h+.68,z,w*.53,1.24,d*.58)
 p.box(trim,x,h+1.36,z,w*.54,.17,d*.59)
 if(near&&style===3){
   p.rod(dark,x,h+3.43,z,.145,5.63,.145)
   p.put(cube,glow,0xf44b32,x,h+6.32,z,.153,.17,.153)
 }
}

// Reject plots on the inside of a tight turn when the route doubles back
// into the building footprint. Only evaluated at city construction time.
export function clearPlot(s:number,x:number){
 const q=at(s,x),ca=Math.cos(q.a),sa=Math.sin(q.a)
 for(let d=-64;d<=64;d+=2){
   const b=at(s+d),dx=b.x-q.x,dz=b.z-q.z
   if(Math.abs(dx*ca-dz*sa)<17&&Math.abs(dx*sa+dz*ca)<19)return false
 }
 return true
}
