import * as T from 'three'
import {Parts,cube,flat,glow,quad} from './geometry'
import {entry} from './avenue'
import {paint,random} from './materials'
import {office,garage,servesCoffee,meal,units,front,signs,passage,visits,type Unit} from './shops'
import type {Run} from './course'
import {touch} from '../config'

const trim=0x342c28,brass=0xb88e54,cream=0xffedc4
const brand=[0x903629,0x184339,0x312431,0x14759a,0x5d633e,0x137964,0x293848,0x743c26,0x254437,0x213f55]
const glazing=new T.MeshPhongMaterial({transparent:true,opacity:.155,depthWrite:false,shininess:85,specular:0xffffff})
const boards=[...signs,['书店','BOOKS'],['古籍书店','RARE BOOKS'],['商务中心','BUSINESS CENTER']]
const tags=boards.map((_,i)=>quad((i+.005)/boards.length,(i+.995)/boards.length))
const plume=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.13,depthWrite:false})
export function interiors(fronts:T.Texture){
 const printed=new T.MeshBasicMaterial({map:paint(boards.length*448,128,c=>{
   for(const [i,[name,en]] of boards.entries()){
     c.save();c.translate(i*448,0);c.scale(448/512,1)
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
     float edge=1.-abs(dot(normal,normalize(vViewPosition)));
     vec3 facade=texture2D(street,vec2(fract(st.x),clamp(st.y,.02,.98)),.6).rgb;
     vec3 sky=mix(vec3(.86,.78,.63),vec3(.32,.54,.79),smoothstep(.22,.75,reflectDir.y));
     outgoingLight=mix(outgoingLight,mix(facade,sky,smoothstep(.22,.53,reflectDir.y)),.91);
     diffuseColor.a+=.33*edge*edge;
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
   const books=shop.s>529&&shop.s<589&&kind===3
   p.put(tags[office(shop)?9:books?k<0?7:8:kind],printed,0xffffff,x-.345*k,3.64,0,3.64,.651,1,0,a)
   p.put(cube,glow,0xffcf8f,x-.154*k,3.285,0,.047,.049,w-.46)
   const d=-z*.79
   if(office(shop)){
     // Marble desk, illuminated directory and a pair of steel lift doors.
     p.box(0x394550,x+k*2.56,1.52,z,.23,3.04,2.58)
     for(const j of [-1,1]){
       p.box(0x9aa9ad,x+k*2.41,1.31,z+j*.51,.091,2.62,.99)
       p.put(cube,glow,0xfee8c7,x+k*1.35,3.29,j*1.78,1.96,.053,.106)
     }
     p.put(cube,glow,0xb7f3f2,x+k*2.425,2.84,z,.06,.076,.54)
     p.box(0x293d49,x+k*1.41,.532,d,.84,1.064,2.83)
     p.box(0xe4ddca,x+k*1.41,1.092,d,.94,.068,2.95)
     p.box(0x1a232b,x+k*1.53,1.385,d,.09,.52,.751)
     p.put(tags[9],printed,0xffffff,x+k*2.37,2.14,d,2.41,.49,1,0,a)
     return
   }
   // A narrow service bay at the rear of the premises, outside the aisle.
   const bay=-Math.sign(z)*(w*.5-.85)
   if(kind===0||kind===3||kind===4){
     p.box(0x342e2b,x+k*2.445,1.235,bay,.093,2.447,1.081)
     for(const j of [-1,1])p.box(wood,x+k*2.37,1.21,bay+.475*j,.086,2.453,.079)
     p.box(0x7d948c,x+k*2.375,1.75,bay,.08,.54,.465)
     p.box(brass,x+k*2.302,1.078,bay+.298,.051,.035,.186)
   }
   if((shop.id*19)%7<2){
     const u=-Math.sign(z)*(w*.5-.976)
     p.box(0xbab7a8,x-k*.347,4.717,u,.566,.687,1.157)
     p.rod(0x35424a,x-k*.636,4.713,u-.12,.571,.034,.571,0,0,Math.PI/2)
     for(let i=-2;i<=2;i++)p.box(0x939591,x-k*.663,4.713+i*.087,u-.12,.034,.025,.572)
     p.rod(0x504539,x-k*.252,4.708,u+.661,.058,.866,.058)
     p.rod(0x504539,x-k*.25,4.267,u+.422,.062,.536,.062,Math.PI/2)
   }
   if(kind!==6){
     p.box(wood,x+(kind===1?1.18:.96)*k,.408,d,kind===1?.59:1.01,.807,2.86)
     p.box(cream,x+(kind===1?1.18:.96)*k,.841,d,kind===1?.68:1.12,.071,2.965)
   }
   if(books){
     const rng=random(shop.id*97)
     const spines=[0x90352a,0x2d3f51,0xc3a162,0x566744,0xc8bc99,0x97592f]
     for(let j=0;j<4;j++){
       const y=.89+j*.39
       p.box(wood,x+k*.89,y,d,.39,.045,2.77)
       for(let n=0;n<19;n++){
         const height=.18+rng()*.16,t=d-1.22+n*.136
         if(rng()<.08)continue
         p.box(spines[Math.floor(rng()*6)],x+k*.89,y+.02+height/2,t,.29,height,.126)
         p.box(cream,x+k*.74,y+.081,t,.016,.018,.112)
       }
     }
   }
   if(kind===0){
     p.box(trim,x+1.204*k,.894,d,.468,.047,.641)
     p.rod(0x545353,x+1.204*k,.965,d,.358,.124,.358)
     p.rod(0xb7672c,x+1.204*k,1.032,d,.325,.013,.325)
     p.box(0x6a6860,x+1.254*k,2.71,d,.776,.31,1.592)
     p.put(cube,glow,cream,x+1.034*k,2.537,d,.12,.037,1.346)
     for(const j of [-1,1])p.rod(0x917143,x+1.088*k,2.995,d+j*.587,.116,.72,.116)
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
   if(g.distance>entry+1)return
   if(g.seed!==seed){seed=g.seed;customers=visits(seed)}
   for(const shop of units){
     if(shop===garage)continue
     const {s,side:k,offset:z,kind}=shop,dist=s-g.distance
     if(dist< -9||dist>64)continue
     const q=shop.frame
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
     if(office(shop)||dist>(touch?35:38))continue
     const d=-z*.79,dir=-Math.sign(z)
     if(kind===1&&!servesCoffee(shop,seed)){
       p.rod(brass,k*(front+.359),.351,d+.91,.082,.702,.082)
       p.rod(trim,k*(front+.359),.712,d+.91,.46,.092,.464)
     }
     const plan=meal(shop,seed)
     if(plan)for(let i=0;i<plan.diners;i++){
       const u=plan.z+(i===0?1:-1)*.299
       p.rod(cream,plan.x,.827,u,.243,.042,.243)
       p.rod(kind===1?0x773421:0xd9a859,plan.x,.856,u,.197,.025,.197)
       p.ellipse(0x45732c,plan.x+.054,.87,u,.053,.019,.062)
     }
     const rng=random(shop.id+301)
     const shelf=k*(front+2.722)
     for(let row=0;row<2;row++)for(let m=-5;m<=5;m++){
       const u=m*.659,base=1.332+row*.478
       if(Math.abs(u)>shop.width*.5-.457||rng()<.1)continue
       const tint=[0xa98640,0x923a29,0x367568,cream,0xe2c69a,0x453747][Math.floor(rng()*6)]
       const h=.191+.156*rng()
       if(kind===0){
         for(let l=0;l<2;l++)p.rod(cream,shelf,base+.048+l*.078,u,.281+.012*l,.095,.281+.012*l)
       }else if(kind===1||kind===6){
         p.rod(kind===1?0x6c3823:tint,shelf,base+h*.44,u,.178,h*.88,.178)
         p.rod(brass,shelf,base+h*.937,u,.115,h*.145,.115)
         p.rod(cream,shelf,base+h*.46,u,.182,h*.315,.182)
       }else if(kind===2){
         for(let i=0;i<3;i++)p.box(i===2?tint:cream,shelf,base+.04+.08*i,u,.374,.076,.466)
       }else if(kind===4){
         p.rod(0x944f2e,shelf,base+.087,u,.227,.174,.227)
         p.ellipse(0x43623a,shelf,base+.245,u,.337,h,.373)
       }else{
         p.box(kind===5?cream:tint,shelf,base+h/2,u,.244,h,.433)
         p.box(kind===5?0x007767:cream,shelf-k*.125,base+h*.58,u,.01,h*.214,.402)
       }
     }
     if(kind===3||kind===4){
       for(let i=0;i<1+shop.id%3;i++){
         const x=k*(front+1.66),u=dir*(shop.width*.5-.722)+i*.037
         p.box(0xac7845,x,.206+i*.402,u,.631,.398,.579)
         p.box(0xe4c088,x,.206+i*.402,u,.64,.405,.071)
       }
     }
     if(kind===0)for(let i=0;i<8;i++){
       const t=(g.time*.637+i/8)%1
       const l=Math.sin(t*Math.PI)*.214
       p.put(flat,plume,0xffffff,k*(front+1.204),1.073+t*.861,d+.082*Math.cos(i+4*t),l,1.78*l,1,0,-k*1.29)
     }
   }
 }
}
