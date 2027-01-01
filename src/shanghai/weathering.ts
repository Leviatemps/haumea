import * as T from 'three'
import {paint,random} from './materials'
import {at,entry} from './avenue'
import {flat,Parts,shadowMaterial} from './geometry'
import {settings} from '../config'
import {frontage,skitter,type Leaf} from './patina'
import {inShop,front,type Unit} from './shops'

type Pen=CanvasRenderingContext2D
type RNG=()=>number
function fracture(c:Pen,r:RNG){
 function split(x:number,y:number,dx:number,dy:number,n:number){
   c.beginPath();c.moveTo(x,y)
   for(let j=0;j<n;j++){
     x+=dx+9*(r()-.5);y+=dy+12*(r()-.5)
     c.lineTo(x,y)
   }
   c.strokeStyle='#f8e6bf80';c.lineWidth=2.4;c.translate(0,1.3);c.stroke();c.translate(0,-1.3)
   c.strokeStyle='#2d211be0';c.lineWidth=n>10?2.45:1.55;c.stroke()
   return {x,y}
 }
 const a=split(18,73+r()*104,9,r()*4-2,11)
 split(a.x,a.y,9,r()*7-3.5,12)
 split(a.x,a.y,r()*8-4,a.y>128?-9:9,5+Math.floor(r()*6))
 for(let i=0;i<32;i++){
   c.fillStyle=r()<.5?'#ead9b192':'#47362188'
   c.fillRect(a.x+r()*28-14,a.y+r()*19-10,1+r()*5,r()*4)
 }
}
function notice(c:Pen,r:RNG,i:number){
 const fold=42+64*r()
 c.fillStyle='#efe2be';c.shadowColor='#210f0a8c';c.shadowBlur=6;c.shadowOffsetY=3
 c.beginPath();c.moveTo(12,14);c.lineTo(244-fold,14);c.lineTo(244,14+fold)
 c.lineTo(244,239)
 for(let j=0;j<39;j++)c.lineTo(244-j*6,232+r()*12)
 c.closePath();c.fill();c.shadowColor='transparent';c.clip()
 c.fillStyle=['#a03d29','#387061','#344563','#ad6132'][i]
 c.fillRect(22,24,212,109)
 c.beginPath();c.arc(108,186,32,0,7);c.fill()
 c.fillStyle='#ffedbe';c.font='bold 69px serif'
 c.fillText(['花市','书展','画展','市集'][i],38,104,161)
 for(let j=0;j<22;j++)c.fillRect(42+r()*172,24,1+r()*3,r()*20)
 c.fillStyle='#543429';c.font='bold 29px sans-serif';c.fillText('上海',142,189)
 c.fillRect(144,201,62,3);c.fillRect(144,207,42,1)
 c.fillStyle='#ffebca64'
 for(let j=0;j<400;j++)c.fillRect(18+r()*220,16+r()*219,r()*7,.7+r()*2)
 const g=c.createLinearGradient(244-fold,14,244,14+fold)
 g.addColorStop(0,'#9b7955');g.addColorStop(.39,'#fff7da');g.addColorStop(1,'#b19172')
 c.fillStyle=g;c.shadowColor='#291309bd'
 c.beginPath();c.moveTo(244-fold,14);c.quadraticCurveTo(252-fold,42,240-fold,20+fold)
 c.lineTo(244,14+fold);c.lineTo(244,14);c.fill()
}
function marks(){
 const r=random(2988)
 return paint(1024,1024,c=>{
   for(let i=0;i<16;i++){
     c.save();c.translate(i%4*256,Math.floor(i/4)*256)
     c.beginPath();c.rect(6,6,244,244);c.clip()
     if(i<5)fracture(c,r)
     else if(i<9)notice(c,r,i-5)
     else if(i<13){
       // Mineral streaks beneath an overhang. Feather both ends.
       for(let j=0;j<92;j++){
         const x=128+106*(r()+r()-1),y=14+r()*31,len=54+137*r()
         const g=c.createLinearGradient(x,y,x,y+len)
         g.addColorStop(0,'#37271700');g.addColorStop(.16,'#3b251916');g.addColorStop(1,'#24170600')
         c.fillStyle=g;c.fillRect(x,y,1+r()*16,len)
       }
     }else{
       c.fillStyle='#ffdea324';c.fillRect(7,7,242,242)
       for(let j=0;j<460;j++){
         c.fillStyle=r()<.68?'#ead9bb70':'#36282166'
         c.fillRect(7+r()*238,(r()>.5?9:241)+(r()-.5)*58,.46+r()*3.2,2+r()*13)
       }
     }
     c.restore()
   }
 })
}

function wetStone(fronts:T.Texture){
 const r=random(784)
 const map=paint(256,256,c=>{
   for(let j=0;j<39;j++){
     const x=121+(r()-.5)*147,y=125+(r()-.5)*172
     c.fillStyle='#b8b5a8b2';c.shadowColor='#33261c';c.shadowBlur=5
     c.beginPath();c.ellipse(x,y,6+36*r(),5+28*r(),r()*.7,0,7);c.fill()
   }
 })
 const m=new T.MeshPhongMaterial({map,transparent:true,depthWrite:false,shininess:80,specular:0x9aadaf})
 // Reuse the shop windows' environment, without a second camera on mobile.
 m.onBeforeCompile=shader=>{
   shader.uniforms.street={value:fronts}
   shader.fragmentShader='uniform sampler2D street;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
     float ripple=.003*sin(vMapUv.y*66.+sin(vMapUv.x*21.));
     vec2 st=vec2(fract(atan(ray.z,ray.x)*.52+ripple),clamp(ray.y+.09+ripple,.05,.97));
     vec3 reflected=mix(texture2D(street,st).rgb,vec3(.69,.78,.85),smoothstep(.42,.85,ray.y));
     outgoingLight=mix(outgoingLight*.21,reflected,.58);
     diffuseColor.a*=.28+.47*pow(1.-ray.y,2.);
     #include <opaque_fragment>
   `)
 }
 return m
}

function leafShape(){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([
   0,.064,-.6, -.24,.087,-.14, -.39,.17,.13, -.15,.08,.28,
   0,.23,.54, .31,.17,.19, .23,.074,-.14, 0,0,.03
 ],3))
 g.setIndex([7,0,1,7,1,2,7,2,3,7,3,4,7,4,5,7,5,6,7,6,0])
 g.computeVertexNormals()
 return g
}
export function weathering(scene:T.Scene,fronts:T.Texture){
 const decals:{s:number,x:number,y:number,w:number,h:number,slot:number,yaw:number,wall:boolean,unit?:Unit}[]=[]
 const leaves:Leaf[]=[]
 const p=new Parts(scene,true),shade=shadowMaterial()
 const leaf=leafShape(),dry=new T.MeshLambertMaterial({side:T.DoubleSide})
 const water=wetStone(fronts)
 const sheet=flat.clone(),ink=new T.MeshBasicMaterial({map:marks(),transparent:true,depthWrite:false})
 // One instanced sheet for all notices, paint flakes and cracks in view.
 const tiles=new T.InstancedBufferAttribute(new Float32Array(128*2),2).setUsage(T.DynamicDrawUsage)
 sheet.setAttribute('tile',tiles)
 ink.onBeforeCompile=shader=>{
   shader.vertexShader='attribute vec2 tile;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
     #include <uv_vertex>
     vMapUv=(tile+.015+vMapUv*.97)*.25;
   `)
 }
 function shop(u:Unit){
   const {s,side:k,width}=u
   const {age,poster,side,height,crack}=frontage(u)
   const wall=(slot:number,x:number,y:number,z:number,w:number,h:number)=>
     decals.push({unit:u,slot,x:k*x,y,s:s+z,w,h,yaw:k*Math.PI/2,wall:true})
   if(poster>=0)wall(5+poster,front-.492,height,side*(width/2-.14),.38,.54+age*.26)
   if(age>.39)wall(9+u.id%4,front-.027,7.9,side*width*.39,.82+age*.84,4.7+age*2.7)
   if(age>.52)wall(13+u.id%3,front-.353,3.64,0,3.64,.65)
   if(crack>=0)decals.push({s:s+side*2.16,x:k*(1.72+age*1.6),y:.009,w:.94+age,h:1.28,
     slot:crack,yaw:u.id*1.77,wall:false})
   return age
 }
 function update(s:number,time:number){
   p.reset()
   if(s<entry+4){
     for(const d of decals){
       if(d.s<s-11||d.s>s+53)continue
       const q=d.unit?inShop(d.unit,d.s,d.x):at(d.s,d.x)
       p.frame(q.x,q.z,q.a+d.yaw)
       const i=p.put(sheet,ink,0xffffff,0,d.y,0,d.w,d.h,1,d.wall?0:-Math.PI/2)
       tiles.setXY(i,d.slot%4,3-Math.floor(d.slot/4))
     }
     tiles.needsUpdate=true
     for(const l of leaves){
       if(l.s<s-10||l.s>s+32)continue
       const gust=skitter(l,time,settings.fx&&settings.motion)
       const q=at(l.s+.64*gust,l.x-Math.sign(l.x)*gust*.49)
       const h=.012+.16*gust*(.5+.5*Math.sin(10*time+l.angle))
       const w=l.size
       p.frame(q.x,q.z,q.a+l.angle+gust*3)
       p.put(flat,shade,0xffffff,0,.008,0,w*1.34,w*1.6,1,-Math.PI/2)
       p.put(leaf,dry,l.tint,0,h,0,w,w,w,0,0,Math.min(.86,4*gust)*h*6)
     }
   }
   p.flush()
 }
 return {leaves,shop,water,update}
}
