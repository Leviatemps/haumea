import * as T from 'three'
import {Parts,cube,glow,flat} from './geometry'
import {paint,random} from './materials'
import {at} from './avenue'
import {along,finish} from './course'

// Render the far bank and its reflection in the same fixed frame. One water
// surface spans the bend, including the view beyond the finish.
export function embankment(site:(s:number,x?:number)=>Parts,pool:T.Material,tick:{value:number}){
 const r=random(845)
 const origin=at(along(finish))
 const bank=site(finish-24).frame(origin.x,origin.z)
 const light=(c:number,x:number,y:number,z:number,w:number,h:number,d:number)=>bank.put(cube,glow,c,x,y,z,w,h,d)
 const pink=0xf15f92,ice=0x65cbff,amber=0xffb358,navy=0x11192e,pearl=0xfadaac
 const palette=[ice,amber,0x699ef7,0x8cdfeb,0xe68e78]
 const windows=new T.MeshBasicMaterial({map:paint(256,512,c=>{
   c.fillStyle='#11162c';c.fillRect(0,0,256,512)
   for(let j=0;j<52;j++){
     const office=r()<.48
     for(let i=0;i<16;i++){
       c.fillStyle=r()<.41?(office?'#ffdab1':'#8fcdf7'):r()<.32?'#324161':'#1b243d'
       c.fillRect(i*16+1,j*10+2,12,5)
     }
   }
 }),side:T.DoubleSide})
 // Waterfront silhouettes with recessed crowns and service floors.
 function tower(x:number,z:number,h:number,w:number,i:number){
   const tint=palette[i%palette.length]
   bank.box(navy,x,h/2,z,w,h,w)
   for(const a of [0,-Math.PI/2]){
     bank.put(flat,windows,i%3===0?0xa9d6f1:0xefccab,x+Math.sin(a)*(w*.5+.02),h*.5,z-Math.cos(a)*(w*.5+.02),w,h*.94,1,0,a)
   }
   for(const y of [h*.06,h*.95,h])light(tint,x,y,z,w+.16,.109,w+.16)
   if(i%2===0){
     bank.box(navy,x,h+1,z,w*.73,2,w*.73)
     light(tint,x,h+2,z,w*.76,.152,w*.76)
     light(tint,x-w*.5,h*.51,z-w*.5,.135,.87*h,.135)
   }
   if(h>23){
     bank.rod(0x9b8391,x,h+2,z,.135,4,.135)
     light(0xff3e36,x,h+4,z,.22,.21,.22)
   }
 }
 for(let i=0;i<15;i++)tower(52+r()*6,-112+i*12,10+32*r(),7.4+r()*3,i)
 for(let i=0;i<9;i++)tower(-43+i*11,66+r()*5,i===5?9:10+r()*17,7+r()*3,i)
 // The twin observation spheres rise above the low riverfront warehouses.
 const x=13,z=54
 for(const side of [-1,0,1]){
   bank.rod(0x9b7992,x+side*1.98,4.52,z,.58,10,.58,0,0,side*.38)
   light(pearl,x+side*.58,14,z,.23,13,.23)
 }
 bank.rod(0xb78a9e,x,24,z,.34,13,.34)
 for(const [y,w] of [[8.9,6.34],[20.6,4.1],[25.7,1.31]]){
   bank.ellipse(0x971e50,x,y,z,w,w,w)
   for(let j=-3;j<=3;j++){
     const width=w*Math.sqrt(1-(j*.237)**2)+.09
     bank.put(ring,glow,j===0?pearl:j%2?pink:0xbe4682,x,y+j*w*.118,z,width,.089,width)
   }
   bank.put(flat,pool,pink,x,y,z-w*.52,w*1.63,w*1.63,1)
 }
 light(0xff3447,x,30.52,z,.27,.25,.27)
 for(const [x,z] of [[15,-64],[25,-18],[21,10]]){
   // Moored ferries, with a second deck and warm cabin windows.
   bank.box(navy,x,.37,z,3.54,.91,12.41)
   for(const k of [-1,1]){
     bank.ellipse(navy,x,.35,z+k*6.15,3.56,.94,3.5)
     bank.box(0xd3c6a9,x,.86,z+k*5.93,3.46,.11,1.56)
     for(const side of [-1,1]){
       bank.box(0xe4ddca,x+side*1.52,1.13,z+k*6.35,.043,.6,.043)
       bank.rod(0x191829,x+side*1.79,.49,z+k*3.47,.73,.22,.73,0,0,Math.PI/2)
     }
     bank.box(0xe4ddca,x,1.43,z+k*6.35,3.14,.056,.055)
     light(amber,x,1.43,z+k*5.23,2.32,.42,.055)
     light(0xffdf8f,x,2.28,z+1+k*3.1,2.27,.31,.05)
   }
   bank.box(0xcfd4d2,x,1.29,z,3.1,1.22,10.43)
   bank.box(0x485261,x,2.14,z+1,2.86,.68,6.17)
   for(let j=-4;j<=4;j++)light(j%3?amber:pearl,x,1.35,z+j*1.13,3.15,.59,.9)
   light(ice,x,1.94,z,3.46,.092,10.8)
   light(pearl,x,2.6,z+1,3.08,.14,6.42)
   for(let j=-2;j<=2;j++)light(0xefbd83,x,2.31,z+1+j*1.07,2.88,.32,.82)
   bank.rod(0xebdad1,x,3.25,z,.074,1.59,.074)
   light(0x66ffc8,x,4.1,z,.16,.17,.17)
 }
 const water=new T.MeshBasicMaterial()
 water.onBeforeCompile=shader=>{
   shader.uniforms.seconds=tick
   shader.uniforms.quay={value:new T.Vector2(origin.x,-origin.z)}
   shader.vertexShader='varying vec3 worldWater;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nworldWater=(instanceMatrix*vec4(position,1.)).xyz;')
   shader.fragmentShader='varying vec3 worldWater;uniform vec2 quay;uniform float seconds;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     vec2 q=(worldWater.xz-quay)*vec2(1.,-1.);
     vec2 eye=(cameraPosition.xz-quay)*vec2(1.,-1.);
     vec2 dir=normalize(q-eye);
     float t=seconds*.78;
     float w=sin(q.x*4.1+q.y*2.+t)+.67*sin(q.y*8.6-q.x*3.1-t*1.75)+.42*cos(q.x*12.+q.y*11.4+t*2.);
     float dist=min((51.-eye.x)/max(.01,dir.x),(65.-eye.y)/max(.01,dir.y));
     vec2 farBank=eye+dist*dir;
     float strip=farBank.x+farBank.y+2.7*w;
     float crest=smoothstep(-.86,1.95,w);
     float beacon=abs(dot(vec2(-dir.y,dir.x),vec2(13.,54.)-eye)+w*1.9);
     vec3 windows=mix(vec3(.02,.26,.56),vec3(.76,.265,.045),.5+.5*cos(.3*strip));
     vec3 wash=windows*pow(.5+.5*sin(.56*strip),4.)+vec3(.83,.045,.24)*(1.-smoothstep(.6,4.1,beacon));
     diffuseColor.rgb=vec3(.013,.023,.064)+vec3(.016,.039,.096)*crest+wash*(.1+crest*.91);
   `)
 }
 bank.put(flat,water,0xffffff,34,-.024,-20,100,202,1,-Math.PI/2)
}
const ring=new T.CylinderGeometry(.5,.5,1,24)
