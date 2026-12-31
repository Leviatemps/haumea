import * as T from 'three'
import {along,center,entry,exit,height,finish,gaps,ramps,spans,type Run} from './course'
import {glass,paint,pavement,random,signs} from './materials'
import {Parts,cube,flat,glow,quad,shadowMaterial} from './geometry'

const iron=0x304355,warm=0xffdb8b,gold=0xff9c18,stone=0xc6b4a1
export async function district(scene:T.Scene){
 const loader=new T.TextureLoader()
 const [skyline,fronts,tree]=await Promise.all(['pudong','facades','plane'].map(async name=>{
   const t=await loader.loadAsync('./assets/shanghai/'+name+'.webp')
   t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 }))
 // Cylindrical horizon follows the camera. Mid-distance towers are real
 // volumes so that near roofs and streets exhibit full parallax.
 const horizon=new T.CylinderGeometry(315,315,352,96,1,true)
 const uv=horizon.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setX(i,1.378+(uv.getX(i)-.5)*3)
 skyline.wrapS=T.MirroredRepeatWrapping
 const sky=new T.Mesh(horizon,new T.MeshBasicMaterial({map:skyline,side:T.BackSide,fog:false}))
 scene.add(sky)
 const buildings=new T.MeshBasicMaterial({map:fronts})
 const windows=glass(skyline.image)
 const tower=new T.MeshBasicMaterial({map:windows})
 const trees=new T.MeshBasicMaterial({map:tree,alphaTest:.47,side:T.DoubleSide})
 const treeShade=new T.MeshBasicMaterial({map:tree,transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide})
 const banners=new T.MeshBasicMaterial({map:signs()})
 const faces=Array.from({length:4},(_,i)=>quad(i/4+.003,(i+1)/4-.003))
 const plates=Array.from({length:8},(_,i)=>quad(i/8+.001,(i+1)/8-.001))
 const shade=shadowMaterial()
 const blocks=new Map<number,{root:T.Group,parts:Parts}>()
 function block(z:number){
   const id=Math.floor(z/52)
   let b=blocks.get(id)
   if(!b){
     const root=new T.Group()
     scene.add(root);b={root,parts:new Parts(root)};blocks.set(id,b)
   }
   return b.parts
 }
 const walk=pavement()
 const stoneFloor=new T.MeshPhongMaterial({map:walk,specular:0x9f907c,bumpMap:walk,bumpScale:.042,shininess:35})
 const paving=new T.PlaneGeometry()
 const tex=paving.attributes.uv
 for(let i=0;i<4;i++)tex.setXY(i,tex.getX(i)*2,tex.getY(i))
 const r=random(7701)
 for(let z=-16;z<entry;z+=8){
   const p=block(z+4),x=center(z+4)
   p.put(paving,stoneFloor,0xfffcf8,x,0,z+4,18,8.008,1,-Math.PI/2)
   for(const sign of [-1,1]){
     const dx=center(z+8)-center(z),side=x+sign*3.86
     p.box(0x887b6f,side,.001,z+4,.22,.006,8+dx*dx/16,0,-Math.atan(dx/8))
     for(let j=0;j<3;j++)p.box(0x3f4544,side+dx*(j-1)/40,.007,z+4+.2*(j-1),.18,.006,.059)
   }
 }
 for(const sign of [-1,1]){
   const a=-sign*Math.PI/2
   for(let z=-13;z<407;z+=10){
     const p=block(z),x=center(z),outer=x+sign*(8.28+.58*r())
     const i=Math.floor(r()*4),h=17+6*r()
     const c=[0xc9ac8c,0x40505f,0x915c49,0xeddac4][i]
     const angle=-Math.atan((center(z+5)-center(z-5))/10)
     p.box(c,outer+sign*6.4,h*.5-1,z,10.6,h+2,12.9)
     p.put(faces[i],buildings,sign<0?0xfffffe:0xdddbd6,outer,h/2,z,10.18,h,1,0,a+angle)
     for(const j of [-1,1]){
       p.box(c,outer+.03*sign+j*angle*5,h*.5,z+j*5.03,.82,h,.32)
       p.box(stone,outer-.16*sign+j*angle*5,2.45,z+j*5.03,.85,4.9,.51)
     }
     for(const y of [h*.27,h-.3,h])p.box(c,outer,y,z,.77,.24,10.22,0,angle)
     if(r()>.3){
       const awning=[0x772828,0x153c3a,0xcdab7e,0x18344b,0xbc301a][Math.floor(r()*5)]
       p.box(awning,outer-sign*.64,3.8,z,1.59,.18,8.4,0,angle,-sign*.24)
       p.box(awning,outer-sign*1.35,3.51,z,.13,.36,8.4,0,angle)
       p.box(warm,outer-sign*.82,3.57,z,.16,.07,7.99,0,angle)
     }
     if(r()>.23){
       const ox=outer-1.11*sign,s=z-3.1,h=3.25+r()*2.9,y=5.1+h*.5,plate=plates[Math.floor(r()*8)]
       p.box(iron,ox,y,s,1.57,h+.15,.32)
       for(const dy of [-1,1])p.box(iron,outer-sign*.49,y+dy*h*.38,s,1.74,.092,.13)
       p.put(plate,banners,0xffffff,ox,y,s-.164,1.49,h,1)
     }
     if(z>400)continue
     const tx=x+sign*(4.45+r()*.48)
     if(r()>.26){
       const size=8+r()*4,ty=z+2
       const offset=.083*size*.86
       p.put(flat,trees,sign>0?0xe2e1cd:0xffffff,tx+offset*Math.cos(.2),size*.5-.07,ty+offset*Math.sin(.2*sign),size*.86,size,1,0,.2*sign)
       p.put(flat,trees,0xdeddc6,tx,size*.5-.065,ty+size*.076*.83,size*.76,size,1,0,1.59)
       p.put(flat,treeShade,0x090d19,tx-2.12,.019,ty-2.99,size*.75,8,1,-Math.PI/2,-.79)
       p.box(0x756759,tx,.135,ty,1.32,.27,1.4)
       p.box(0x352f23,tx,.274,ty,1.14,.032,1.22)
     }else{
       p.rod(iron,tx,2.18,z,.12,4.36,.12)
       p.rod(iron,tx,.49,z,.23,.98,.23)
       for(const k of [-1,1]){
         p.box(iron,tx,4.09,z+k*.39,.068,.07,.83)
         p.ellipse(0xffe6bc,tx,4.38,z+k*.73,.41,.58,.41)
         p.rod(iron,tx,4.65,z+k*.73,.35,.08,.35)
       }
     }
     if(r()<.48){
       p.box(iron,tx,.29,z-2.7,.58,.53,1.76)
       for(let j=0;j<5;j++)p.box(0x945837,tx+j*.136-.265,.57,z-2.7,.12,.08,1.87)
     }
   }
 }
 // The outer edges are shear-matched in 8 m panels. A broad apron
 // beneath keeps the shop thresholds and recessed doorways supported.

 for(let z=-10;z<entry;z+=20)block(z).box(0x8c8177,0,-.17,z,42,.28,20.05)
 for(const {start,end,side} of ramps){
   const y=start<entry?0:height,z=along((start+end)/2),p=block(z)
   p.box(iron,side*2.83,y+1.86,z,.36,3.72,end-start)
   for(const h of [.3,1.66,3.58])p.box(gold,side*2.63,y+h,z,.06,.12,end-start)
   for(let j=-10;j<=10;j+=3)for(const d of [-1,1])
     p.box(gold,side*2.606,y+.99+d*.18,z+j,.06,.13,.61,-d*.61)
   for(let j=-10;j<=10;j+=3)p.box(0xa6cdd6,side*2.63,y+2.55,z+j,.06,1.35,2.8)
 }
 function skyscraper(x:number,z:number,w:number,d:number,h:number){
   const b=block(z)
   b.box(iron,x,h/2-2,z,w,h+4,d)
   const tint=[0xa0b9cc,0xffeddb,0xd6e0e1,0x7797af][Math.floor(r()*4)]
   for(const k of [-1,1]){
     b.put(flat,tower,tint,x+k*(w*.5+.05),h/2,z,d,h,1,0,k*Math.PI/2)
     b.put(flat,tower,tint,x,h/2,z-k*(d*.5+.05),w,h,1,0,k===1?0:Math.PI)
     for(const j of [-1,1])b.box(0x96a8b2,x+k*(w*.5-.12),h/2,z+j*(d*.5-.1),.33,h+.8,.36)
   }
   b.box(0x40556a,x,h+.19,z,w+.14,.45,d+.13)
   b.box(0x90999e,x,h+1,z,w*.55,2,d*.6)
   b.box(0x2d3e51,x,h+2,z,w*.41,1,d*.45)
 }
 for(const k of [-1,1])for(let z=20;z<1080;z+=22){
   if(Math.abs(z-entry)<18)continue
   const open=z>entry&&((z>468&&z<590&&k<0)||(z>636&&z<782&&k>0)||z>850)
   skyscraper(k*(21+r()*16),z,12+r()*13,15+r()*6,z<entry?20+31*r():open?28+31*r():29+90*r())
   if(z>entry)skyscraper(k*(57+r()*18),z+8,19+r()*11,25,open?28+r()*43:32+r()*104)
 }
 for(let z=entry+24;z<1050;z+=36){
   const p=block(z)
   p.box(0x454954,0,-.27,z,190,.25,36.2)
   for(let k=-10;k<=10;k++)p.box(0xffeed3,k*8,-.13,z,.16,.05,12)
   for(let i=0;i<22;i++)p.box([0xe5e4d7,iron,0xcc453f][i%3],(r()-.5)*140,.45,z-17+r()*34,3,1.1,1.6)
 }
 // Paved roof segments end exactly at each jump lip.
 const roof=paint(512,512,p=>{
   p.fillStyle='#949698';p.fillRect(0,0,512,512)
   for(let x=0;x<512;x+=128)for(let y=0;y<512;y+=128){
     p.fillStyle='rgba(25,33,51,'+r()*.22+')';p.fillRect(x,y,127,127)
     p.fillStyle='#39485a';p.fillRect(x,y,1,128);p.fillRect(x,y,128,1)
     p.fillStyle='#d5dadb';p.fillRect(x+1,y+1,125,1)
     for(const dx of [6,121])for(const dy of [6,121]){
       p.fillStyle='#35404d';p.fillRect(x+dx,y+dy,2,2)
     }
   }
 })
 roof.repeat.set(2,2)
 const tiles=new T.MeshPhongMaterial({map:roof,specular:0x808d93,shininess:26})
 const start=[exit+3,...gaps.map(g=>g.end)]
 for(const [i,s] of start.entries()){
   const end=gaps[i]?.start??finish+32
   for(let j=s;j<end;j+=8){
     const l=Math.min(end-j,8),z=along(j)+l/2,p=block(z)
     p.box(0x455b70,0,height*.5-.15,z,10.4,height-.3,l)
     p.box(0x546674,0,height-.15,z,10.5,.29,l)
     p.put(flat,tiles,0xffffff,0,height,z,10.5,l,1,-Math.PI/2)
     for(const k of [-1,1]){
       p.box(0x475465,k*4.92,height+.14,z,.51,.55,l)
       p.box(0xffac29,k*4.92,height+.94,z,.092,.086,l)
       for(let a=-l/2;a<l/2;a+=2.9)p.box(0x6a6e71,k*4.92,height+.57,z+a,.08,.95,.08)
       p.box(0xfaac28,k*3.54,height+.005,z,.076,.01,l)
       if(l>6&&r()<.36){
         p.box(0xb1baba,k*4.19,height+.52,z,1.12,1.04,2.71)
         for(let q=0;q<7;q++)p.box(0x46525c,k*3.615,height+.3+q*.087,z,.05,.044,2.26)
       }
     }
     if(j===s){
       for(const edge of [-1,1]){
         p.box(iron,edge*5.09,height*.5,z-l/2-.14,.29,height,.28)
         p.put(cube,glow,warm,edge*4.86,height-1.55,z-l/2-.19,.092,2.7,.1)
       }
       p.put(flat,tower,0xfffee9,0,height/2-.15,z-l/2-.011,10.41,height-.3,1)
       p.box(0xfeb930,0,height-.15,z-l/2-.03,10.55,.3,.06)
     }
   }
   const z=along(end),p=block(z)
   for(let j=-6;j<=6;j++)p.box(j%2?iron:gold,j*.69,height+.009,z-.51,.72,.016,.84,0,.28)
 }
 for(const span of spans){
   const z=along(span.start+.51*(span.end-span.start)),p=block(z),k=span.side
   // Trussed crane, a real anchor at the centre of its crossbeam.
   for(const a of [-1,1])for(const j of [-1,1])p.box(gold,k*8+a*1.25,48,z+j*1.25,.25,96,.25)
   for(let i=0;i<96;i+=3){
     p.box(0xe38a18,k*8,i,z,2.84,.24,2.84)
     p.box(gold,k*8,i+1.5,z-1.23,.19,4,.18,0,0,i%2?.69:-.69)
   }
   for(const dy of [0,1.6])p.box(gold,k*5,height+32+dy,z,20,.25,1.03)
   for(let i=-5;i<15;i++)p.box(0xe98e20,k*i,height+32.8,z-.45,.22,1.92,.17,0,0,i%2?.59:-.59)
   p.box(iron,0,height+31.85,z,1.42,.84,1.13)
   p.put(cube,glow,warm,0,height+31.48,z-.6,.85,.19,.09)
   p.box(iron,k*7.9,height+30.2,z-2.1,3.1,3.4,2.21)
 }
 const landing=block(along(finish))
 for(let i=0;i<48;i++){
   const a=i*Math.PI/24
   landing.box(0xffdf8f,3.18*Math.cos(a),height+.02,along(finish)-3.18*Math.sin(a),.21,.03,.43,0,-a)
 }
 for(const k of [-1,1]){
   landing.box(0xf6f7ee,k*.95,height+.02,along(finish),.48,.036,3.55)
   landing.box(gold,k*3.8,height+2.64,along(finish),.26,5.28,.38)
 }
 landing.box(iron,0,height+5.23,along(finish),7.8,.47,.44)
 landing.box(0xf6f7ee,0,height+.02,along(finish),2,.036,.47)
 const lift=new T.Group(),car=new Parts(lift),door=new T.Group()
 scene.add(lift);lift.add(door)
 const cabin=block(entry)
 cabin.box(0x18202d,0,-.12,entry,7,.2,6)
 car.box(0x697984,0,-.13,0,7,.25,6.1)
 for(let i=-5;i<=5;i++)car.box(0x495966,i*.58,-.003,0,.012,.004,6)
 for(const i of [-1,1]){
   car.box(iron,i*3.1,.14,0,.22,.32,5.91)
   car.put(cube,glow,warm,i*2.92,0,0,.058,.012,5.91)
   car.box(iron,0,-.003,i*2.45,6.62,.016,.044)
 }
 for(const k of [-1,1]){
   for(const i of [-1,1]){
     car.box(iron,k*3.3,2,i*2.89,.2,4.2,.22)
     car.box(0xc0caca,k*3.28,1.07,i*1.52,.092,.095,3.1)
     cabin.box(iron,k*3.56,32,entry+i*2.87,.22,65,.25)
   }
   car.box(iron,k*3.29,3.95,0,.26,.23,5.9)
   car.put(cube,glow,warm,k*3.19,3.72,0,.046,.054,5.8)
   car.box(iron,k*2.45,2,2.86,1.66,4,.26)
   car.box(0xb4bfbe,k*1.69,1.94,2.68,.083,3.86,.13)
   car.put(cube,glow,warm,k*1.79,1.95,2.68,.032,3.54,.06)
   const half=new T.Group(),panel=new Parts(half)
   panel.box(0x84949c,0,1.94,2.91,1.61,3.88,.16)
   panel.box(iron,-k*.68,1.94,2.81,.043,3.85,.055)
   panel.box(0xb7c0c2,0,1.05,2.79,1.49,.07,.07)
   door.add(half)
 }
 car.box(iron,0,4,0,6.8,.18,6.04)
 const pane=new T.MeshBasicMaterial({color:0x99deff,transparent:true,opacity:.095,depthWrite:false,side:T.DoubleSide})
 for(const k of [-1,1])car.put(flat,pane,0xffffff,k*3.31,2,0,6,4,1,0,Math.PI/2)
 const shadow=new T.Mesh(flat,shade)
 shadow.rotation.x=-Math.PI/2;scene.add(shadow)
 return (g:Run,camera:T.Camera)=>{
   const s=g.distance,z=along(s)
   for(const [i,b] of blocks){
     const d=i*52-z
     b.root.visible=d<202&&d> -91
   }
   lift.position.set(0,Math.min(height,Math.max(0,s-entry)),-entry)
   lift.visible=s<exit+10
   door.children.forEach((v,i)=>v.position.x=(i?1:-1)*(.81+g.door*1.51))
   sky.position.copy(camera.position)
   sky.position.y+=57-Math.min(s-entry>0?(s-entry)*.24:0,16)
   shadow.position.set(center(s)+g.x,.03+lift.position.y,-z)
   shadow.scale.set(1.17,1.65,1)
   shadow.visible=!gaps.some(a=>s>=a.start&&s<a.end)
   shade.opacity=.72-.22*Math.min(1,Math.max(0,g.y))
 }
}
