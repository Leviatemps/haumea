import * as T from 'three'
import {paint,random} from './paint'
import {ballPath,type Act,type performance} from './artists'

type Mesh=T.InstancedMesh
type Part=(mesh:Mesh,c:number,x:number,y:number,z:number,w:number,h:number,d:number,rx?:number,ry?:number,rz?:number)=>void
type Rod=(mesh:Mesh,c:number,x:number,y:number,z:number,x2:number,y2:number,z2:number,r:number)=>void

// Small oil study of the Arno, visible over the artist's shoulder.
function study(){
 return paint(256,210,p=>{
   const sky=p.createLinearGradient(0,0,0,210)
   for(const [t,col] of [[0,'#54888d'],[.47,'#ffe2a6'],[.69,'#e5a667'],[1,'#57787a']] as const)sky.addColorStop(t,col)
   p.fillStyle=sky;p.fillRect(0,0,256,210)
   const r=random(1480)
   p.fillStyle='#ffefb9';p.beginPath();p.arc(182,67,22,0,7);p.fill()
   for(let i=0;i<3;i++){
     p.fillStyle=['#cf996a','#976957','#624837'][i]
     for(let x=0;x<256;x+=3){
       const y=95+19*i+10*Math.sin(x*.042+i)+8*Math.sin(x*.08)-8*r()
       p.fillRect(x,y,4,146-y)
     }
   }
   for(let i=0;i<16;i++){
     const x=i*17,y=91+29*r()
     p.fillStyle=['#b86239','#f2ca89','#d99260'][i%3];p.fillRect(x,y,17,142-y)
     p.fillStyle='#783e31';p.fillRect(x-1,y,19,4);p.fillRect(x+6,y+9,4,8)
   }
   p.fillStyle='#f8c689';p.fillRect(80,76,45,46);p.fillRect(46,45,16,75)
   p.fillStyle='#963727';p.beginPath();p.moveTo(76,80);p.bezierCurveTo(78,56,89,44,103,34);p.quadraticCurveTo(126,55,129,80);p.fill()
   p.fillRect(100,24,6,16);p.fillRect(44,40,20,6)
   p.fillStyle='#693f30';p.fillRect(0,140,256,7)
   for(let i=0;i<3;i++){
     p.lineWidth=8;p.strokeStyle='#6c4837';p.beginPath();p.ellipse(32+95*i,171,47,26,0,Math.PI,Math.PI*2);p.stroke()
   }
   for(let i=0;i<170;i++){
     p.fillStyle=i%2?'#f7d79685':'#3e5b618f';p.fillRect(255*r(),171+38*r(),2+r()*22,1+r()*2)
   }
   for(const x of [7,21,242]){
     p.fillStyle='#273d32';p.beginPath();p.ellipse(x,119,8,59*r()+25,0,0,7);p.fill()
   }
 },18)
}

function standard(){
 return paint(256,192,p=>{
   p.fillStyle='#fbefda';p.fillRect(0,0,256,192)
   p.strokeStyle='#dca247';p.lineWidth=8;p.strokeRect(4,4,248,184)
   p.lineWidth=2;p.strokeRect(14,14,228,164)
   p.fillStyle='#a01e30'
   for(let j=0;j<4;j++){
     p.save();p.translate(j%2?228:28,j>1?164:28);p.rotate(Math.PI/4);p.fillRect(-6,-6,12,12);p.restore()
   }
   for(const k of [-1,1]){
     p.save();p.translate(128,96);p.scale(k,1)
     p.beginPath();p.moveTo(0,-74);p.bezierCurveTo(38,-33,6,-20,6,18)
     p.bezierCurveTo(13,-63,83,-25,54,8);p.bezierCurveTo(52,-17,24,-14,18,16)
     p.quadraticCurveTo(16,49,44,33);p.quadraticCurveTo(35,61,9,38)
     p.lineTo(0,73);p.closePath();p.fill();p.restore()
   }
   p.fillRect(98,111,60,10)
 },10)
}

// Unique per neighbourhood, so a single reusable panel and a single
// cloth mesh suffice. All solid details use the existing crowd batches.
export function streetArt(batch:(g:T.BufferGeometry,n:number,m:T.Material)=>Mesh,box:Mesh,round:Mesh,pole:Mesh,part:Part,rod:Rod){
 const surface=(make:()=>T.Texture)=>new T.MeshLambertMaterial({side:T.DoubleSide,map:typeof document==='undefined'?null:make()})
 const panel=batch(new T.PlaneGeometry(2,2),1,surface(study))
 const cloth=new T.PlaneGeometry(1,1,24,16)
 const flag=batch(cloth,1,surface(standard))
 const positions=cloth.attributes.position as T.BufferAttribute
 positions.setUsage(T.DynamicDrawUsage)
 const gold=0xe6b04d,oak=0x77402a,ivory=0xffebbe
 const hues=[0xbe2934,0x296e73,0xe29d26,0x613460,ivory]
 return (act:Act,p:ReturnType<typeof performance>,side:number)=>{
   const {craft,color,tempo}=act
   if(craft==='juggler'){
     for(let j=0;j<3;j++){
       const {x,y,z}=ballPath(j,p.beat,tempo)
       part(round,hues[(j+color)%4],x,y,z,.082,.082,.082)
       part(round,ivory,x,y,z,.084,.013,.084,0,0,p.beat*1.94+j)
     }
   }else if(craft==='painter'){
     const x=.437*side
     for(const k of [-1,1]){
       rod(pole,oak,x+k*.37,.003,.546,x+k*.076,1.9,.77,.032)
       part(box,oak,x+k*.409,1.389,.588,.019,.362,.024)
       part(box,oak,x,1.389+k*.348,.588,.426,.016,.024)
     }
     rod(pole,oak,x,0,1.04,x,1.8,.76,.033)
     part(box,0xb27b43,x,1.006,.61,.491,.034,.105)
     part(box,ivory,x,1.389,.6,.4,.34,.016)
     part(panel,0xffffff,x,1.389,.58,.395,.332,1,0,Math.PI,0)
     part(round,0xb77b40,-side*.234,1.135,.338,.195,.024,.139,-.16)
     for(let j=0;j<5;j++)part(round,hues[j],-side*(.1+.059*j),1.157,.383,.024,.012,.024)
     const hx=side*(p.u-.069),hy=p.v-.068,hz=.41-.108*p.lift
     rod(pole,oak,hx-side*.044,hy-.044,hz-.09,hx+side*.05,hy+.05,hz+.133,.009)
     rod(pole,0x473632,hx+side*.05,hy+.05,hz+.133,side*p.u,p.v,hz+.17,.014)
   }else if(craft==='flag'){
     const dx=side*Math.sin(p.angle),dy=Math.cos(p.angle)
     const x=.041*side,y=1.226,z=.337
     rod(pole,oak,x-.76*dx,y-.76*dy,z,x+1.79*dx,y+1.79*dy,z,.027)
     for(const l of [-.741,.65,1.697,1.79])part(round,gold,x+dx*l,y+dy*l,z,.051,.056,.051)
     for(let j=0;j<=16;j++){
       let along=0,wave=0
       for(let i=0;i<=24;i++){
         const u=i/24,v=j/16
         const slope=.61*Math.sin(8*u-2.1*p.arc+.92*v)+.28*Math.cos(p.arc-u*4.3)
         if(i){along+=.061*Math.cos(slope);wave+=.061*Math.sin(slope)}
         const h=1.697-1.047*v-u*u*(.19+.108*Math.sin(p.arc-3*u))
         positions.setXYZ(j*25+i,x+dx*h+side*dy*along,y+dy*h-dx*side*along,z+wave)
       }
     }
     positions.needsUpdate=true;cloth.computeVertexNormals()
     part(flag,0xffffff,0,0,0,1,1,1)
   }
 }
}
