import {ribbon} from './ribbon'
import {passages} from './passages'
import {covers} from './skateSurface'
import {fallenLeaves} from './patina'
import type {weathering} from './weathering'
import {sunlit,sunSlope} from './daylight'
import {interiors} from './storefront'
import {garage,units,table,type Unit} from './shops'
import {sortingBin,streetscape} from './urban'
import * as T from 'three'
import {entry,at,corners,crossings,streets,slabs,curved} from './avenue'
import {paint,pavement,random,signs} from './materials'
import {Parts,cube,flat,glow,matte,quad,shadowMaterial} from './geometry'

type Block=(s:number)=>Parts
const iron=0x304355,warm=0xffdb8b,gold=0xffa52f,stone=0xc6b4a1
const labels=['南京东路','小笼包','生煎','上海咖啡','茶室','手工面','书店','水果店','外滩','鲜花','地铁','电梯']
function lettering(){
 return paint(1536,768,p=>{
   labels.forEach((s,i)=>{
     const x=(i%3)*512,y=Math.floor(i/3)*192
     p.fillStyle=['#084b65','#9b291b','#f4be66','#276563','#233d42','#a4231d','#283747','#397257','#124965','#f7d8b8','#19426b','#163850'][i]
     p.fillRect(x,y,512,192)
     p.strokeStyle=p.fillStyle=i===2||i===9?'#622e21':'#fff1c8'
     p.lineWidth=4;p.strokeRect(x+11,y+11,490,170)
     p.textAlign='center';p.font='bold 92px "Noto Serif CJK SC",serif'
     p.fillText(s,x+256,y+112,456)
     p.font='bold 25px Arial'
     p.fillText(['NANJING RD (E)','XIAOLONGBAO','SHENGJIAN','SHANGHAI COFFEE','TEA HOUSE','HANDMADE NOODLES','BOOKS','FRESH FRUIT','THE BUND','FLOWERS','METRO','LIFT'][i],x+256,y+155)
   })
 })
}
export function cityBlocks(block:Block,fronts:T.Texture,tree:T.Texture,tower:T.Material,heritage:T.Texture,wear:ReturnType<typeof weathering>,breeze:{value:number}){
 const buildShop=interiors(fronts)
 const traditional=new T.MeshBasicMaterial({map:heritage})
 const junction=streetscape()
 const buildings=new T.MeshBasicMaterial({map:fronts})
 const trees=new T.MeshBasicMaterial({map:tree,alphaTest:.47,side:T.DoubleSide})
 // Soften the projected canopy independently of the visible, crisp leaves.
 const canopy=paint(256,256,c=>{
   c.filter='blur(1.32px)'
   c.drawImage(tree.image,0,0,256,256)
 })
 const treeShade=new T.MeshBasicMaterial({map:canopy,transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide})
 treeShade.onBeforeCompile=shader=>{
   shader.uniforms.breeze=breeze
   shader.fragmentShader='uniform float breeze;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
     vec2 st=vMapUv;
     st.x+=.0045*sin(st.y*13.+breeze)*sin(3.14159*st.x);
     st.y+=.003*sin(st.x*21.-breeze*.67)*sin(3.14159*st.y);
     diffuseColor.a*=texture2D(map,st).a;
   `)
 }
 const banners=new T.MeshBasicMaterial({map:signs()})
 const faces=Array.from({length:4},(_,i)=>quad(i/4+.003,(i+1)/4-.003))
 const plates=Array.from({length:8},(_,i)=>quad(i/8+.001,(i+1)/8-.001))
 const boards=new T.MeshBasicMaterial({map:lettering()})
 const panels=labels.map((_,i)=>{
   const g=quad((i%3+.005)/3,(i%3+.995)/3),uv=g.attributes.uv
   for(let j=0;j<uv.count;j++)uv.setY(j,1-(1+Math.floor(i/3)-uv.getY(j)*.99-.005)/4)
   return g
 })
 const shade=shadowMaterial(),walk=pavement()
 const leafShadow=new T.PlaneGeometry(1,1,6,6)
 const stoneFloor=sunlit(new T.MeshPhongMaterial({map:walk,specular:0x776b5a,specularMap:walk,bumpMap:walk,bumpScale:.094,shininess:29}),'street')
 const r=random(7701)
 const lastShop=[-1,-1]
 function floor(p:Parts,w:number,d:number,x:number,z:number){
   // Keep near-plane clipping local to a tile, even when looking exactly
   // along the X axis. Large single triangles can stretch across the frame.
   const geo=new T.PlaneGeometry(1,1,Math.ceil(w/2),Math.ceil(d/2)),uv=geo.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/8,uv.getY(i)*d/8)
   p.put(geo,stoneFloor,0xfffcf8,x,0,z,w,d,1,-Math.PI/2)
 }
 const parkingSign=new T.MeshBasicMaterial({map:paint(512,96,c=>{
   c.fillStyle='#153756';c.fillRect(0,0,512,96)
   c.fillStyle='#edfbff';c.font='bold 54px sans-serif';c.textAlign='center'
   c.fillText('P   地库出口   EXIT',256,66)
 })})
 function parking(p:Parts,w:number){
   p.box(iron,13.88,10.38,0,10,14.4,w)
   p.put(faces[2],buildings,0xe3e1dd,8.85,10.38,0,w,14.4,1,0,-Math.PI/2)
   p.box(0x141d2a,15,1.51,0,.4,3.3,w)
   p.box(0x202c34,11.86,3.03,0,6.32,.42,w)
   p.put(flat,parkingSign,0xffffff,8.66,3.16,0,4.75,.89,1,0,-Math.PI/2)
   p.box(0x35434c,7.33,.012,0,5,.023,4.5)
   for(const k of [-1,1]){
     p.box(0x596370,11.98,1.44,k*(w+4.4)/4,6.28,2.88,(w-4.4)/2)
     for(let i=0;i<5;i++)p.box(i%2?gold:iron,8.79,.188+i*.364,2.29*k,.22,.364,.26)
     for(let i=0;i<4;i++)p.box(0xefcb72,5.48+i*.89,.027,k*1.86,.52,.017,.096)
     p.put(cube,glow,warm,11,2.79,1.63*k,3.48,.06,.113)
   }
 }
 function storefront(p:Parts,k:number,w:number,z:number,front:number,food:boolean,far=false,local=-1,shopUnit?:Unit){
   const a=-k*Math.PI/2,x=front*k
   const historic=local>=0
   const i=historic?local:Math.floor(r()*4),h=historic?(i<2?12:16)+r()*2:(food?13:18)+r()*6
   const c=(historic?[0x804632,0x935542,0xcaba9e,0xb69b77]:[0xc9ac8c,0x40505f,0x915c49,0xeddac4])[i]
   const sill=shopUnit?3.55:0
   if(shopUnit){
     buildShop(p,shopUnit)
     p.box(c,x+k*5.05,(h+sill)*.5,z,10,h-sill,w+.05)
   }else p.box(c,x+k*5.05,h*.5-1,z,10,h+2,w+.05)
   if(!far)for(const j of [-1,1]){
     const t=z+j*(w*.5+.032)
     p.put(faces[(i+2)%4],buildings,0xcacdd0,x+k*5,h*.5,t,9.98,h,1,0,j>0?Math.PI:0)
     p.box(stone,x+k*5,h*.28,t,10,.21,.23)
   }
   const age=shopUnit?wear.shop(shopUnit):0
   const tint=new T.Color(k<0?0xfffffe:0xdddbd6).lerp(new T.Color(0xb49873),age*.49)
   p.put(faces[i],historic?traditional:buildings,tint.getHex(),x,(h+sill)/2,z,w+.02,h-sill,1,0,a)
   for(const j of [-1,1]){
     p.box(c,x,h*.5,z+j*(w/2-.14),.54,h,.32)
     p.box(stone,x-.16*k,2.45,z+j*(w/2-.14),.64,4.9,.45)
   }
   for(const y of [h*.27,h-.3,h])p.box(c,x,y,z,.77,.24,w,0)
   if(historic){
     const trim=i<2?0x8a7563:0xd9c7aa
     p.box(trim,x,h+.13,z,.91,.26,w+.12)
     p.box(trim,x,h-.18,z,.62,.18,w+.08)
     if(i===2)for(const l of [-1,1]){
       const u=z+l*.179*w
       p.rod(trim,x,h*.593,u,.37,h*.527,.37)
       for(const y of [.331,.852])p.box(trim,x,h*y,u,.61,.29,.57)
     }
     if(i<2){
       const u=z+w*.427*k
       p.rod(iron,x-k*.14,h*.495,u,.095,h*.99,.095)
       for(let j=1;j<5;j++)p.rod(stone,x-k*.14,h*j/5,u,.15,.057,.15)
       if(!far&&r()<.64){
         p.box(iron,x-k*.85,3.98,z,1.65,.064,.073)
         p.rod(gold,x-k*1.41,3.74,z,.046,.53,.046)
         p.ellipse(0x9f281c,x-k*1.41,3.18,z,.538,.724,.538)
         p.rod(gold,x-k*1.41,2.833,z,.212,.064,.212)
         p.rod(0x9b2622,x-k*1.41,2.6,z,.055,.418,.055)
       }
     }
     return
   }
   if(far)return
   if(r()<.7){
     const ah=9+r()*24
     p.box(iron,x+k*6,h+ah/2,z,9,ah,w-.1)
     p.put(flat,tower,0xcacbd0,x+k*1.48,h+ah/2,z,w-.08,ah,1,0,a)
     p.box(0x9ca5a3,x+k*6,h+ah,z,9.3,.51,w+.21)
     p.box(iron,x+k*5,h+ah+1,z,4,2,w*.46)
   }
   if(food||r()>.33){
     const awning=[0x772828,0x153c3a,0xcdab7e,0x18344b,0xbc301a][Math.floor(r()*5)]
     p.box(awning,x-k*.75,3.8,z,1.81,.18,w-.72,0,0,k*.24)
     p.box(awning,x-k*1.56,3.54,z,.15,.37,w-.72)
     p.box(warm,x-k*1.52,3.38,z,.18,.042,w-.77)
     if(food&&r()<.72)for(let l=-1;l<=1;l++){
       const t=z+l*(w*.32)
       p.rod(iron,x-k*1.33,3.31,t,.033,.64,.033)
       p.ellipse(0xbe2716,x-k*1.33,2.92,t,.49,.58,.49)
       p.rod(gold,x-k*1.33,2.64,t,.18,.077,.18)
       p.rod(0xbe2716,x-k*1.33,2.48,t,.045,.32,.045)
     }
   }
   if(r()>.21){
     const ox=x-1.11*k,s=z-w*.33,h=3.04+r()*2.9,y=5.1+h*.5,plate=plates[Math.floor(r()*8)]
     p.box(iron,ox,y,s,1.57,h+.15,.32)
     for(const dy of [-1,1])p.box(iron,x-k*.49,y+dy*h*.38,s,1.74,.092,.13)
     p.put(plate,banners,0xffffff,ox,y,s-.164,1.49,h,1)
   }
   if(!shopUnit){
     const options=(food?[1,2,4,5,7,9]:[3,4,6,9,10,7]).filter(n=>!lastShop.includes(n))
     const shop=options[Math.floor(options.length*r())]
     lastShop[k<0?0:1]=shop
     p.put(panels[shop],boards,0xffffff,x-k*.48,4.72,z,w*.52,1.47,1,0,a)
   }
   for(let j=0;j<2;j++){
     const y=6.28+j*4.25
     if(r()<.48){
       p.box(iron,x-k*.46,y,z,1.22,.19,w*.76)
       for(let n=-5;n<=5;n++)p.box(iron,x-k*1.02,y+.51,z+n*w*.073,.04,1.02,.04)
       p.box(iron,x-k*1.02,y+1,z,.082,.08,w*.76)
       if(r()<.6)p.box(0x405233,x-k*.78,y+.3,z-.26,.43,.45,2)
     }else{
       const u=z+w*.31
       p.box(0xd3cbbc,x-k*.3,y+.94,u,.61,.8,1.28)
       p.rod(0x4f5657,x-k*.62,y+.94,u,.63,.043,.63,0,0,Math.PI/2)
       for(let n=-2;n<=2;n++)p.box(stone,x-k*.66,y+.94+n*.113,u,.05,.028,.71)
     }
   }
 }
 function furniture(p:Parts,k:number,z:number,food:boolean,bin:boolean,unit:Unit){
   // Reserve kerb space on either mirrored route, preserving the random
   // stream for the rest of the block and the café tables behind the kerb.
   const s=unit.s+z
   const reserved=s>70&&s<116||s>470&&s<511||s>258&&s<291||s>139&&s<174||s>376&&s<442||s>612&&s<659||s>677&&s<701||[176,575].some(v=>Math.abs(s-v)<4.2)||
     [223,247].some(v=>Math.abs(s-v-2.5)<3.5)||Math.abs(s-432)<6.6
   const x=k*(4.42+r()*.21)
   const kind=r()
   if(reserved){
     if(!bin&&kind<(food?.21:.50))r()
   }else{
     if(bin){
       sortingBin(p,x,z)
     }else if(kind<(food?.21:.50)){
       wear.leaves.push(...fallenLeaves(unit.s+z,x,unit.id))
       const size=7.6+r()*3.8,offset=.083*size*.86
       p.put(flat,trees,k>0?0xe2e1cd:0xffffff,x+offset*Math.cos(.2),size*.5-.07,z+offset*Math.sin(.2*k),size*.86,size,1,0,.2*k)
       p.put(flat,trees,0xdeddc6,x,size*.5-.065,z+size*.076*.83,size*.76,size,1,0,1.59)
       // Keep the crown pointing away from the sun, even on the east-west avenue.
       const a=Math.atan2(sunSlope.x,sunSlope.z)-p.angle
       const reach=size*.57*Math.hypot(sunSlope.x,sunSlope.z)
       p.put(leafShadow,treeShade,0x090d19,x-reach*Math.sin(a),.019,z-reach*Math.cos(a),
         size*.75,size*.79,1,-Math.PI/2,Math.PI-a)
       p.box(0x756759,x,.135,z,1.12,.27,1.4)
       p.box(0x352f23,x,.274,z,1,.032,1.22)
     }else if(kind<.76){
       p.rod(iron,x,2.18,z,.12,4.36,.12)
       p.rod(iron,x,.49,z,.23,.98,.23)
       for(const l of [-1,1]){
         p.box(iron,x,4.09,z+l*.39,.068,.07,.83)
         p.ellipse(0xffe6bc,x,4.38,z+l*.73,.41,.58,.41)
         p.rod(iron,x,4.65,z+l*.73,.35,.08,.35)
       }
     }else{
       for(const j of [-1,1]){
         p.box(iron,x,.231,z+j*.69,.51,.461,.08)
         p.box(iron,x+k*.258,.655,z+j*.69,.06,.645,.069,0,0,-k*.14)
         p.box(iron,x,.626,z+j*.69,.56,.052,.054)
       }
       for(let j=0;j<3;j++)p.box(0x925434,x+k*(.252+.019*j),.692+.116*j,z,.073,.102,1.85,0,0,-k*.14)
       for(let j=0;j<5;j++)p.box(0x945837,x+j*.136-.265,.54,z,.12,.08,1.87)
     }
     p.put(flat,shade,0xffffff,x,.023,z,1.76,2.67,1,-Math.PI/2)
   }
   // Preserve the street's original random sequence for the next block.
   if(food&&r()<.56)r()
   const plan=table(unit)
   if(plan){
     const {x:tx,z:u,seat,radius}=plan
     const wood=unit.kind===1?0x77402d:0xb67845
     p.rod(iron,tx,.402,u,.083,.786,.083)
     p.rod(iron,tx,.034,u,.5,.056,.5)
     p.rod(wood,tx,.774,u,radius*2,.062,radius*2)
     for(const l of [-1,1]){
       const sz=u+l*.786
       p.rod(iron,tx,.219,sz,.093,.438,.093)
       p.rod(iron,tx,.034,sz,.382,.053,.382)
       p.rod(wood,tx,seat-.031,sz,.454,.062,.454)
       p.rod(0xe4c799,tx-.178*k,.85,u+.068*l,.085,.09,.085)
     }
     if(unit.id%3===0){
       p.rod(iron,tx-.494*k,1.209,u,.043,2.418,.043)
       p.rod(unit.kind?0x16483d:0x9b3327,tx-.494*k,2.406,u,2.207,.109,2.207)
     }
     p.put(flat,shade,0xffffff,tx,.02,u,2.07,3.04,1,-Math.PI/2)
   }
   if(r()<.46){
     const t=z-2.32
     if((unit.id*13)%7<2){
       const w=.69+.38*Math.cos(unit.id)
       p.put(flat,wear.water,0xffffff,k*2.89,.012,t,w,1.32+w,1,-Math.PI/2,Math.sin(unit.id)*.32)
     }
     p.box(0x3a4242,x,.024,t,.81,.039,.41)
     for(let j=-3;j<=3;j++)p.box(0x88867c,x+j*.113,.046,t,.05,.012,.39)
   }
 }
 // The two groups separate on a marked pedestrian crossing.
 for(let j=-5;j<=5;j++){
   const q=at(410+j*.55)
   block(410).frame(q.x,q.z,q.a).box(0xdad7c3,0,.009,0,6.6,.01,.254)
 }
 // Shallow, bolted utility covers. Reuse the block's existing batches.
 for(const {s,length} of covers){
   const q=at(s),p=block(s).frame(q.x,q.z,q.a)
   p.box(0x42494a,0,.005,0,6.32,.01,length)
   for(let j=-1;j<=1;j++){
     const x=2.09*j
     p.box(0x818989,x,.012,0,2.07,.008,length-.054)
     for(const side of [-1,1]){
       for(const end of [-1,1])p.rod(iron,x+.93*side,.019,(length/2-.12)*end,.062,.007,.062)
       for(let n=0;n<6;n++)p.box(0x60696b,x+.46*side,.018,(n-2.5)*length*.115,.79,.006,.029,0,.18*side)
     }
   }
 }
 passages(block)
 for(const [from,to] of streets){
   const n=Math.round((to-from)/10),w=(to-from)/n
   for(const {mid,depth} of slabs(from,to)){
     const q=at(mid),p=block(mid).frame(q.x,q.z,q.a)
     if(curved(mid-depth/2,mid+depth/2)){
       // Use the very same cross sections at cell boundaries, including
       // the inner edge. A tangent-aligned box would leave triangular gaps.
       const {n,geo}=ribbon(mid,depth)
       p.put(geo,stoneFloor,0xfffcf8,0,0,0,1,1,1,-Math.PI/2)
       for(const k of [-1,1])for(let i=0;i<n;i++){
         const s=mid-depth/2+i*depth/n
         const a=at(s,k*3.48),b=at(s+depth/n,k*3.48)
         p.frame((a.x+b.x)/2,(a.z+b.z)/2,Math.atan2(b.x-a.x,b.z-a.z))
         p.box(0x887b6f,0,.002,0,.16,.007,Math.hypot(b.x-a.x,b.z-a.z)+.004)
       }
     }else{
       floor(p,19,depth,0,0)
       for(const k of [-1,1])p.box(0x887b6f,k*3.48,.002,0,.16,.007,depth)
     }
   }
   for(let j=0;j<n;j++){
     const s=from+(j+.5)*w,b=block(s)
     const food=s>143&&s<305||s>467&&s<589
     for(const k of [-1,1]){
       const lot=j+(k===1?1:0)
       const local=s>311&&!food?(lot%4===1?-1:2+lot%2):food?(lot%5<3?lot%2:-1):lot%4===1?3:-1
       const unit=units.find(u=>u.s===s&&u.side===k)!
       const q=unit.frame
       b.frame(q.x,q.z,q.a)
       if(unit===garage){
         parking(b,unit.width)
         continue
       }
       storefront(b,k,unit.width,0,8.85,food,false,local,unit)
       const bin=(j*3+Math.round(from)+(k>0?2:0))%7===0||j===n-1&&k===-1
       if(s<entry-13)furniture(b,k,-Math.sign(unit.offset)*(.72+r()*.62),food,bin,unit)
     }
   }
 }
 // Continue the other arms of each junction into the neighbourhood.
 for(const c of corners){
   const p=block(c.s).frame(c.x,c.z,c.a)
   const d=c.radius
   floor(p,2*d,2*d,0,0)
   for(let i=0;i<6;i++){
     const s=c.start+1.7+i*3.68,q=at(s)
     const b=p.frame(q.x,q.z,q.a)
     for(const k of [-1,1]){
       b.box(0x79594b,k*3.49,.008,0,.14,.012,2.6)
       b.box(gold,k*3.49,.019,0,.12,.015,1.36)
     }
   }
   p.frame(c.x,c.z,c.a)
   // Square off the four corners, including the inside of the turn.
   for(const k of [-1,1])for(const j of [-1,1]){
     p.box(stone,k*11.47,8,j*11.47,4.12,16,4.12)
     p.put(faces[k===j?2:1],buildings,0xffffff,k*11.47,8,j*9.39,4.1,16,1,0,j<0?Math.PI:0)
     p.put(faces[k===j?2:1],buildings,0xffffff,k*9.39,8,j*11.47,4.1,16,1,0,-k*Math.PI/2)
     for(let f=0;f<3;f++)p.box(iron,k*11.47,4.1+f*5.8,j*11.47,4.4,.28,4.4)
   }
   {
     const x=-c.side*7.64,l=-1
     p.rod(iron,x,2.05,l*3.24,.15,4.1,.15)
     p.put(panels[c.side>0?0:8],boards,0xffffff,x,3.74,l*3.24,4.51,1.43,1)
   }
   for(let i=-1;i<=1;i++){
     const x=i*2.35,z=7.9
     p.box(iron,x,.99,z,1.9,1.98,.31)
     p.box(0x62615e,x,.14,z,2.1,.26,.9)
     p.box(gold,x,1.97,z,1.91,.068,.36)
     for(const k of [-1,1])p.put(cube,glow,0xffab29,x,.99+k*.27,z-.166,.87,.23,.03,0,0,-k*c.side*.68)
   }
   for(const dir of [0,-c.side*Math.PI/2]){
     p.frame(c.x,c.z,c.a+dir)
     floor(p,19,60,0,d+30)
     for(const k of [-1,1])for(let i=0;i<6;i++)storefront(p,k,10,d+5+10*i,8.85,false,true)
     // Stagger the skyline at the end of the side street.
     for(const j of [-1,0,1]){
       const h=j===0?16:j>0?32:22
       p.put(faces[j+2],buildings,0xb5c6cd,j*11,h/2,d+59,11.02,h,1)
     }
   }
 }
 for(const [index,c] of crossings.entries()){
   const q=at(c.s),p=block(c.s).frame(q.x,q.z,q.a)
   junction(p,index)
   for(const k of [-1,1]){
     p.box(0xffffff,k*5.4,.002,k*2.9,.35,.01,5.22)
     for(let j=0;j<12;j++)p.box(0xddd8c7,k*(9+j*5.6),.001,2.9,2.88,.006,.083)
     for(let j=0;j<11;j++)p.box(0xddd8c7,k*(9+j*5.6),.001,-2.9,2.88,.006,.083)
     p.frame(q.x,q.z,q.a+k*Math.PI/2)
     for(const l of [-1,1])for(let j=0;j<5;j++)storefront(p,l,11,23+j*11,6.12,false,true,j%3===0?(index===1?0:2)+Number(l>0):-1)
     p.put(flat,tower,0xc9d2d3,0,20,73,28,40,1)
     p.frame(q.x,q.z,q.a)
   }
 }
 // Last few metres give the cabin a grounded threshold.
 const p=block(entry-6).frame(0,entry)
 floor(p,19,13,0,-9.5)
 for(const k of [-1,1])floor(p,6,6,k*6.45,0)
 // A solid jamb hides the joint between the lobby and the glass shaft.
 for(const k of [-1,1]){
   p.box(iron,k*3.464,2.05,-3.02,.22,4.1,.26)
   p.put(cube,glow,warm,k*3.361,2.04,-3.162,.046,4.02,.033)
   for(let i=0;i<5;i++)p.box(iron,k*(3.74+i*1.2),2.24,-3.08,.066,4.5,.093)
   p.box(iron,k*6.22,.13,-3.09,5.27,.26,.18)
 }
 p.box(iron,0,4.42,-3.08,7.22,.69,.43)
 p.put(panels[11],boards,0xffffff,0,4.45,-3.31,2.18,.74,1)
 for(const k of [-1,1]){
   p.box(iron,k*6.22,2.24,-2.76,5.26,4.48,.51)
   p.put(flat,tower,0xc0dfec,k*6.22,2.29,-3.04,5.12,4.28,1)
 }
}
