import type {Footing} from './footfalls'
import {mineralField,relief,weather} from './relief'
import {leafAtlas,limb} from './sprays'
import {foliage,nursery} from './foliage'
import {courts,frontage,opening,passages,portalFrame} from './urban'
import {districts,quarter,impressions,patchData,roadMaterial,type Mark} from './patina'
import {furnish,residentialHeight,type WindowSeat} from './windows'
import {isHazard} from './hazards'
import {festival} from './festivals'
import {cargoShapes,domesticLine,freight,oakGrain,displace,type Bundle} from './freight'
import {pennants,workshops,marketStall,stallX} from './quarter'
import {crossings,clearCrossing,moving} from './course'
import {terraces} from './life'
import {silk,fabricTrail,type Cloth} from './silk'
import {pavement} from './pavement'
import {brickwork,smoke,type Flue} from './hearth'
import {arno} from './arno'
import {ground,ridge,fall,roofs} from './roofs'
import * as T from 'three'
import {belfry,chapel,cupolaPanel} from './inlay'
import {plasterMaterial,palazzo,ironwork} from './houses'
import {masonry,paint,sandstone,paving,random,tiles,roofCourse} from './paint'
import {finish,sector,junction,split,center,level,makeRoute,offset,swapGate,type Branch,type Item,type LinenContact,type Contact} from './course'
const pi=Math.PI
const milk=0xffefd7,jade=0x465e54,rose=0xb65a43,ochre=0xc28b5b,coal=0x443938,wood=0x895032,gold=0xffbd47
const wall=[0xe9ac77,0xffdda1,0xe4b98e,0xd18a58,0xffdfbb]
type Instance={matrix:T.Matrix4,tint:number,finish:number,detail:boolean,bundle?:Bundle,mark?:Mark}
// The arcade visits remove all obstacles. Cover the missing two-metre
// panels for these shots only, with the same shear as the adjacent paving.
export function arcadePaving(scene:T.Scene,gaps:Item[],cube:T.BufferGeometry,paving:T.Material){
 const tiles=gaps.filter(o=>o.kind==='gap'&&sector(o.s)===9&&!o.branch)
 const panels=new T.InstancedMesh(cube,paving,tiles.length)
 panels.visible=false
 panels.receiveShadow=true
 tiles.forEach(({s},i)=>{
   const a=s-1,b=s+1
   const matrix=new T.Matrix4().makeScale(15,.38,2.008)
   matrix.elements[8]=center(a)-center(b)
   matrix.elements[9]=level(a)-level(b)
   matrix.setPosition((center(a)+center(b))/2,(level(a)+level(b))/2-.19,-s)
   panels.setMatrixAt(i,matrix)
   panels.setColorAt(i,new T.Color(districts[quarter(s,0)].stone))
 })
 scene.add(panels)
 return panels
}

export function city(scene:T.Scene,bake:boolean,mobile:boolean,motion:boolean,flow:T.Texture,mirror:T.IUniform,seats:WindowSeat[]=[],footing?:Footing){
 const fabrics:Cloth[]=[]
 const shade=bake?pavement():null
 const rng=random(803),stacks:{s:number,x:number}[]=[]
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,8,6),cone=new T.ConeGeometry(.5,1,8)
 const coil=new T.TorusGeometry(.44,.054,5,16).rotateX(-Math.PI/2)
 const drum=new T.CylinderGeometry(.5,.5,1,8)
 const arch=new T.Shape()
 arch.moveTo(-.5,0);arch.lineTo(-.5,1);arch.lineTo(.5,1);arch.lineTo(.5,0)
 for(let i=0;i<=24;i++)arch.lineTo(.5*Math.cos(pi*i/24),.83*Math.sin(pi*i/24))
 const arcade=new T.ExtrudeGeometry(arch,{depth:1,bevelEnabled:false})
 arcade.translate(0,0,-.5)
 const triangle=new T.Shape()
 triangle.moveTo(-.5,0);triangle.lineTo(0,1);triangle.lineTo(.5,0);triangle.closePath()
 const gable=new T.ExtrudeGeometry(triangle,{depth:1,bevelEnabled:false})
 gable.translate(0,0,-.5)
 const leaf=new T.OctahedronGeometry(.5),fruit=new T.IcosahedronGeometry(.5,0)
 const street=palazzo(),rail=new T.PlaneGeometry()
 const dirt=new T.PlaneGeometry().rotateX(-Math.PI/2)
 const canopy=foliage(mobile)
 canopy.material.map=leafAtlas()
 const geometry={bough:canopy.geo,olive:canopy.olive,cypress:canopy.cypress,limb:limb(),coil,dirt,...cargoShapes(),street,rail,cube,ball,cone,drum,arcade,gable,leaf,fruit}
 const roof=tiles(),stone=masonry(),boards=masonry(true)
 const road=roofCourse()
 const walk=boards.clone();walk.repeat.y=.375
 const mats=[null,roof,stone,boards,null,null,null,null,paint(256,256,p=>{
   p.fillStyle='#ffedcc';p.fillRect(0,0,256,256)
   p.fillStyle='#af2530';p.font='210px serif';p.textAlign='center';p.fillText('⚜',128,200)
 }),road,paving(),walk,chapel(),cupolaPanel(),belfry(),ironwork(),brickwork(),sandstone(),oakGrain()].map(map=>new T.MeshLambertMaterial({map}))
 for(const i of [9,10,11])shade?.receive(mats[i])
 const green=mats.push(canopy.material)-1
 const soil=mats.push(roadMaterial())-1
 const plaster=plasterMaterial()
 const field=mineralField()
 relief(mats[9],.74)
 relief(mats[10],.98)
 relief(mats[11],.66)
 if(!mobile){
   relief(mats[2],.54)
   relief(mats[17],.62)
   relief(mats[3],.48)
 }
 weather(mats[10],field,'street')
 weather(mats[11],field,'timber')
 weather(mats[9],field,'ramp')
 weather(plaster,field,'wall')
 weather(mats[2],field,'wall')
 weather(mats[17],field,'wall')
 mats[15].alphaTest=.4;mats[15].side=T.DoubleSide
 const chunks=new Map<string,{geo:T.BufferGeometry,mat:T.MeshLambertMaterial,items:Instance[],s:number,gate:number,line:boolean,alternate:boolean|undefined}>()
 let baseHeight=0
 let shear:number[]|null=null
 let gate=0,line=false,alternate:boolean|undefined
 const temp=new T.Object3D()
 function add(kind:keyof typeof geometry,x:number,y:number,s:number,w:number,h:number,d:number,tint:number,tex=0,rx=0,ry=0,rz=0,bundle?:Bundle,mark?:Mark){
   const facade=tex>=4&&tex<=7
   const zone=Math.floor(s/40),key=(gate?'gate'+gate+'_'+alternate+'_'+line:zone)+'_'+kind+'_'+(facade?'wall':tex)
   let batch=chunks.get(key)
   if(!batch){batch={geo:geometry[kind],mat:facade?plaster:gate?mats[tex].clone():mats[tex],items:[],s:zone*40+20,gate,line,alternate};chunks.set(key,batch)}
   temp.position.set(x,y+baseHeight,-s);temp.rotation.set(rx,ry,rz,'YXZ');temp.scale.set(w,h,d);temp.updateMatrix()
   if(shear){temp.matrix.elements[8]=shear[0];temp.matrix.elements[9]=shear[1]}
   const detail=mobile&&!gate&&!bundle&&(Math.max(w,h,d)<.51||kind==='coil'||kind==='dirt')
   batch.items.push({matrix:temp.matrix.clone(),tint,finish:tex-4,detail,bundle,mark})
 }
 const box=(x:number,y:number,s:number,w:number,h:number,d:number,c:number,tex=0,rx=0,ry=0,rz=0)=>add('cube',x,y,s,w,h,d,c,tex,rx,ry,rz)
 const {vine,tree:plant}=nursery(
   (x,y,s,w,h,d,c,a=0)=>add('bough',x,y,s,w,h,d,c,green,0,a),
   (x,y,s,w,h,d,c)=>add('fruit',x,y,s,w,h,d,c),
   (x,y,s,w,h,d,c,tex,rx,ry,rz)=>add('limb',x,y,s,w,h,d,c,tex,rx,ry,rz),
   (x,y,s,w,h,d,c,a=0)=>add('olive',x,y,s,w,h,d,c,green,0,a))
 function tree(x:number,y:number,s:number,h:number,lemon:boolean){
   plant(x,y,s,h,lemon)
   shade?.crown(x,s,y-ground(s,0),h,false)
 }
 function post(x:number,s:number,y:number,h:number,w=.14,c=wood){box(x,y+h/2,s,w,h,w,c)}
 function roofTop(x:number,y:number,s:number,w:number,d:number){
   const pitch=.237+.155*(.5+.5*Math.sin(21.3*x+4*s))
   const rise=w*.5*Math.tan(pitch)
   add('gable',x,y-.08,s,w*.92,rise,d-.16,0xba825d,2)
   for(const side of [-1,1]){
     box(x+side*w*.25,y+rise*.5,s,w*(.5/Math.cos(pitch)+.021),.24,d+.46,0xffefde,1,0,0,-side*pitch)
     box(x+side*w*.5,y-.1,s,.24,.31,d+.4,0x84472d)
   }
   box(x,y+rise+.12,s,.34,.25,d+.58,rose)
 }
 const sources:Flue[]=[]
 function stack(x:number,y:number,s:number){
   if(Math.abs(x)<4.2&&Math.abs(ground(s,x)-y)<.4)stacks.push({x,s})
   if(!gate&&Math.abs(x)<4.2)shade?.project(x,s,.86,.92,0,1.95)
   box(x,y+.74,s,.78,1.56,.84,0xffffff,16)
   box(x,y+.23,s,.92,.28,.96,0xab6446,2)
   box(x,y+1.32,s,.86,.074,.9,0xc1896c)
   box(x,y+1.44,s,.92,.13,.98,0x793d2e)
   box(x,y+1.53,s,.99,.09,1.03,0xe9bf91)
   box(x,y+1.78,s,.61,.41,.69,0x231e21)
   for(const d of [-1,1]){
     box(x+d*.34,y+1.78,s,.12,.43,.83,ochre)
     box(x,y+1.79,s+d*.38,.092,.42,.11,ochre)
     box(x+d*.255,y+2.104,s,.59,.109,1.07,0xd18a56,9,0,0,-d*.32)
   }
   box(x,y+2.22,s,.15,.13,1.13,0xb45639)
   if(!gate&&Math.sin(s*3+x)>.05)sources.push({x,y:y+2.18,s})
 }
 function cypress(x:number,y:number,s:number,h:number){
   const r=random(Math.floor(671*s+116*x)),height=h*(.945+.12*r())
   const width=Math.min(3.4,height*(.166+.079*r()))
   const base=height*(.082+r()*.096)
   add('limb',x,y+height*.21,s,width*.19,height*.43,width*.19,0x765838,18)
   shade?.crown(x,s,y-ground(s,0),height,true)
   add('cypress',x,y+base,s,width,height-base,width*(.84+.26*r()),[0x567743,0x66834b,0x5d7846][Math.floor(r()*3)],green,0,r()*6.28)
 }
 const herbRng=random(2453)
 function pot(x:number,y:number,s:number,scale:number,small=false){
   const h=scale
   add('drum',x,y+h*.247,s,.49*h,.49*h,.49*h,0xb85731)
   add('drum',x,y+h*.434,s,.61*h,.103*h,.61*h,0xd58455)
   add('drum',x,y+h*.49,s,.51*h,.04*h,.51*h,0x563320)
   for(let j=0;j<(small?9:21);j++){
     const a=j*2.39,d=.28*herbRng(),l=.27+herbRng()*.49
     const dx=Math.cos(a)*d*h,dz=Math.sin(a)*d*h
     add('leaf',x+dx,y+h*(.48+l*.36),s+dz,.15*h,h*l,.126*h,[0x536720,0x38551c,0x729331,0x879a3b][j%4],0,0,a,-d*3)
     if(j%4===0)add('leaf',x+dx*1.6,y+h*(.5+l*.72),s+dz*1.6,.105*h,.126*h,.105*h,j%3?0xd54738:0xffc457)
   }
 }
 function loggia(side:number,s:number){
   const x=side*5.06,y=ground(s,4)-.66
   if(side>0)shade?.project(x+2.09,s,5.86,10,4.52,4.97)
   // Crossarms grow from the columns and stop outside the playable lanes.
   for(const at of s===4?[s-1.5,s+4.5]:[s+4.5]){
     const pole=x-side*.9
     box(pole,y+3.26,at,2.24,.076,.082,wood)
     add('ball',pole-side*1.14,y+3.26,at,.165,.165,.165,gold)
     fabrics.push({x:pole-side*.17,y:y+3.25,s:at,w:1.55,h:2.5,pattern:s<100?(side===1?0:1):s<200?2:3})
   }
   const c=0xeed1a0
   box(x+side*2.56,y-7,s,5.75,14,9.3,0xffedde,5)
   box(x+side*2.45,y,s,5.68,.37,9.51,c,2)
   box(x+side*.94,y+.28,s,1.14,.2,9.3,c,2)
   box(x+side*.04,y+.47,s,.47,.86,9.3,c,2)
   box(x+side*.04,y+.929,s,.66,.136,9.56,0xffdeaa)
   for(let i=0;i<4;i++){
     const a=s-4.5+3*i
     add('drum',x,y+1.6,a,.45,3.2,.45,c)
     for(const [w,u] of [[.62,.99],[.53,2.95],[.68,3.1],[.81,3.23]])box(x,y+u,a,w,.139,w,0xffdeaa)
     if(i!==3){
       add('arcade',x,y+3.26,a+1.5,3,1.51,.465,c,2,0,pi/2)
       pot(x-side*.12,y+1,a+.56,.75);pot(x,y+1,a+2.42,.58)
     }
   }
   for(let j=0;j<10;j++)box(x+side*1.87,y+4.78,s-4.5+j,5.24,.21,.23,wood)
   box(x+side*2.09,y+5.33,s,5.86,.22,10,0xfff0d7,1,0,0,side*.18)
   box(x+side*4.77,y+2.86,s,.44,5.69,9.4,0xffeecc,4)
   if(s!==137&&s!==525)vine(x-side*.29,y+4.79,s+.22, s===4||s===19?8.7:5.8,side,s===4||s===110||s===467)

 }
 for(const [d,s] of terraces)loggia(d,s)
 function house(x:number,y:number,s:number,w:number,d:number,close:boolean,streetSide=0){
   if(close)y=residentialHeight(s,Math.sign(x),y)
   const h=Math.min(17,y+21)
   const quarterId=sector(s),index=Math.floor(rng()*4)
   const plasterIndex=(quarterId===4||quarterId===9||quarterId===7)?[0,2,2,3][index]:
     quarterId===3||quarterId===6?[0,1,1,3][index]:index
   // Reserve an open, street-facing corner above the first loggia.
   const finish=4+(close&&s===22&&x<0?1:plasterIndex)
   const detailed=close&&x!==0
   const formal=(streetSide||close)&&(s===22||s===122||s>=600&&y-level(s)>10.2)
   const faceSide=streetSide||Math.sign(x)
   const face=x-faceSide*w*.5
   if(formal){
     // Rusticated quoins and deep contrasting string courses distinguish
     // a stone merchant palace from the rendered houses beside it.
     for(const side of [-1,1]){
       for(let j=0;j<14;j++){
         const width=j%2?.54:.81
         box(face,y-(j+.5)*h/14,s+side*(d-width)/2,.23,h/14-.029,width,j%3?0xd4ae80:0xbb905e,17)
       }
     }
     for(const row of [0,1,2,3]){
       const z=y-h*row/4
       box(x,z-.12,s,w+.43,.213,d+.41,0xe3c598)
       box(x,z-.27,s,w+.23,.102,d+.24,0x714939)
     }
     for(let j=0;j<11;j++)box(face-faceSide*.17,y-.38,s+d*(j-5)/12,.35,.245,.31,0xcaa474)
     if(s===22||s===122){
       const z=s-d/2-.145
       for(const side of [-1,1])for(let n=0;n<11;n++)
         box(x+side*w*.456,y-(n+.5)*h/11,z,.55,h/11-.036,.21,0xcda577,17)
       box(x,y-h*.25+.1,z,.99,1.05,.184,milk,8)
     }
   }
   // Rotate one corner mesh to serve both sides of the street.
   if(detailed&&x>0)add('street',x,y-h/2,s,d,h,w,0xffffff,finish,0,-pi/2)
   else add(detailed?'street':'cube',x,y-h/2,s,w,h,d,0xffffff,finish)
   if(y-h> -20)box(x,(y-h-21)*.5,s,w,y-h+21,d,ochre,2)
   box(x,y-.16,s,w+.43,.32,d+.34,0x754533)
   roofTop(x,y,s,w+.7,d+.4)
   if(streetSide)furnish({x,y,s,w,h,d,finish:finish-4,side:streetSide,balcony:false},box,fabrics,seats)
   if(close){
     box(x,y-h*.51,s,w+.26,.21,d+.28,0xffdbac)
     if(rng()<.64)stack(x+w*.28,y+w*.046,s+1)
     const balcony=rng()<.48
     if(!detailed)return finish-4
     const side=-Math.sign(x),edge=x+side*w*.5
     // Stone sills and cornices line up with the window reveals even where
     // building heights change on the descent to the river.
     for(const row of [0,192]){
       for(const col of [-156,0,156]){
         const z=s+col*d/512
         for(const [dy,width,thick,c] of [[146,96,.12,0xecc99c],[21,101,.15,0xffdbad],[27,90,.085,0x936748]]){
           const cy=y-h*(row+dy)/768
           box(edge,cy,z,.38,thick,d*width/512,c)
           box(x+col*w/512,cy,s-d*.5,w*width/512,thick,.36,c)
         }
       }
     }
     furnish({x,y,s,w,h,d,finish:finish-4,side:-side,balcony},box,fabrics,seats)
     if(balcony){
       const a=edge+side*.49,front=edge+side*1.03,base=y-148*h/768
       const len=d*.78
       box(a,base,s,1.21,.19,len,milk,2)
       for(let j=0;j<7;j++){
         const chip=(j+Math.floor(s))%5===0
         box(front,base-.12,s+len*(j-3)/7,chip?.136:.17,chip?.083:.126,len/7-.014,chip?0x9a7452:ochre)
       }
       add('rail',front,base+.58,s,len,.99,1,0xffffff,15,0,side*pi/2)
       for(const end of [-1,1]){
         const z=s+end*(len*.5-.05)
         box(a,base+.99,z,1.1,.07,.07,coal)
         for(let j=0;j<=5;j++)post(edge+side*j*.207,z,base,1.06,.06,coal)
         box(a,base-.48,z-end*.46,.14,1.31,.19,ochre,0,0,0,-side*.87)
         pot(a,base+.095,z-end*.45,.91,true)
         pot(a,base+.095,z-end*1.07,.59,true)
       }
       box(front,base+1.07,s,.092,.084,len,coal)
     }
   }
   return finish-4
 }
 function tower(x:number,s:number,y:number,h:number,w:number,marble=false){
   const top=y+h
   box(x,top-h/2,s,w,h,w,marble?0xffffff:0xc39a77,marble?14:2)
   for(let i=0;i<5;i++){
     const a=y+h*(i+.5)/5
     if(marble){
       const ledge=y+h*i/5
       for(const [dy,width,depth,c] of [[0,.5,.16,jade],[.16,.65,.16,milk],[.33,.24,.14,rose]])
         box(x,ledge+dy,s,w+width,depth,w+width,c)
       for(const u of [-1,1])for(const v of [-1,1]){
         const cx=x+u*w*.482,cs=s+v*w*.482
         add('drum',cx,a,cs,.56,h/5,.56,milk)
         add('drum',cx,ledge+.56,cs,.63,.24,.63,jade)
       }
     }else for(const side of [-1,1]){
       if(side===1)box(x,a+h*.095,s,w+.31,.23,w+.31,ochre)
       for(let j=-1;j<=1;j++){
         const at=j*w*.227
         box(x+at,a,s+side*w*.51,w*.127,h*.095,.1,coal)
         box(x+side*w*.51,a,s+at,.1,h*.095,w*.127,coal)
         box(x+at,a-h*.06,s+side*w*.51,w*.18,.18,.17,rose)
       }
     }
   }
   if(marble){
     box(x,top-.46,s,w+.55,.18,w+.55,jade)
     box(x,top+.39,s,w+1,.19,w+1,jade)
     for(const side of [-1,1])for(let i=-6;i<=6;i++){
       const off=i*w/12
       box(x+side*(w/2+.24),top+.71,s+off,.16,.53,.14,milk)
       box(x+off,top+.71,s+side*(w/2+.24),.14,.53,.16,milk)
     }
     for(const side of [-1,1]){
       box(x+side*(w/2+.24),top+.98,s,.2,.16,w+.82,milk)
       box(x,top+.98,s+side*(w/2+.24),w+.82,.16,.2,milk)
     }
   }
   box(x,top,s,w+.83,.59,w+.83,milk)
   if(!marble){
     for(let i=-2;i<=2;i++)for(const d of [-1,1]){
       box(x+i*w*.22,top+.65,s+d*w*.46,.5,.9,.52,ochre)
       box(x+d*w*.46,top+.65,s+i*w*.22,.52,.9,.5,ochre)
     }
     box(x,top+1.5,s,w*.62,3,w*.62,0xc99565)
     add('cone',x,top+4,s,w,2.4,w,rose)
     post(x,s,top+4.75,2.25,.17,coal)
     add('ball',x,top+7,s,.36,.36,.36,gold)
   }
 }
 function duomo(x:number,s:number){
   const base=13,r=11
   const oct=(y:number,h:number,radius:number,c:number)=>add('drum',x,y,s,2*radius,h,2*radius,c,0,0,pi/8)
   oct(1,24,r,milk)
   for(const y of [5,7,8,12,12.6,13])oct(y,.28,r+.23,y===12.6?milk:jade)
   for(let i=0;i<8;i++){
     const a=i*pi/4,dx=Math.sin(a),dz=-Math.cos(a)
     const panel=(y:number,h:number,tex:number)=>{
       box(x+r*.938*dx,y,s+r*.938*dz,8.48,h,.19,0xffffff,tex,0,a)
     }
     panel(.48,12.41,12);panel(9.78,5.23,13)
     const angle=a+pi/8
     for(const [radius,width,c] of [[11,.71,jade],[11.17,.43,milk]])
       add('drum',x+radius*Math.sin(angle),3.5,s-radius*Math.cos(angle),width,18.6,width,c)
     for(let j=-5;j<=5;j++){
       box(x+r*.954*dx+j*.74*Math.cos(a),12.54,s+r*.954*dz+j*.74*Math.sin(a),.28,.45,.34,milk,0,0,a)
     }
   }
   oct(12.88,.27,r+.7,milk)
   const radius=(t:number)=>r*(1-.89*t**1.67)
   const profile=Array.from({length:21},(_,i)=>new T.Vector2(radius(i/20),.7*i))
   const map=roof.clone();map.repeat.set(10,4)
   const shell=new T.Mesh(new T.LatheGeometry(profile,8,pi/8),new T.MeshLambertMaterial({map,color:0xdf956d}))
   shell.position.set(x,base+baseHeight,-s);shell.castShadow=shell.receiveShadow=true;scene.add(shell)
   for(let i=0;i<20;i++){
     const a=i/20,b=(i+1)/20
     for(let j=0;j<8;j++){
       const angle=j*pi/4+pi/8,dh=radius(a)-radius(b),rad=(radius(a)+radius(b))/2
       add('cube',x+rad*Math.sin(angle),base+.7*(i+.5),s-rad*Math.cos(angle),.47,Math.hypot(.7,dh)+.04,.45,milk,0,-Math.atan2(dh,.7),angle,0)
     }
   }
   for(const side of [-1,1]){
     const ax=x+side*7.04,as=s-8.5
     add('drum',ax,-3.3,as,6.7,14,6.7,milk)
     add('drum',ax,3.8,as,7,.35,7,jade)
     add('ball',ax,4,as,6.88,5.48,6.88,0xffd0b6,1)
     add('drum',ax,4,as,7.27,.19,7.27,milk)
     post(ax,as,6.51,.94,.33,milk)
     for(let j=0;j<8;j++){
       const a=j*pi/4+pi/8
       box(ax+3.12*Math.sin(a),-.3,as-3.12*Math.cos(a),2.52,7.57,.14,0xffffff,12,0,a)
       add('drum',ax+3.35*Math.sin(a-pi/8),-.36,as-3.35*Math.cos(a-pi/8),.24,8.25,.24,milk)
     }
   }
   oct(26.87,.24,2.1,jade);oct(27.1,.41,1.94,milk);oct(29.93,.26,1.78,milk);oct(28.55,2.5,1.22,coal)
   for(let i=0;i<8;i++)post(x+Math.cos(i*pi/4)*1.21,s+Math.sin(i*pi/4)*1.21,27,3,.32,milk)
   add('cone',x,31,s,3.54,3,3.54,milk);post(x,s,32,1.68,.12,gold)
   add('ball',x,32.74,s,.92,.92,.92,gold)
   box(x,33.6,s,.85,.1,.1,gold)
   return shell
 }
 const dome=duomo(15.7,84);tower(-10.8,73,-9,34,5.6,true)
 tower(-13,163,-12,33,5.5)
 tower(-14,357,-15,28,5)
 tower(14,490,-8,26,4.2,true)
 tower(-12,592,-10,31,5.7)
 // A tiled city on both sides, with an open river corridor on the east.
 for(let i=2;i<580;i+=10)for(const d of [-1,1]){
   const river=d===1&&i>181&&i<417
   const road=level(i)
   const monument=i>=57&&i<=101||i>=143&&i<=173||i>339&&i<374||i>471&&i<503||i>575&&i<610
   if(river&&i===192){
     for(let k=0;k<5;k++){
       const x=21+10*k
       house(x,-6+Math.sin(k*2)*2,429,10,9.3,false)
     }
   }
   if(!river&&!monument&&!terraces.some(([side,s])=>d===side&&Math.abs(i-s)<9.7)){
     const bank=i>=188&&i<=413
     const w=6.7+rng()*3.84
     const distance=bank?10:4.7+rng()*3.2
     const dist=i===22&&d<0||i===42&&d>0?4.94:distance
     const y=road+(bank?7+rng()*6:-5.5+rng()*7.8)
     const court=courts.find(c=>c.side===d&&Math.abs(c.s-i)<(c.s===29?6:8))
     const depth=8.32+1.52*Math.abs(Math.sin(i*28.7+d))
     const edge=court?13.25:dist
     house(d*(edge+w/2),y,i,w,depth,true)
     if(!bank&&rng()<.34&&!court)cypress(d*(edge-.58),-14,i+3,y+16.5)
   }
   for(let row=0;row<3;row++){
     const x=river?73+row*13:24+row*13
     const y=road-4+rng()*10+row*1.65
     if(row===0&&monument&&d===1&&i<106)continue
     house(d*(x+rng()*3),y,i,10+rng()*3,8.1+1.56*Math.cos(i*3+d+row),false)
     if(row===2&&rng()<.28)tower(d*(x+5),i,y-2,9+rng()*7,4.3)
   }
 }
 // Narrow paved streets at the base of the roof canyons. The raised
 // bridge and open water keep their existing beds below the quay.
 for(const [a,b] of [[-24,154],[452,606]]){
   for(let t=a;t<b;t+=10){
     box(0,-14.25,t,43,.5,10,0xa9a2a3,10)
     for(const side of [-1,1]){
       box(5.04*side,-13.93,t,1.25,.25,10,0xb69c81,2)
       if(t%3===0){
         box(4.96*side,-11,t,1.56,.13,4,0xb56141,0,0,0,-side*.19)
         for(const z of [-1.85,1.85])post(5.66*side,t+z,-13.86,2.77,.1)
       }
     }
   }
 }
 // Scatter in the local frame of each panel, with its exact shear.
 // Only loose items far below ankle height can reach the running lanes.
 const tracks=new Set<number>()
 function dress(x:number,y:number,s:number,b:Branch,width:number,timber:boolean,dx:number,dy:number){
   const keep=shear,k=quarter(s,b),pick=random(2173*s+471*b)
   for(const m of impressions(s,b,width,timber)){
     if(m.kind==='rut')tracks.add(s)
     const u=x+m.dx+dx*m.ds,v=y+dy*m.ds,z=s+m.ds
     footing?.deposit(s,b,u,m)
     shear=[-dx*m.d,-dy*m.d]
     add('dirt',u,v+(m.kind==='rut'?.009:.013),z,m.w,1,m.d,0xffffff,soil,0,0,0,undefined,m.kind)
     shear=null
     if(Math.abs(m.dx)<1.25||m.kind==='rut'||m.kind==='pool'||pick()>.59)continue
     const n=1+Math.floor(pick()*3)
     for(let j=0;j<n;j++){
       const t=(pick()-.5)*m.d*.57,l=(pick()-.5)*m.w*.6
       const a=u+l+t*dx,h=v+t*dy,c=z+t,angle=pick()*pi
       if(k===2&&m.kind==='mud'&&!timber&&s%5<2){
         const size=.11+pick()*.123
         add('fruit',a,h+.024,c,size,size*.41,size*.88,j%2?0x62412d:0x49332b,0,.12,angle)
       }else if(k===2&&m.kind==='hay'){
         const size=.094+pick()*.052
         add('fruit',a,h+size*.39,c,size,size,size,[0xb2411f,0xc97925,0x829339][j%3],0,0,angle)
         add('leaf',a+.037,h+size*.77,c,.1,.036,.055,0x6a752c,0,.2,angle)
       }else if(m.kind==='moss'||m.kind==='leaves'||m.kind==='flowers'){
         const green=m.kind==='moss',length=green?.11+pick()*.17:.03
         add('leaf',a,h+length*.32,c,.078,length,.182,green?0x67772b:k===4?0xdb9959:0x986226,0,0,angle,green?pick()-.5:0)
       }else if(m.kind==='lime'||m.kind==='gravel'||m.kind==='marble'){
         const size=.084+pick()*.149
         add('fruit',a,h+.021,c,size,size*.46,size*.67,k===5?0x917156:0xe5ccab,0,.23,angle)
       }else if(m.kind==='chips'||m.kind==='sawdust'){
         box(a,h+.021,c,.134+pick()*.19,.043,.081,j%2?0xa1683e:0xd19d61,0,Math.atan(dy),angle)
       }
     }
   }
   shear=keep
 }
 // Leave an opening through every layer at each jump.
 const gaps=makeRoute().filter(o=>o.kind==='gap')
 const walkPanels=arcadePaving(scene,gaps,cube,mats[10])
 function panel(a:number,b:number,path:Branch,w:number,roof:boolean,planks:boolean){
   const s=(a+b)/2,x=center(s,path),y=(level(a,path)+level(b,path))/2
   const rise=level(b,path)-level(a,path),pitch=Math.atan2(rise,b-a)
   const len=Math.hypot(b-a,rise)+.025
   if(gaps.some(o=>o.branch===path&&Math.abs(o.s-s)<1.5))return
   footing?.panel(s,path,roof?'tile':planks?'wood':'stone')
   if(roof){
     const peak=ridge(s)
     box(x,peak-9.78,s,8.48,17.74,b-a,0xffe6cb,4)
     for(const side of [-1,1]){
       const pitch=Math.atan((ground(b,2.31)-ground(a,2.31))*.5)
       box(side*2.31,ground(s,2.31)-.26,s,4.76,.295,len+.07,0xd78f66,9,pitch,0,-side*Math.atan(fall(s,1)))
       box(side*4.44,ground(s,4.44)-.42,s,.24,.31,len+.06,0x71412b,0,pitch)
     }
     return
   }
   const h=planks?.28:.36
   if(!planks&&!roof&&w===17.2)box(-9.65,y-4,s,2.1,8,b-a,0xffffff,10)
   const profile=districts[quarter(s,path)]
   box(x,y-h/2,s,w,h,len,planks?profile.plank:profile.stone,planks?11:10,pitch)
   dress(x,y+h*.5*(1/Math.cos(pitch)-1),s,path,w,planks,0,rise/(b-a))
   if(!planks)box(x,y-9.16,s,w-.18,17.92,b-a,0xffe6cb,4)
   for(const side of [-1,1]){
     const edge=x+side*(w/2-.06)
     if(planks){
       if(a===276||a===324||a===208||a===448)post(edge,b,level(b,path)-15,15.95,.16)
       box(edge,y-.06,s,.19,.3,len+.11,wood,0,pitch)
       post(edge,a,level(a,path)-15,15.95,.16)
       box(edge,y+.85,s,.1,.1,len+.15,wood,0,pitch)
     }
   }
 }
 for(let a=0;a<600;a+=2){
   if(a>=220&&a<354){
     // Both paths start on a single paved quay. The raised walkway splits
     // off only where the two lanes have enough physical clearance.
     if(a<248||a>=326)panel(a,a+2,0,17.2,false,false)
     else{
       panel(a,a+2,-1,10.96,false,false)
       panel(a,a+2,1,6.65,false,true)
     }
   }else{
     // The procession marches through a paved extension of the square.
     if(a>=388&&a<416)continue
     const scaffold=a>=154&&a<210||a>=416&&a<452
     const roof=a<154||a>=452&&a<584
     panel(a,a+2,0,a>=210&&a<388?17.2:7.1,roof,scaffold)
   }
 }
 // Chimneys sit inside the slope instead of along a straight parapet.
 for(let s=5;s<584;s+=5+Math.floor(rng()*8)){
   if(s>150&&s<457||gaps.some(o=>Math.abs(o.s-s)<3))continue
   const x=(rng()<.5?1:-1)*(3.22+rng()*.73)
   if(rng()<.73&&!fabrics.some(o=>Math.abs(o.x-x)<1.5&&Math.abs(o.s-s)<1.2))stack(x,ground(s,x)-.22,s)
 }
 // Lines of hand-dyed laundry over side terraces, outside the jump envelope.
 for(const [side,s] of [[1,6],[-1,22],[1,34],[-1,54],[1,124],[-1,473],[1,515],[-1,557]]){
   const x=4.25*side,y=ground(s,3)-.32
   box(x,y-5.06,s,1.5,10,6.6,0xffe6c1,6)
   box(x,y,s,1.65,.23,6.76,0xbb6e43,3)
   if(side>0)shade?.project(x,s,.12,5.3,1.61,2.64,127)
   for(const d of [-1,1])post(x,s+d*3,y,3.4,.109)
   for(let k=0;k<8;k++){
     const z=k*.75-2.625,h=3+z*z*.036
     box(x,y+h,s+z,.04,.04,.785,0x5c4027,0,Math.atan(.072*z))
     if(k===2||k===5)continue
     const w=.59+herbRng()*.12,l=.87+herbRng()*.64
     fabrics.push({x,y:y+h,s:s+z,w,h:l,side:true,pattern:k%2?7:6,dye:[milk,0xf4d39c,0x9c5844,0x658e98][(k+s)%4],slope:.072*z*w/l})
     for(const clip of [-1,1])box(x,y+h,s+z+clip*.232,.07,.159,.05,wood)
   }
   pot(x-side*.32,y+.113,s+2.18,.83)
 }
 function stall(x:number,s:number,y:number,n:number,f=x< -4?1:-1){
   shade?.project(x,s,2.62,4.01,2.28,2.82,106)
   const goods=random(Math.imul(s,58153)^n)
   if(s>1000&&n%3!==1&&Math.sin(n*387+s)>.15){
     const z=s-2.37,u=x+f*.42,h=level(z)
     add('drum',u,h+.19,z,.57,.38,.57,0x80502d)
     for(let j=0;j<6;j++){
       const size=.58+j*.032
       add('coil',u,h+.041+j*.068,z,size,.72,size,j%2?0xb6743a:0xdfa457)
     }
     add('drum',u,h+.37,z,.632,.046,.632,0x502f1f)
     for(let j=0;j<9;j++){
       const r=j<7?.208:.083
       add('fruit',u+r*Math.cos(.8976*j),h+(j<7?.426:.498),z+r*Math.sin(.8976*j),
         .161,.146,.155,(n+j)%4?0xcd8721:0x929239)
     }
   }
   const red=[0xa63826,0x39686b,0xb07419,0x7f3638][n%4]
   for(const a of [-1,1])for(const b of [-1,1])post(x+a*.89,s+b*1.78,y,2.81-f*a*.16,.096)
   for(let i=0;i<9;i++){
     const faded=Math.sin(317*s+4*i)>.44
     const c=i%2?(faded?0xe0c791:milk):(faded?new T.Color(red).lerp(new T.Color(0xbf926a),.28).getHex():red),at=s-1.8+i*.45
     box(x,y+2.74,at,2.62,.08,.455,c,0,0,0,-f*.19)
     const sag=.044*Math.sin(s*.43+i*1.31)
     box(x+f*1.25,y+2.32+sag/2,at,.09,.38-sag,.45,c)
     add('ball',x+f*1.25,y+2.15+sag,at,.11,.253,.46,c)
     box(x+f*1.303,y+2.165+sag,at,.018,.034,.45,gold)
   }
   box(x,y+.43,s,1.66,.86,3.54,0xbd845c,3)
   if(n%3===1){
     for(let j=-1;j<2;j++){
       const z=s+j*1.05
       box(x+f*.863,y+.51,z,.082,.86,.848,[0x872d2c,0x264f56,0x8e5732][j+1])
       for(const d of [-1,1])box(x+f*.91,y+.51,z+d*.365,.018,.86,.029,gold)
       for(let i=-1;i<=1;i++)box(x+f*.91,y+.34,z+i*.237,.021,.129,.129,gold,0,pi*.25)
     }
   }
   box(x,y+.847,s,1.78,.089,3.68,0xb27146)
   for(const d of [-1,1])box(x,y+.45,s+d*1.71,1.79,.139,.11,wood)
   for(let j=-1;j<2;j++){
     const a=s+j*1.1
     if(n%3===1){
       const count=1+Math.floor(goods()*4)
       const dye=[0x77313a,0xd5a052,0x255259,0xa34227,0xd5c4a4,0x504764]
       for(let r=0;r<count;r++){
         const width=1.285+goods()*.192,z=a+.09*(goods()-.5)
         const color=dye[(r+n+j)%6],h=y+.962+r*.148
         box(x,h,z,width,.144,.935,color)
         add('drum',x+f*width*.493,h,z,.143,.94,.143,color,0,pi/2)
         for(const d of [-1,1])box(x+f*(width*.5+.061),h,z+d*.359,.019,.135,.036,0xe6c085)
       }
       if(count<3){
         for(const d of [-1,1]){
           const h=y+1.045+count*.148
           add('drum',x,h,a+d*.191,.304,1.33,.304,dye[(n+j+3+d)%6],0,0,0,pi/2)
           add('drum',x+f*.667,h,a+d*.191,.099,.031,.099,wood,0,0,0,pi/2)
         }
       }
     }else{
       add('drum',x+f*.194,y+1,a,1.06,.23,1.06,0x8c4c26)
       add('drum',x+f*.194,y+1.107,a,1.12,.071,1.12,0xcf8953)
       for(let k=0;k<15;k++){
         const angle=2.4*k+.21*goods(),r=.093*Math.sqrt(k),u=x+f*.194+r*Math.cos(angle),v=a+r*Math.sin(angle)
         const h=y+1.312-r*.45+.037*goods()
         add('fruit',u,h,v,.192,.208,.18,[0xe68521,0x8fa531,0xb13024][(j+n+3)%3])
         if(k%2===0)add('leaf',u+.035,h+.095,v,.1,.041,.093,0x586c27)
       }
     }
   }
   if(n%2===0&&n%3!==1)pot(x-f*.53,y+.9,s-1.46,.75)
 }
 for(let i=0;i<15;i++){
   const s=219+i*8
   stall(-8.98,s,-11,i)
   if(s>248&&s<323){
     stall(-.62,s+2,-11,i+1)
   }
 }
 // Festive ribbons strung between the stall frames above the jump arc.
 for(const s of [252,284,316]){
   for(const side of [-1,1]){
     post(-5+side*4.01,s,-11,5.66,.102)
     add('ball',-5+side*4.01,-5.27,s,.188,.225,.188,gold)
   }
   for(let j=0;j<16;j++){
     const dx=(j-7.5)*.5,h=-5.97+.036*dx*dx
     box(-5+dx,h,s,.534,.03,.046,wood,0,0,0,Math.atan(.072*dx))
     const height=.51+.11*(j%2)
     fabrics.push({x:-5+dx,y:h,s,w:.411,h:height,pennant:true,pattern:[4,6,7,5][j%4],slope:.072*dx*.411/height})
   }
 }
 const waterfront:{top:number,facade:number}[]=[]
 const shops:{x:number,height:number,facade:number}[]=[]
 // Ponte Vecchio, three low segmental arches with projecting workshops.
 for(let i=0;i<3;i++){
   const x=18.5+20*i
   add('arcade',x,-17.2,368,20,5.7,9,0xf2bc84,2)
   box(x-10,-17.3,368,2.55,11.4,11,0xf1c192,2)
   box(x,-11.3,368,20,.62,9.7,milk)
   for(let j=-1;j<=1;j++){
     if(i===1&&j===0)continue
     const h=4+rng()*3.4,finish=Math.floor(rng()*4)
     shops.push({x:x+j*6.6,height:h,facade:finish})
     box(x+j*6.6,-11+h*.5,368,6.6,h,10.6,0xffedde,4+finish)
     box(x+j*6.6,-10.97,362.68,6.66,.25,.49,wood)
     box(x+j*6.6,-11+h-.15,362.68,6.66,.27,.39,0x85482d)
     roofTop(x+j*6.6,-11+h,368,7,10.8)
     for(const side of [-1,1])box(x+j*6.6+side*2,-12.1,363.3,.27,2.9,.34,wood,0,.7)
   }
 }
 for(const s of [212,226,240,337,349,362,374,383]){
   box(8.05,-10.51,s,1,.97,2.4,0xe6c591,2)
   if(s===362||s===374)continue
   post(8.05,s,-11,4.14,.135)
   add('ball',8.05,-6.8,s,.22,.24,.22,gold)
   box(8.05,-7.03,s+.58,.086,.091,1.38,wood)
   fabrics.push({x:8.05,y:-7.04,s:s+.63,w:1.21,h:1.53,side:true,pattern:0})
 }
 for(const side of [-1,1]){
   for(let j=0;j<4;j++){
     const a=341+j*11
     if(side===1&&j===2)continue
     const x=side*7.68
     box(x,-10.51,a,1.04,.98,8,0xe5ccab,2)
     box(x,-9.984,a,1.26,.15,8.17,milk)
     for(const e of [-1,1])pot(x,-9.9,a+e*2.7,.84)
   }
 }
 for(const side of [-1,1]){
   for(let i=0;i<5;i++){
     const s=572+i*6
     box(side*5.28,3.4,s,1,6.8,1,milk,2)
     box(side*5.28,6.65,s,1.38,.55,1.4,ochre)
     if(i<4)add('arcade',side*5.28,6.9,s+3,6,3,.95,milk,2,0,pi/2)
     cypress(side*8,0,s,8)
   }
   box(side*4,2.26,591,1.66,4.55,1.5,milk,2)
   box(side*3.94,3.54,589.98,1.23,1.75,.09,milk,8)
 }
 add('arcade',0,4.55,591,9.65,3,1.42,milk,2)

 // Elevated cloisters open towards the running roof. Their planted beds
 // and arcades share a masonry base all the way down to the lower street.
 for(const {s,side:d} of courts){
   const y=ground(s,3)-1.44,x=d*8.81,span=s===29?4.1:8.6
   box(x,y-7.52,s,8.74,15,span,0xf7cf9f,2)
   box(x,y-.07,s,9,.21,span,0xe6b77f,10)
   box(d*4.52,y+.36,s,.44,.84,span,0xbd8659,17)
   box(d*4.52,y+.838,s,.54,.128,span+.16,milk)
   for(const sign of [-1,1]){
     box(x,y+.28,s+sign*(span/2-.17),8.56,.63,.36,ochre,17)
     box(x,y+.636,s+sign*(span/2-.17),8.6,.105,.43,milk)
   }
   const back=d*11.83,bays=span>5?3:2
   for(let j=0;j<=bays;j++){
     const z=s+(j/bays-.5)*(span-.4)
     post(back,z,y,3.2,.32,0xc38a61)
     box(back,y+3.16,z,.68,.22,.62,milk)
     if(j<bays)add('arcade',back,y+3.2,z+(span-.4)/(2*bays),(span-.4)/bays,1.31,.53,milk,2,0,pi/2)
   }
   box(back+d*.6,y+4.57,s,2.52,.23,span+.2,0xffedde,1,0,0,d*.17)
   box(d*12.98,y+2.42,s,.36,4.84,span,0xbb8154,2)
   for(let j=0;j<(span>5?2:1);j++){
     const u=d*(6.36+2.3*j),z=s+(span>5?1.67-3.18*j:0)
     add('drum',u,y+.26,z,1.92,.55,1.92,0xb97142)
     add('drum',u,y+.536,z,2.07,.166,2.07,0xd78f58)
     add('drum',u,y+.63,z,1.83,.08,1.83,0x56391e)
     tree(u,y+.61,z,j?5.36:3.72+(s%3)*.28,j===0)
   }
   if(s!==29)vine(d*4.38,y+.81,s,span*.81,d,s===137||s===536)
 }
 // The keystones follow the same ellipse as the underside of the vault.
 // Nothing protrudes into the camera or the jump envelope.
 for(const p of passages){
   const {at:s,depth,half,style,rise}=p,{x,y,spring,top}=portalFrame(p)
   const fort=style==='fort',garden=style==='garden',gallery=style==='loggia'
   const tint=fort?0xbb8665:garden?0xffefcf:style==='brick'?0xb95638:gallery?0xf2c682:0xd9a37a
   const stone=fort?0xc6a37a:0xffe1b4
   const texture=style==='brick'?16:fort?17:2
   const pier=fort?2.16:garden?.97:1.41
   const sideX=half+pier*.5
   const face=s-depth*.5,outer=2*(half+pier)
   shade?.project(x,s,outer,depth,spring-y,top-y)
   shade?.project(x,s,outer,depth,0,0,175)
   for(const d of [-1,1]){
     const a=x+d*sideX
     box(a,(y-21)*.5,s,pier,y+21.15,depth,tint,texture)
     if(gallery){
       for(const end of [-1,0,1]){
         const z=s+end*(depth-.76)*.5
         add('drum',a,y+2.24,z,.79,4.51,.79,stone,17)
         for(const [h,w] of [[.23,1.11],[.53,.96],[4.01,.92],[4.31,1.22]])
           box(a,y+h,z,w,.299,w,stone,17)
       }
     }else{
       box(a,y+2.19,s,pier,4.68,depth,tint,texture)
       for(let j=0;j<7;j++){
         box(a,y+.331+j*.584,face-.088,pier+.06,.564,.224,j%2?stone:tint,17)
       }
     }
     box(a,spring-.092,s,pier+.24,.254,depth+.36,stone,17)
     box(a,spring+rise/2,s,pier,rise,depth,tint,texture)
     if(garden||gallery)vine(a,spring+.81,s,depth*.79,d,garden)
   }
   add('arcade',x,spring,s,half*2,rise,depth,tint,texture)
   const n=half>6?29:19
   for(let j=0;j<n;j++){
     const a=(j+.5)*pi/n,sn=Math.sin(a),cs=Math.cos(a)
     const u=half+.19,v=rise*.83+.18
     const angle=Math.atan2(-v*cs,u*sn)
     const size=Math.hypot(u*sn,v*cs)*pi/n
     const key=j===(n-1)/2
     box(x+u*cs,spring+v*sn,face-.119,size*.975,key?.713:.433,key?.48:.31,key||j%2?stone:0xc79569,17,0,0,angle)
   }
   box(x,top+.036,s,outer+.37,.227,depth+.56,stone)
   if(fort){
     box(x,top+1.29,s,outer,2.52,depth,tint,17)
     for(let j=-4;j<=4;j++){
       box(x+j*1.41,top+3.14,face+.34,.81,1.26,.78,tint,17)
       if(j%2)box(x+j*1.42,top+1.22,face-.03,.172,1.16,.11,coal)
     }
   }else if(!garden){
     const n=gallery?5:3,w=(outer-.76)/n
     for(let j=0;j<=n;j++){
       const u=x+w*(j-n*.5)
       post(u,face+.38,top+.13,1.91,.355,stone)
       post(u,s+depth*.5-.38,top+.13,1.91,.355,stone)
       if(j<n)for(const d of [-1,1])add('arcade',u+w/2,top+2.02,s+d*(depth*.5-.38),w,1.22,.44,tint,texture)
     }
     for(const d of [-1,1])box(x+d*(outer/2-.36),top+1.63,s,.38,3.23,depth-.73,tint,texture)
     box(x,top+.49,face+.35,outer,.83,.49,tint,texture)
     box(x,top+.94,face+.35,outer+.08,.14,.59,stone)
     box(x,top+3.23,s,outer+.1,.214,depth+.16,wood)
     roofTop(x,top+3.38,s,outer+.68,depth+.57)
   }else{
     box(x,top+.27,s,outer,.53,depth,ochre,17)
     vine(x+half,top+.47,s,depth,1,true)
     for(let j=-3;j<=3;j++)pot(x+j*2.18,top+.55,face+.7,1.61)
   }
   if(!garden){
     const h=fort?1.53:.63
     box(x,top+h,face-.21,1.29,1.45,.23,rose)
     box(x,top+h,face-.34,1.09,1.25,.08,milk,8)
   }
 }
 // Approach the cathedral again from the high corniche.
 const summit=3935,cupolaX=center(summit)-17.5
 baseHeight=level(summit)-9
 const summitDome=duomo(cupolaX,summit)
 baseHeight=0
 box(cupolaX,0,summit,21,48,21,milk,2)
 // Beyond the prologue, each deck is sheared along its longitudinal axis.
 // Exact endpoint heights keep the surface closed on curves and gradients.
 const landings=[1545,1605,1785,1895,1935]
 const extendedGaps=new Set(gaps.map(o=>o.s+':'+o.branch))
 function deck(a:number,b:Branch,width:number,texture:number,rail:boolean){
   const s=a+1
   if(extendedGaps.has(s+':'+b))return
   const x0=center(a,b),x1=center(a+2,b),x=(x0+x1)/2
   const y0=level(a,b),y1=level(a+2,b),y=(y0+y1)/2
   const k=sector(s),timber=texture===11
   footing?.panel(s,b,texture===9?'tile':timber?'wood':'stone')
   shear=[x0-x1,y0-y1]
   const profile=districts[quarter(s,b)]
   const base=texture===9?0xffffff:timber?profile.plank:profile.stone
   box(x,y-.19,s,width,.38,2.008,base,texture)
   dress(x,y,s,b,width,timber,(x1-x0)*.5,(y1-y0)*.5)
   if(!timber)box(x,y-9.37,s,width-.18,18,2,0xd1a481,2)
   for(const d of [-1,1]){
     const edge=x+d*(width/2-.09)
     const square=opening(s)
     if(square>0&&!b){
       // Widen the paving out to the corners, retaining each panel's
       // longitudinal shear and a common edge where the road bends.
       const wing=1+6*square
       box(edge+d*wing/2,y-.194,s,wing+.14,.38,2.01,base,texture)
       box(edge+d*wing/2,y-8.36,s,wing,16,2,0xdfb287,2)
     }
     box(edge,y+.018,s,.18,.072,2.018,timber?ochre:k===9?jade:milk)
     if(k===5&&!b){
       // A recessed stable court replaces the battlements at each
       // entry or exit. Keep the same shear as the adjoining roadway.
       const yard=d===1&&[2579,2599,2907].find(at=>Math.abs(s-at)<=5)
       if(yard){
         box(edge+4.74,y-.21,s,9.52,.4,2.01,0xd3a877,10)
         box(edge+4.74,y-9.16,s,9.52,17.55,2.01,0xcc9264,2)
         box(edge+9.36,y+1.95,s,.37,4,2.02,0xc89068,2)
         box(edge+6.34,y+4.01,s,6.9,.26,2.01,0xae5d37,9)
         box(edge+3.06,y+3.79,s,.22,.33,2.01,wood,3)
         if(Math.abs(s-yard)===4){
           for(const lift of [0,5.8]){
             box(edge+3.06+lift,y+1.86,s,.32,3.8,.34,wood,3)
             box(edge+3.06+lift,y+.29,s,.53,.58,.52,milk,2)
           }
           box(edge+6,y+3.71,s,6.28,.25,.34,wood,3)
           box(edge+9.09,y+1.56,s,.25,3.12,1.97,wood,3)
         }
         continue
       }
       // The bed, coping and merlon share the same two endpoints, even
       // as the road spreads around the tower fork.
       const u=x0+d*(3.55+5*split(a)+1.08),v=x1+d*(3.55+5*split(a+2)+1.08)
       shear=[u-v,y0-y1]
       const wallX=(u+v)*.5
       box(wallX,y-9.08,s,2.38,19.5,2.01,0xd4a379,2)
       box(wallX,y+.74,s,2.46,.22,2.01,0xf2cda4)
       shear=[(u-v)*.54,(y0-y1)*.54]
       box(wallX,y+1.25,s,2.23,.84,1.08,0xffe6c6,17)
       shear=[x0-x1,y0-y1]
     }else if(!b&&width===11.2){
       // Interrupted copings leave the workshops open at pavement level.
       if(!workshops.some(w=>w.side===d&&Math.abs(w.s-s)<6)){
         box(edge,y+.269,s,.394,.596,2.01,0xd7b18b,17)
         box(edge,y+.577,s,.471,.108,2.01,0xffe6c6)
         if(a%6===0){
           shear=null
           const u=x0+d*(width/2-.09)
           box(u,y0+.33,a,.464,.743,.464,0xe3bd98,17)
           box(u,y0+.735,a,.536,.091,.536,0xffe6c6)
           shear=[x0-x1,y0-y1]
         }
       }
     }else if(!b&&(k===2||k===4||k===9)&&clearCrossing(s,4)&&!split(s)&&square<.44){
       box(edge,y+.23,s,.38,.54,2.01,0xd2ab82,17)
       box(edge,y+.54,s,.46,.12,2.01,0xf4d4a0)
     }else if(k===3&&d===-1&&b!==1){
       // Curb and pavement against the ground floors on the landward bank.
       box(edge-2.95,y-.12,s,6,.37,2.01,0xd4bea4,10)
       box(edge-2.95,y-3.1,s,6,5.75,2.01,0xb9987e,2)
     }else if(rail&&!(k===3&&d===1&&landings.includes(s))){
       box(edge,y+.84,s,.114,.13,2.02,timber?wood:ochre)
       if(a%4===0){
         shear=null
         post(x0+d*(width/2-.09),a,y0-.35,1.34,.16,timber?wood:milk)
         shear=[x0-x1,y0-y1]
       }
     }
   }
   shear=null
   if(timber&&a%8===0)for(const d of [-1,1])post(x0+d*(width/2-.32),a,y0-31,30.74,.35)
 }
 for(let a=388;a<416;a+=2)deck(a,0,11.2,10,false)
 for(const d of [-1,1])for(const s of [390,402,414]){
   const y=level(s)
   post(d*5.49,s,y,4.27,.125)
   add('ball',d*5.49,y+4.32,s,.203,.228,.203,gold)
   box(d*5.49,y+4.074,s+.718,.081,.079,1.58,wood)
   fabrics.push({x:d*5.49,y:y+4.06,s:s+.72,w:1.291,h:1.932,side:true,pattern:s===402?0:1})
 }
 for(let a=600;a<finish;a+=2){
   const k=sector(a),f=junction(a)
   // Paved loading yard around the vats, then a scaffold crossing,
   // followed by the guild court and its marching ground.
   const court=a>=600&&a<640||a>=748&&a<864||a>=930&&a<968
   const landing=a>=3844&&a<3896||a>=3922&&a<3974
   const planks=a>=2906&&a<2918||k===1&&!court||k===6||k===8&&a<4350
   const tex=planks?11:k===7||k===8?9:10
   if(f&&a>=f.at+28&&a<f.at+f.length-28){
     deck(a,-1,7,tex,true)
     deck(a,1,7,11,true)
   }else{
     const wide=court||landing||k===2||k===4||k===9
     const width=7.1+10*Math.max(split(a),split(a+2))
     deck(a,0,Math.max(width,court||landing?11.2:wide?15:7.1),tex,!wide&&(!f||split(a)===0&&split(a+2)===0))
   }
 }
 // Side streets continue beyond the carriage, between corner houses.
 for(const s of crossings){
   if(s<600)continue
   const x=center(s),y=level(s)
   for(const side of [-1,1]){
     const setback=3.25+1.89*Math.sin(s*3+side)
     box(x+side*16,y-.2,s,17.1,.4,6.6,0xe4cdb0,10)
     box(x+side*16,y-9,s,17,17.3,6.5,0xb99377,2)
     for(const z of [-1,1]){
       const u=x+side*(11.8+setback)
       house(u,y+7+3*rng(),s+z*6.6,7.8,6.3,false,side)
       box(u,y+.17,s+z*3.13,8,.35,.37,milk)
       box(u-side*3.9,y+1.52,s+z*5, .28,3.04,1.65,wood,3)
       add('gable',u-side*3.91,y+3.03,s+z*5,2.08,.54,.39,ochre,2,0,pi/2)
     }
   }
 }
 // Landmark silhouettes and roadside furniture use the original city atlas.
 for(let s=605;s<finish;s+=10){
   const k=sector(s),y=level(s),x=center(s),i=(s-605)/10
   const forkSpace=5*Math.max(split(s-6),split(s+6))
   const spacious=k===2||k===4||k===9
   for(const d of [-1,1]){
     const edge=x+d*(spacious?6.1+forkSpace:4.7+forkSpace)
     const block=frontage(s,d)
     if(d===-1&&Math.abs(s-summit)<21)continue
     const bank=k===3&&d===1
     if(bank){
       // Arno embankment, coping stones and dark water marks.
       const top=-6+rng()*8
       waterfront.push({top,facade:house(49,top,s,10,9.99,false)})
       box(45,-12.07,s,9,5.1,10.02,0xc09372,2)
       box(44.93,-12.65,s,9.25,1.17,10.03,0x646653,2)
       box(44.91,-9.43,s,9.46,.32,10.04,0xf4d4a8)
       if(i%3===0)box(40.42,-11.2,s,1,3.88,1.37,0xad8065,2)
       if(i%9===1)cypress(42,-9.28,s,6+2*rng())
       if(i%8===2)for(let j=0;j<14;j++)
         box(40-j*.33,-11.21-j*.129,s,.44,3.74-j*.258,3.1,0xdac29a,2)
     }else if(clearCrossing(s,8.2)){
       if(d===1&&block.roof>y+3&&k!==3)shade?.project(block.x,s,block.w,block.d,0,block.roof-y,133)
       if(k!==3)house(block.x,block.roof,block.at,block.w,block.d,false,d)
       else house(block.x+d*6,block.roof,s,block.w,block.d,false)
       if(k===2||k===4||k===9||block.alley){
         const door=block.front-d*.23
         box(door,y-1.6,block.at,.49,8.6,block.d,0xd3a477,17)
         if(!forkSpace){
           box(door-d*.28,y+1.39,block.at,.23,2.87,1.85,wood,18)
           for(const sign of [-1,1])post(door-d*.37,block.at+sign*1.04,y-.9,3.98,.271,milk)
           box(door-d*.37,y+3.06,block.at,.49,.263,2.67,ochre)
         }
       }
     }
     if(i%7===0&&!bank)tower(block.x+d*8,s,y-12,20+rng()*18,5,i%3===0)
     if(k===1||k===6){
       if((s<761||s>786)&&!workshops.some(a=>a.side===d&&Math.abs(a.s-s)<9)&&(i+(d===-1?1:0))%3!==0){
         for(const z of [-3,3])post(edge,s+z,y-16,23,.32)
         for(const height of [-2,2,5])box(edge,y+height,s,.42,.3,7.3,wood,3)
         box(edge,y+1,s,.24,.2,9,ochre,0,.76)
         if(k===6){
           box(edge+d*2,y+7,s,6,.42,.36,wood)
           post(edge+d*4,s,y+2,5,.08)
           box(edge+d*4,y+1.6,s,1.52,1,1.3,ochre,3)
         }else fabrics.push({x:edge,y:y+4.9,s,w:4,h:2.6,side:true,pattern:i%6})
       }
     }
     if((k===2||k===4||k===9)&&opening(s)>.32&&clearCrossing(s,6)&&!forkSpace){
       const a=x+d*(8.23+opening(s)*.61)
       add('drum',a,y+.43,s,1.43,.94,1.43,0xae592f)
       add('drum',a,y+.899,s,1.66,.25,1.66,0xdc8954)
       add('drum',a,y+1.017,s,1.37,.078,1.37,0x573a28)
       tree(a,y+1.01,s,k===2?3.5:5.11,(i+d)%3!==0)
     }
     if(k===2&&forkSpace===0&&clearCrossing(s,5)){
       if(marketStall(s,d))stall(stallX(s,d),s,y,i+(d===1?2:0),-d)
       else pot(edge,y,s,1.5)
     }
     if(k===3&&!bank){
       const face=edge-1-.79*Math.sin(.85*i)
       house(face-4,y+4.66+rng()*7.53,s,8,9.92,false,-1)
       box(face,y+.85,s,.38,2.6,10,0xdbb796,17)
       for(let j=-4;j<=4;j++){
         const h=.14+.36*(.5+.5*Math.sin(i*1.61+j*.61))
         box(face+.189,y+h/2,s+j*1.11,.039,h,1.11,0x948469,17)
       }
       box(face,y+2.2,s,.58,.21,10,milk)
       box(face+.21,y+1.23,s,.22,2.38,1.65,0x56372a)
       // Weathered paired doors above the flood line. Offset the bottom
       // of the planks but keep a solid dark backing and a stone threshold.
       const stain=[0x72442b,0x685435,0x525948,0x774730][i%4]
       for(let j=-4;j<4;j++){
         const height=2.19+.047*Math.sin(s+j*7.7)
         box(face+.329,y+2.35-height/2,s+(j+.5)*.195,.078,height,.183,stain,18)
       }
       box(face+.43,y+.094,s,.54,.129,1.92,0xb5a083,17)
       for(const side of [-1,1]){
         for(const hinge of [.49,1.93])box(face+.383,y+hinge,s+side*.534,.057,.085,.58,0x483a32)
         box(face+.387,y+1.14,s+side*.144,.06,.24,.122,0x3f3733)
         add('ball',face+.448,y+1.166,s+side*.144,.119,.119,.119,0xb07c45)
       }
       for(const dz of [-.9,.9])post(face+.32,s+dz,y-.16,2.65,.21,milk)
       box(face+.31,y+2.51,s,.29,.22,2.19,ochre)
       if(i%3===0)pot(face+.86,y+.065,s+1.81,1.16)
     }
     if(bank&&s>1520&&s<1950&&landings.includes(s)){
       const start=x+3.25
       for(let j=0;j<14;j++)
         box(start+j*.32,y-.21-j*.222,s,.35,.35,2.34,0xbc9361,3)
       box(start+6.6,-12.17,s,5,.32,3.85,0xbd9869,11)
       for(let turn=0;turn<4;turn++){
         const size=.39+turn*.156
         add('coil',start+5.25+.011*turn,-11.973,s-1.11,size,.71,size,turn%2?0x905c31:0xca975e)
       }
       for(const u of [4.5,8.66])for(const z of [-1.72,1.72]){
         post(start+u,s+z,-15,3.92,.26)
         add('drum',start+u,-11.29,s+z,.34,.13,.34,coal)
       }
     }
     if(k===4&&forkSpace===0&&clearCrossing(s,8)&&!gaps.some(o=>Math.abs(o.s-s)<5)){
       const trunk=edge-d*(.15+rng()*.49),z=s+2.6*(rng()-.5)
       if(i%3===0)tree(trunk,y+.31,s,4.45+1.27*Math.sin(s),i%2===0)
       else if(rng()<.8)cypress(trunk,y+.31,z,4+rng()*6)
       const h=.63+rng()*.56
       box(edge,y-.22,s,1.72,1.11,7.7,0xd0a273,17)
       for(let j=-4;j<=4;j++){
         const u=edge+.12*(rng()-.5),v=s+j*.79
         add('bough',u,y+h*.49+.24,v,1.67,h+.43*rng()+.23,1.67,[0x53752e,0x739139,0x5b7c37][Math.floor(rng()*3)],green,0,j*.63)
         for(let q=0;q<3;q++)add('bough',u-d*.48,y+h*(.65+rng()*.43),v+rng()*.57-.28,.57,.53,.6,q===1?0xa4b750:0x849b48,green,0,j+2*q)
       }
       if(rng()<.62)pot(edge-d*.36,level(s+4.39),s+4.39,1.09+rng()*.45)
       if(i%4===0)tower(edge+d*6,s,y-8,15,4,true)
     }
     if(k===5&&[2515,2575,2665,2765,2845,2895,2985].includes(s)&&
       (s===2515||s===2985||d===(i%2?1:-1)))tower(edge+d*4,s,y-15,23+rng()*6,5.6)
     if(k===7&&d===1&&i%5===0)tower(edge+5,s,y-24,38,7.5,true)
     if(k===8&&!block.alley&&i%3===0)house(edge+d*5,y-3,s,8,9,false)
     if(k===9&&s<=4985){
       box(edge,(y+6.9)*.5,s,1,6.9-y,1,milk,2)
       for(const h of [y+.28,6.65])box(edge,h,s,1.42,.55,1.45,ochre)
       if(s<4985){
         const dx=center(s+10)-x
         add('arcade',edge+dx*.5,6.9,s+5,Math.hypot(10,dx),3,1,milk,2,0,Math.atan2(10,dx))
       }
       fabrics.push({x:edge-d*.56,y:6.25,s,w:2.5,h:3.66,side:true,pattern:i%2?0:1})
       pot(edge-d*.94,y,s,1.4)
     }
   }
   if(k===9&&i%4===0&&s<4970){
     add('arcade',x,6.91,s,12.7,3.55,1.22,milk,2)
     box(x,10.66,s,14.1,.42,1.6,rose)
     box(x,9.39,s,1.83,1.83,.12,milk,8)
   }
 }
 // Open-front work bays with timber supports and overhanging tiled eaves.
 for(const [i,{x,y,s,side:d,weaver}] of workshops.entries()){
   const dye=[0x963527,0x29716d,0xc88931,0x385478,0x93334b][i%5]
   box(x+d*.66,y-.21,s,4.87,.42,7.44,0xc48949,3)
   box(x+d*2.85,y+1.79,s,.28,4.15,7.32,0xc78952,3)
   for(const a of [-1,1]){
     post(x+d*2.39,s+3.19*a,y-30,34,.28)
     post(x-1.11*d,s+3.19*a,y-.32,4.36,.19)
     box(x+d*.72,y+3.87,s+a*3.19,4.09,.22,.21,wood)
   }
   box(x+d*.75,y+4.16,s,4.78,.27,7.94,0xec9463,1,0,0,d*.12)
   box(x-1.47*d,y+3.79,s,.26,.27,7.83,wood)
   for(let j=0;j<11;j++)box(x-d*1.56,y+3.52,s+(j-5)*.69,.13,.43,.7,j%2?milk:dye)
   box(x-d*.83,y+.914,s,.83,.14,3.8,0xb5774a,3)
   for(const a of [-1,1])for(const b of [-1,1])post(x-d*.83+a*.31,s+b*1.62,y,.88,.13)
   if(weaver){
     for(let j=0;j<6;j++){
       const z=s+(j-2.5)*.95
       fabrics.push({x:x+d*1.96,y:y+3.63,s:z,side:true,w:.97,h:2.8-(j%2)*.32,pattern:(i+j)%8})
       if(j<3)box(x-d*.81,y+1.06+j*.147,s-1.07,.75,.146,1.08,j===1?milk:dye)
     }
   }else{
     // A wooden mallet, wedges and a long-handled iron adze on the bench.
     if(i%3!==0){
       box(x-1.1*d,y+1.046,s+.46,.056,.073,.82,0xb18252,0,0,.13)
       box(x-1.152*d,y+1.082,s+.07,.279,.191,.174,0x72412c,0,0,.13)
       for(let j=0;j<3;j++)box(x-d*(1.09+.05*j),y+1.016,s-.49-j*.22,.237,.061,.118,0xad6d32,0,0,j*.57)
       box(x+.22*d,y+.82,s+1.17,.085,1.83,.083,0x94603a,0,0,0,-.344*d)
       box(x+.531*d,y+1.65,s+1.17,.412,.12,.17,0x443930)
     }
     box(x-d*.83,y+1.055,s,.28,.14,3.34,0xe2a05c,3)
     for(let j=0;j<6;j++)box(x+d*1.42,y+.16+j*.303,s,.57,.292,5.6-j*.32,0xc38743,3)
     for(const a of [-1,1])box(x+d*1.41,y+.93,s+a*1.23,.61,1.86,.13,0x643a2c)
   }
 }
 // Cloth streamers mark the entrances to the market and its cross streets.
 for(const [i,s] of pennants.entries()){
   const x=center(s),y=level(s)
   for(const d of [-1,1]){
     post(x+4.1*d,s,y,6.51,.13)
     add('ball',x+4.1*d,y+6.53,s,.25,.28,.25,gold)
   }
   for(let j=-8;j<=8;j++){
     const a=j*.49,h=y+5.61+.048*a*a
     box(x+a,h,s,.528,.032,.04,wood,0,0,0,Math.atan(.096*a))
     fabrics.push({x:x+a,y:h,s,w:.466,h:.54+.19*(j%2===0?1:0),pennant:true,pattern:(i+j+8)%6,slope:.096*a*.66})
   }
 }
 // Obstacles are drawn at their actual collision station.
 for(const base of makeRoute()){
   gate=0;line=false;alternate=undefined
   if(base.kind==='arch'||base.kind==='gap'&&base.branch){
     // The teal arcade has clear headroom even during a double jump.
     // On the harder road stop the standards before the broken deck.
     const arcade=base.kind==='arch',s=base.s-(arcade?0:3.6)
     const x=center(s,base.branch),y=level(s,base.branch)+ridge(s)
     const h=arcade?4.8:2.55,cloth=arcade?0x16534b:0x912332
     for(const side of [-1,1]){
       const u=x+side*2.99
       box(u,y+.16,s,.54,.69,.56,ochre)
       box(u,y+h/2,s,.23,h,.23,wood)
       for(const v of [.52,h-.15])box(u,y+v,s,.34,.15,.34,gold)
       add('ball',u,y+h+.13,s,.24,.31,.24,gold)
       const a=u-side*.31
       box(a,y+h-.29,s,.86,.08,.08,gold)
       box(a,y+h-.88,s,.53,1.08,.06,cloth)
       box(a,y+h-1.36,s,.54,.06,.073,gold)
       box(a,y+h-.83,s-.043,.22,.22,.035,gold,0,0,0,Math.PI/4)
     }
     if(arcade){
       box(x,y+h-.16,s,6.45,.32,.32,wood)
       box(x,y+h-.16,s-.17,6.4,.15,.04,cloth)
       box(x,y+h-.31,s-.18,6.47,.05,.05,gold)
       box(x,y+h-.17,s-.24,.82,.87,.09,milk,8)
     }
     if(arcade)continue
   }
   if(base.kind==='florin'||base.kind==='seal'||base.kind==='cart'||moving(base.kind)||festival(base.kind)||isHazard(base.kind))continue
   const variable=(base.kind==='crate'||base.kind==='linen')&&base.s!==149&&base.s!==191
   for(alternate of variable?[false,true]:[undefined]){
     const o=alternate?{...base,kind:base.kind==='crate'?'linen':'crate'}:base
     const x=center(o.s,o.branch)+o.lane*1.95,y=level(o.s,o.branch)+ridge(o.s),s=o.s
     gate=o.s;line=o.kind==='linen'
     if(o.kind==='chimney'){
       if(s<154||s>=452&&s<584)stack(x,y-fall(s,x)-.08,s)
       else freight(s,o.branch,o.lane,true,add)
     }
     if(o.kind==='crate')freight(s,o.branch,o.lane,false,add)
     if(o.kind==='linen'){
       // Pegged linen on a sagging line in domestic streets. The market
       // has dyed canvas, while public squares get ceremonial hangings.
       const domestic=domesticLine(s)
       const festival=s>=2000&&s<2500||s>=4500
       const n=domestic?4:festival?5:3
       const height=(u:number)=>y+3.01+.29*(u/3.16)**2
       for(const d of [-1,1]){
         const foot=y-fall(s,3.16)
         const side=x+d*3.16
         box(side,(foot+y+3.46)*.5,s,.134,3.64+y-foot,.134,wood,18)
         box(side,foot+.176,s,.267,.452,.368,0x77604e,18)
         for(const h of [.31,3.23,3.34])add('drum',side,(h<1?foot:y)+h,s,.217,.078,.217,h<1?coal:0xbd8b52)
       }
       let edge=-3.16
       for(let i=0;i<n;i++){
         const next=i===n-1?3.16:-3.16+(i+1)*6.32/n+(domestic?.225*Math.sin(s+i*5):0)
         const w=next-edge,u=(edge+next)*.5,z=height(edge),dy=height(next)-z
         const a=x+u,top=z+dy*.5
         box(a,top,s,Math.hypot(w,dy)+.042,.042,.043,0x775332,18,0,0,Math.atan2(dy,w))
         const pattern=domestic?8+(s+i)%4:festival?[2,3,0,3,2][i]:[5,6,4][(s+i)%3]
         const h=top-y-1.177+.038*Math.cos(i*3+s)
         fabrics.push({x:a,y:top,s,w:w-.059,h,pattern,gate:true,alternate,slope:dy/h})
         for(const k of [-1,1])box(a+k*w*.425,top+k*.425*dy,s-.026,.048,.153,.064,0xbe915e,0,0,0,.117*k)
         edge=next
       }
     }
     if(o.kind==='gap')for(const d of [-1,1]){
       const at=s+d*1.09
       const timber=sector(s)===1||sector(s)===6||sector(s)===8||o.branch===1
       for(const side of [-1,1]){
         const u=center(at,o.branch)+side*1.73
         const base=level(at,o.branch)+ridge(at)-fall(at,1.73)
         const roll=-side*Math.atan(fall(at,1))
         box(u,base-.082,at,3.51,.21,.23,timber?wood:0xc89960,timber?18:17,0,0,roll)
         box(u,base+.032,at,3.51,.041,.108,0xe7ac59,0,0,0,roll)
         for(let j=-2;j<=2;j++){
           const v=j*.657
           box(u+v,base-.122+v*Math.tan(roll),at-.091*d,.122,.29,.145,0x5c4232,0,0,0,roll)
         }
       }
     }
   }
 }
 // Reuse the adjacent block's existing wood, nail and foliage batches.
 // Samples are in the same frame as the cap they replace, so they also
 // stay glued to the roof when the next delivery comes into view.
 gate=0;line=false;alternate=undefined
 const repairs=random(9927)
 const showTiles=roofs(scene,mat=>{
   shade?.receive(mat)
   relief(mat,.52)
   weather(mat,field,'terracotta')
 },stacks,(s,x)=>{
   const y=ground(s,x),roll=-Math.sign(x)*Math.atan(fall(s,1))
   const pitch=Math.atan(ground(s+.5,x)-ground(s-.5,x))
   box(x,y-.171,s,.494,.18,.352,0x523021,0,pitch,0,roll)
   for(const side of [-1,1]){
     const z=s+side*.083
     box(x,ground(z,x)-.079,z,.478,.071,.151,side===1?0x93603c:0x75472e,18,pitch,0,roll)
   }
   const edge=x+.15*Math.sign(x)
   box(edge,ground(s,edge)-.041,s,.071,.054,.349,0xc18750,0,pitch,0,roll)
   if(repairs()<.72)add('drum',edge,ground(s,edge)-.014,s,.038,.023,.038,0x3c3028,0,pitch,0,roll)
   if(repairs()<.33)box(x-.08,y-.027,s,.17,.048,.095,0xb75637,0,pitch,repairs()*pi,roll)
 })
 // Tufts, dry leaves and hardy plants grow at damp eaves and brickwork.
 for(const {s,x} of stacks){
   if(Math.abs(x)<2.9)continue
   const sign=Math.sign(x)
   for(let j=0;j<4;j++){
     const a=x-sign*(.47+repairs()*.35),z=s+(repairs()-.5)*1.74
     if(Math.abs(a)<2.63||z<2||z>580)continue
     const floor=ground(z,a)
     for(let i=0;i<6;i++){
       const t=i*2.39,h=.13+.22*repairs()
       add('leaf',a+.091*Math.sin(t),floor-.029+h*.29,z+.091*Math.cos(t),
         .082,h,.077,[0x80863a,0x4d6125,0xa7a451][i%3],0,.25,t,.45+repairs()*.41)
     }
     for(let i=0;i<5;i++){
       const u=a-sign*repairs()*.49,v=z+repairs()*.48
       add('leaf',u,ground(v,u)-.014,v,.102,.049,.18,i%2?0xa67022:0x93613e,0,0,i*1.72)
     }
   }
 }
 shade?.finish()
 const lowBall=new T.IcosahedronGeometry(.5,0)
 const blocks=[...chunks.values()].map(({geo,mat,items,s,gate,line,alternate})=>{
   // Build a contiguous prefix for distant mobile scenery once. Keep the
   // order of gate parts, freight and per-instance texture indices intact.
   let distant=items.length
   if(mobile&&!gate&&items.some(v=>v.detail)){
     items.sort((a,b)=>Number(a.detail)-Number(b.detail))
     distant=items.findIndex(v=>v.detail)
   }
   let flat:T.BufferGeometry|undefined
   if(geo===dirt){
     const marks=new T.InstancedBufferAttribute(new Float32Array(items.length*4),4)
     items.forEach((v,i)=>{
       const pos=v.matrix.elements
       const [u,w,start,end]=patchData(v.mark!,-pos[14],pos[12],tracks)
       marks.setXYZW(i,u,w,start,end)
     })
     geo=geo.clone().setAttribute('patchUV',marks)
   }
   if(mat===plaster){
     const offsets=new T.InstancedBufferAttribute(new Float32Array(items.length*2),2)
     items.forEach(({finish},i)=>offsets.setXY(i,(finish%2)*.5,(1-(finish>>1))*.5))
     if(geo===street)flat=cube.clone().setAttribute('wallOffset',offsets)
     geo=geo.clone().setAttribute('wallOffset',offsets)
   }
   const mesh=new T.InstancedMesh(geo,mat,items.length)
   items.forEach((v,i)=>{mesh.setMatrixAt(i,v.matrix);mesh.setColorAt(i,new T.Color(v.tint))})
   mesh.computeBoundingSphere();mesh.receiveShadow=mesh.castShadow=true
   if(mat===mats[soil])mesh.castShadow=false
   if(mat===canopy.material){
     mesh.boundingSphere!.radius+=.25
     mesh.castShadow=!mobile
   }
   mesh.matrixAutoUpdate=false
   const cargo=items[0].bundle?items:undefined
   if(cargo)mesh.boundingSphere!.radius+=1
   if(gate&&!line&&!cargo)mat.transparent=true
   return {mesh,s,gate,line,geo,flat,far:canopy.distant.get(geo),alternate,cargo,distant,total:items.length,displaced:false}
 })
 // Only traverse visible 40 m batches each frame.
 const zones=new Map<number,{root:T.Group,parts:typeof blocks}>()
 for(const b of blocks){
   let zone=zones.get(b.s)
   if(!zone){
     const root=new T.Group()
     root.visible=false;root.matrixAutoUpdate=false;scene.add(root)
     zone={root,parts:[]};zones.set(b.s,zone)
   }
   zone.parts.push(b);zone.root.add(b.mesh)
 }
 const river=arno(scene,shops,waterfront,plaster.map!.image,flow,mirror),wisps=smoke(scene,sources)
 const breeze=silk(scene,fabrics,mobile)
 const delta=new T.Matrix4(),moved=new T.Matrix4()
 return (s:number,time:number,lap=0,contact?:LinenContact,now=time,route?:Item[],strike?:Contact)=>{
   walkPanels.visible=route?.length===0
   canopy.clock.value=motion?time:0
   dome.position.z=-84-offset(84,s)
   dome.visible=-dome.position.z-s<164&&-dome.position.z-s> -30
   summitDome.visible=summit-s<155&&summit-s> -30
   showTiles(s);wisps(s,time)
   breeze(s,motion?time:0,lap,contact,now,route)
   for(const [at,{root,parts}] of zones){
     const acrossRiver=s>=112&&s<290&&at>=340&&at<=460
     const shift=acrossRiver?0:offset(at,s)
     const ahead=at+shift-s
     const visible=ahead> -36&&(ahead<172||acrossRiver)
     root.visible=visible
     if(!visible)continue
     if(root.position.z!==-shift){
       root.position.z=-shift
       root.updateMatrix()
     }
     for(const b of parts){
       b.mesh.count=ahead>82?b.distant:b.total
       b.mesh.visible=b.mesh.count>0
       if(b.flat)b.mesh.geometry=ahead>58?b.flat:b.geo
       if(b.far)b.mesh.geometry=ahead>64?b.far:b.geo
       if(b.geo===ball)b.mesh.geometry=ahead>46?lowBall:ball
       // Clear the sight line between the follow camera and the runner only
       // once the obstacle has passed behind the runner.
       if(b.gate){
         if(route?.length===0){b.mesh.visible=false;continue}
         if(b.alternate!==undefined&&b.alternate!==swapGate(b.gate,lap+Math.sign(shift))){b.mesh.visible=false;continue}
         const behind=s-b.gate-shift
         if(b.line){b.mesh.visible=behind<fabricTrail;continue}
         if(b.cargo){
           b.mesh.visible=behind<fabricTrail
           const hit=motion&&strike?.s===b.gate?strike:undefined
           if(hit||b.displaced){
             let last:Bundle|undefined,apply=false
             for(const [j,item] of b.cargo.entries()){
               if(item.bundle!==last){
                 last=item.bundle
                 apply=!!hit&&!!last&&displace(last,hit.x,now-hit.time,delta)
               }
               b.mesh.setMatrixAt(j,apply?moved.multiplyMatrices(delta,item.matrix):item.matrix)
             }
             b.mesh.instanceMatrix.needsUpdate=true
             b.displaced=!!hit
           }
           continue
         }
         b.mesh.visible=behind<1.6
         b.mesh.material.opacity=Math.min(1,(1.6-behind)/1.1)
       }
     }
   }
   river(s,motion?now:0)
 }
}
