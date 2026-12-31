import * as T from 'three'
import {Parts,cube,flat,glow,quad} from './geometry'
import {at} from './avenue'
import {paint,random} from './materials'
import {units,front,signs,passage,visits,type Unit} from './shops'
import type {Run} from './course'
import {touch} from '../config'

const trim=0x342c28,brass=0xb88e54,cream=0xffedc4
const brand=[0x903629,0x184339,0x312431,0x14759a,0x5d633e,0x137964,0x293848]
const glazing=new T.MeshPhongMaterial({transparent:true,opacity:.22,depthWrite:false,shininess:85,specular:0xffffff})
const tags=signs.map((_,i)=>quad((i+.005)/7,(i+.995)/7))
const plume=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.13,depthWrite:false})
export function interiors(fronts:T.Texture){
 const printed=new T.MeshBasicMaterial({map:paint(3584,128,c=>{
   for(const [i,[name,en]] of signs.entries()){
     c.save();c.translate(i*512,0)
     c.fillStyle='#'+brand[i].toString(16).padStart(6,'0');c.fillRect(0,0,512,128)
     c.strokeStyle='#e4c187';c.lineWidth=3;c.strokeRect(6,6,500,116)
     c.fillStyle='#fff4cb';c.textAlign='center'
     c.font='bold 62px sans-serif';c.fillText(name,256,74)
     c.font='bold 24px sans-serif';c.fillText(en,256,106)
     c.restore()
   }
 })})
 // Reflect the opposite row of shops as view direction changes. The window
 // remains transparent to merchandise and people on both sides.
 glazing.onBeforeCompile=shader=>{
   shader.uniforms.street={value:fronts}
   shader.fragmentShader='uniform sampler2D street;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 reflectDir=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
     vec2 st=vec2(atan(reflectDir.z,reflectDir.x)*.52,.24+reflectDir.y*.61);
     outgoingLight=mix(outgoingLight,texture2D(street,vec2(fract(st.x),clamp(st.y,.02,.98))).rgb,.86);
     diffuseColor.a+=.19*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
     #include <opaque_fragment>
   `)
 }
 const lights=new T.MeshBasicMaterial({map:paint(256,256,c=>{
   const g=c.createRadialGradient(128,128,5,128,128,127)
   g.addColorStop(0,'#ffecad');g.addColorStop(1,'#ffca6500')
   c.fillStyle=g;c.fillRect(0,0,256,256)
 }),transparent:true,opacity:.34,depthWrite:false})
 return (p:Parts,shop:Unit)=>{
   const {kind,side:k,width:w,offset:z}=shop
   const x=k*front,a=-k*Math.PI/2,color=brand[kind],h=3.47,wood=kind===5?0x9baeb0:kind===2?0x745f57:0x7d4830
   // The centre aisle behind the door is kept clear for a full two metres.
   p.box(wood,x+1.79*k,.006,0,3.7,.012,w)
   p.box(trim,x+1.81*k,h,0,3.82,.21,w)
   p.box(wood,x+3.46*k,1.71,0,.1,3.44,w)
   for(const j of [-1,1]){
     p.box(wood,x+1.75*k,1.67,j*(w/2-.14),3.51,3.43,.26)
     p.box(trim,x,1.66,z+j*.906,.211,3.32,.132)
     p.box(brass,x-k*.12,1.36,z+j*.906,.04,2.7,.036)
     const edge=j*(w*.5-.31),inner=z+j*.953,len=Math.abs(edge-inner)
     const m=(edge+inner)*.5
     p.box(wood,x,.19,m,.22,.38,len)
     if(kind===1&&j*z<0){
       const center=-z*.79
       const pane=(lo:number,hi:number)=>p.put(cube,glazing,0x8db6bc,x,1.805,(lo+hi)/2,.026,2.87,hi-lo)
       pane(Math.min(edge,inner),center-.91)
       pane(center+.91,Math.max(edge,inner))
       p.box(wood,x,.633,center,.18,.51,1.82)
       p.box(cream,x,.897,center,.55,.067,1.91)
       p.put(cube,glazing,0x8db6bc,x,2.654,center,.026,1.17,1.82)
       for(const l of [-1,1])p.box(trim,x,1.77,center+l*.91,.135,2.99,.062)
       p.box(trim,x,2.057,center,.144,.082,1.89)
     }else{
       p.put(cube,glazing,0x8db6bc,x,1.805,m,.026,2.87,len)
       if(len>3)for(const l of [-1,1])p.box(trim,x,1.77,m+l*len*.169,.129,2.99,.062)
     }
     p.box(wood,x+2.86*k,.677,j*2.15,.66,1.31,3.84)
     for(let q=0;q<3;q++){
       p.box(trim,x+2.984*k,1.295+q*.478,j*2.18,.83,.073,3.96)
       p.put(cube,glow,cream,x+2.56*k,1.253+q*.478,j*2.18,.024,.026,3.94)
     }
     p.put(flat,lights,0xffffff,x+3.38*k,2.44,j*2,3.83,2.27,1,0,a)
     p.rod(trim,x+k*1.092,3.14,j*2.51,.031,.52,.031)
     p.rod(color,x+k*1.092,2.865,j*2.51,.479,.178,.479)
     p.put(cube,glow,cream,x+k*1.092,2.753,j*2.51,.33,.061,.32)
   }
   p.box(trim,x,2.976,z,.24,.658,1.93)
   p.box(trim,x,3.637,0,.66,.68,w-.33)
   p.put(tags[kind],printed,0xffffff,x-.345*k,3.64,0,3.64,.651,1,0,a)
   p.put(cube,glow,0xffcf8f,x-.154*k,3.285,0,.047,.049,w-.46)
   const d=-z*.79
   if(kind!==6){
     p.box(wood,x+(kind===1?1.18:.96)*k,.408,d,kind===1?.59:1.01,.807,2.86)
     p.box(cream,x+(kind===1?1.18:.96)*k,.841,d,kind===1?.68:1.12,.071,2.965)
   }
   if(kind===1||kind===0){
     for(const j of [-1,0,1]){
       if(kind===1&&j===0)continue
       p.rod(cream,x+(kind===1?1.09:.78)*k,.956,d+j*.82,.36,.15,.36)
       p.rod(kind===0?0xc38d3f:0x523322,x+(kind===1?1.09:.78)*k,1.038,d+j*.82,.321,.017,.321)
     }
     if(kind===1){
       p.box(color,x+1.27*k,1.189,d,.49,.604,.79)
       p.rod(cream,x+1.27*k,1.614,d,.271,.314,.271)
     }
   }else if(kind===2){
     for(const j of [-1,1]){
       const u=d+j*.66
       p.rod(brass,x+k,.994,u,.046,.319,.046)
       p.ellipse(j>0?0x993822:0x344763,x+k,1.457,u,.355,.816,.54)
       p.ellipse(cream,x+k,1.991,u,.212,.31,.215)
       for(const l of [-1,1])p.rod(trim,x+k,1.46,u+l*.277,.109,.482,.119,-l*.28)
     }
   }else if(kind===4){
     for(let j=-2;j<=2;j++){
       p.rod(0xbd6038,x+k,1.04,d+j*.52,.351,.32,.351)
       p.ellipse(0x397142,x+k,1.33,d+j*.52,.517,.509,.557)
       for(let l=-1;l<=1;l++)p.ellipse([0xec948e,0xf5c476,0xf3d9d3][l+1],x+k*(.87+.09*l),1.502+.06*Math.sin(l+j),d+j*.52+l*.141,.166,.201,.157)
     }
   }else if(kind===6){
     p.box(0x9cbbb8,x+k*2.42,2,d,.046,1.247,1.89)
     p.rod(brass,x+k,.401,d,.196,.802,.196)
     p.box(0x702d24,x+k,.85,d,.61,.189,.62)
     p.box(0x702d24,x+k*.723,1.173,d,.151,.644,.661)
   }else{
     for(let j=-4;j<=4;j++)p.box(j%2?color:cream,x+k,.99,d+.279*j,.255,.24+.083*Math.cos(j),.193)
   }
 }
}
export function activity(){
 let seed=-1,customers:ReturnType<typeof visits>=[]
 return (p:Parts,g:Run)=>{
   if(g.distance>417)return
   if(g.seed!==seed){seed=g.seed;customers=visits(seed)}
   for(const shop of units){
     const {s,side:k,offset:z,kind}=shop,dist=s-g.distance
     if(dist< -9||dist>64)continue
     const q=at(s)
     p.frame(q.x,q.z,q.a)
     const visitor=customers.find(a=>a.shop===shop)
     const open=visitor?passage(visitor,g.distance).open:0
     for(const j of [-1,1]){
       const angle=shop.sliding?0:open*1.444
       const x=k*(front+.433*Math.sin(angle)),u=z+j*(.878-.435*Math.cos(angle)+(shop.sliding?.866*open:0))
       const yaw=j*k*angle
       p.put(cube,glazing,0xb3d6d5,x,1.321,u,.039,2.523,.842,0,yaw)
       for(const l of [-1,1]){
         p.box(trim,x,1.323+l*1.245,u,.1,.132,.88,0,yaw)
         p.box(trim,x-l*k*.412*Math.sin(angle),1.326,u+l*j*.412*Math.cos(angle),.091,2.56,.058,0,yaw)
       }
       p.rod(brass,x+k*.281*Math.sin(angle)-k*.085*Math.cos(angle),1.259,u-j*.281*Math.cos(angle)-j*.085*Math.sin(angle),.044,.667,.044)
     }
     if(dist>(touch?27:34))continue
     const rng=random(shop.id+301)
     for(let row=0;row<3;row++)for(let m=-6;m<=6;m++){
       const c=[0xc89446,0xb04836,0x287a68,cream,0xe2c69a,0x453747][Math.floor(rng()*6)]
       const h=.19+.18*rng()
       p.box(kind===5&&m%2?cream:c,k*(front+2.951),1.333+row*.478+h/2,m*.605+.064,h,h,.442)
     }
     // A seated figure at the counter or in the styling chair. Their head
     // follows the employee's hand, which has a different rhythm per shop.
     const d=-z*.79,phase=g.time+shop.id
     if((kind===1||kind===6)&&(shop.id+seed)%3!==0){
       const salon=kind===6,u=d+(salon?0:.91),x=k*(front+(salon?1.09:.359))
       const fabric=[0x724b41,0x354e6a,0x6a7954,0xb47c51][(shop.id+seed)%4]
       const h=salon?1.37:.97
       if(!salon){
         p.rod(brass,x,.351,u,.082,.702,.082)
         p.rod(trim,x,.712,u,.46,.092,.464)
       }
       const seat=salon?.946:.769
       p.ellipse(salon?0x2a3038:fabric,x,seat+.302,u,.419,.733,.558)
       const nod=.043*Math.sin(phase*1.93)
       p.ellipse(0xdaaa87,x+k*(.037+nod),seat+.79,u,.256,.325,.264)
       p.ellipse(trim,x+k*nod,seat+.876,u,.269,.211,.28)
       for(const side of [-1,1]){
         p.ellipse(fabric,x+.174*k,seat+.348,u+side*.248,.485,.122,.127)
         p.ellipse(trim,x+.23*k,seat,u+.135*side,.537,.177,.167)
         p.rod(trim,x+k*.425,seat-.285,u+.135*side,.146,.535,.146)
       }
       if(!salon)p.rod(cream,x+k*.394,h+.178*Math.max(0,Math.sin(phase*1.4)),u,.096,.173,.096)
     }
     if(kind===0)for(let i=0;i<8;i++){
       const t=(g.time*.637+i/8)%1
       const l=Math.sin(t*Math.PI)*.214
       p.put(flat,plume,0xffffff,k*(front+.78),1.073+t*.861,-z*.79+.082*Math.cos(i+4*t),l,1.78*l,1,0,-k*1.29)
     }
   }
 }
}
