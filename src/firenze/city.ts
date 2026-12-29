import * as T from 'three'
import {facade,marble,masonry,paint,random,tiles} from './paint'
import {center,level,makeRoute,type Branch} from './course'
const pi=Math.PI
const milk=0xffefd7,jade=0x465e54,rose=0xb65a43,ochre=0xc28b5b,coal=0x443938,wood=0x895032,gold=0xffbd47
const wall=[0xe9ac77,0xffdda1,0xe4b98e,0xd18a58,0xffdfbb]
type Instance={matrix:T.Matrix4,tint:number}
export function city(scene:T.Scene){
 const rng=random(803)
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,8,6),cone=new T.ConeGeometry(.5,1,8)
 const drum=new T.CylinderGeometry(.5,.5,1,8)
 const arch=new T.Shape()
 arch.moveTo(-.5,0);arch.lineTo(-.5,1);arch.lineTo(.5,1);arch.lineTo(.5,0)
 for(let i=0;i<=24;i++)arch.lineTo(.5*Math.cos(pi*i/24),.83*Math.sin(pi*i/24))
 const arcade=new T.ExtrudeGeometry(arch,{depth:1,bevelEnabled:false})
 arcade.translate(0,0,-.5)
 const geometry={cube,ball,cone,drum,arcade}
 const roof=tiles(),stone=masonry(),boards=masonry(true)
 const road=roof.clone();road.repeat.y=.25;road.needsUpdate=true
 const paving=stone.clone();paving.repeat.set(4,.25)
 const walk=boards.clone();walk.repeat.y=.375
 const mats=[null,roof,stone,boards,...[0,1,2,3].map(facade),paint(256,256,p=>{
   p.fillStyle='#ffedcc';p.fillRect(0,0,256,256)
   p.fillStyle='#af2530';p.font='210px serif';p.textAlign='center';p.fillText('⚜',128,200)
 }),road,paving,walk,marble()].map(map=>new T.MeshLambertMaterial({map}))
 const chunks=new Map<string,{geo:T.BufferGeometry,mat:T.MeshLambertMaterial,items:Instance[],s:number,gate:number}>()
 let gate=0
 const temp=new T.Object3D()
 function add(kind:keyof typeof geometry,x:number,y:number,s:number,w:number,h:number,d:number,tint:number,tex=0,rx=0,ry=0,rz=0){
   const zone=Math.floor(s/40),key=(gate?'gate'+gate:zone)+'_'+kind+'_'+tex
   let batch=chunks.get(key)
   if(!batch){batch={geo:geometry[kind],mat:gate?mats[tex].clone():mats[tex],items:[],s:zone*40+20,gate};chunks.set(key,batch)}
   temp.position.set(x,y,-s);temp.rotation.set(rx,ry,rz,'YXZ');temp.scale.set(w,h,d);temp.updateMatrix()
   batch.items.push({matrix:temp.matrix.clone(),tint})
 }
 const box=(x:number,y:number,s:number,w:number,h:number,d:number,c:number,tex=0,rx=0,ry=0,rz=0)=>add('cube',x,y,s,w,h,d,c,tex,rx,ry,rz)
 function post(x:number,s:number,y:number,h:number,w=.14,c=wood){box(x,y+h/2,s,w,h,w,c)}
 function roofTop(x:number,y:number,s:number,w:number,d:number){
   const rise=w*.156
   for(const side of [-1,1]){
     box(x+side*w*.25,y+rise*.5,s,w*.54,.24,d+.46,0xffefde,1,0,0,-side*.30)
     box(x+side*w*.5,y-.1,s,.24,.31,d+.4,0x84472d)
   }
   box(x,y+rise+.12,s,.34,.25,d+.58,rose)
 }
 function stack(x:number,y:number,s:number){
   box(x,y+.74,s,.78,1.56,.84,0xebc19a,2)
   box(x,y+1.53,s,.99,.15,1.03,ochre)
   box(x,y+1.78,s,.66,.36,.71,coal)
   for(const d of [-1,1])box(x+d*.34,y+1.78,s,.12,.43,.83,ochre)
   roofTop(x,y+2,s,1,.96)
 }
 function cypress(x:number,y:number,s:number,h:number){
   post(x,s,y,h*.4,.26)
   add('ball',x,y+h*.54,s,h*.2,h*.85,h*.21,0x394d2c)
   add('cone',x,y+h*.84,s,h*.15,h*.48,h*.15,0x465f2d)
 }
 function house(x:number,y:number,s:number,w:number,d:number,close:boolean){
   const h=Math.min(17,y+21)
   box(x,y-h/2,s,w,h,d,0xffffff,4+Math.floor(rng()*4))
   if(y-h> -20)box(x,(y-h-21)*.5,s,w,y-h+21,d,ochre,2)
   box(x,y-.16,s,w+.43,.32,d+.34,0x754533)
   roofTop(x,y,s,w+.7,d+.4)
   if(close){
     box(x,y-h*.51,s,w+.26,.21,d+.28,0xffdbac)
     if(rng()<.64)stack(x+w*.28,y+w*.046,s+1)
     if(rng()<.48){
       const side=-Math.sign(x),a=x+side*(w*.5+.52)
       box(a,y-3.68,s,1.26,.21,d*.58,milk)
       box(a+side*.53,y-2.85,s,.1,.11,d*.58,coal)
       for(let dz=-d*.28;dz<d*.29;dz+=.37)post(a+side*.53,s+dz,y-3.68,.82,.055,coal)
       for(let i=-1;i<=1;i++)add('ball',a+side*.45,y-3.1,s+i*.55,.66,.73,.77,i===0?0xc3342e:0x5c772e)
     }
   }
 }
 function tower(x:number,s:number,y:number,h:number,w:number,marble=false){
   const top=y+h
   box(x,top-h/2,s,w,h,w,marble?milk:0xc39a77,2)
   for(let i=0;i<5;i++){
     const a=y+h*(i+.5)/5
     box(x,a+h*.095,s,w+.31,.23,w+.31,marble?jade:ochre)
     for(const side of [-1,1]){
       if(marble){
         box(x+side*w*.47,a,s,w*.087,h/5,w+.08,jade)
         box(x+side*w*.47,a,s,w*.045,h/5,w+.16,milk)
       }
       for(let j=-1;j<=1;j++){
         const at=j*w*.227
         box(x+at,a,s+side*w*.51,w*.127,h*.095,.1,coal)
         box(x+side*w*.51,a,s+at,.1,h*.095,w*.127,coal)
         box(x+at,a-h*.06,s+side*w*.51,w*.18,.18,.17,rose)
       }
     }
   }
   if(marble){
     for(let i=0;i<5;i++){
       const at=y+h*i/5
       for(const side of [-1,1]){
         for(let j=-1;j<=1;j++){
           const a=j*w*.227
           add('ball',x+a,at+h*.145,s+side*w*.51,w*.13,w*.17,.11,coal)
           add('ball',x+side*w*.51,at+h*.145,s+a,.11,w*.17,w*.13,coal)
           box(x+a,at+h*.025,s+side*w*.515,.46,.46,.1,rose,0,0,0,pi/4)
           box(x+side*w*.515,at+h*.025,s+a,.1,.46,.46,rose,0,pi/2,pi/4)
         }
       }
       box(x,at+.14,s,w+.4,.12,w+.4,milk)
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
     post(x,s,top+5,2,.08,coal)
   }
 }
 function duomo(x:number,s:number){
   const base=13,r=11
   const oct=(y:number,h:number,radius:number,c:number)=>add('drum',x,y,s,2*radius,h,2*radius,c,0,0,pi/8)
   oct(1,24,r,milk)
   for(const y of [5,7,8,12,12.6,13])oct(y,.28,r+.23,y===12.6?milk:jade)
   for(let i=0;i<8;i++){
     const a=i*pi/4,dx=Math.sin(a),dz=-Math.cos(a)
     const face=(offset:number,y:number,w:number,h:number,c:number)=>{
       box(x+r*.932*dx+offset*Math.cos(a),y,s+r*.932*dz+offset*Math.sin(a),w,h,.22,c,0,0,a)
     }
     for(const k of [-1,1]){
       face(k*3.93,6,.45,13,jade);face(k*2.9,10,.24,4,rose)
       face(k*1.6,10,.12,3,rose)
     }
     box(x+r*.944*dx,.48,s+r*.944*dz,8.52,12.41,.2,0xffffff,12,0,a)
     for(let j=-4;j<=4;j++)face(j*.82,7.53,.39,.7,j%2?jade:rose)
     for(const [size,depth,c] of [[3.5,0,jade],[3,.13,milk],[2.46,.21,coal]]){
       add('ball',x+(r*.94+depth)*dx,10,s+(r*.94+depth)*dz,size,size,.32,c,0,0,a)
     }
   }
   const radius=(t:number)=>r*(1-.89*t**1.67)
   const profile=Array.from({length:21},(_,i)=>new T.Vector2(radius(i/20),.7*i))
   const map=roof.clone();map.repeat.set(10,4)
   const shell=new T.Mesh(new T.LatheGeometry(profile,8,pi/8),new T.MeshLambertMaterial({map,color:0xdf956d}))
   shell.position.set(x,base,-s);shell.castShadow=shell.receiveShadow=true;scene.add(shell)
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
     add('ball',ax,4,as,6.88,5.48,6.88,rose)
     post(ax,as,6.51,.94,.33,milk)
     for(let j=0;j<8;j++){
       const a=j*pi/4+pi/8
       box(ax+3.12*Math.sin(a),-.3,as-3.12*Math.cos(a),2.52,7.57,.14,0xffffff,12,0,a)
     }
   }
   oct(27.1,.61,1.94,milk);oct(28.55,2.5,1.22,coal)
   for(let i=0;i<8;i++)post(x+Math.cos(i*pi/4)*1.21,s+Math.sin(i*pi/4)*1.21,27,3,.32,milk)
   add('cone',x,31,s,3.54,3,3.54,milk);post(x,s,32,1.68,.12,gold)
   add('ball',x,32.74,s,.92,.92,.92,gold)
   box(x,33.6,s,.85,.1,.1,gold)
 }
 duomo(15.7,84);tower(-10.8,73,-9,34,5.6,true)
 tower(-13,163,-12,33,5.5)
 tower(-14,357,-15,28,5)
 tower(14,490,-8,26,4.2,true)
 tower(-12,592,-10,31,5.7)
 // A tiled city on both sides, with an open river corridor on the east.
 for(let i=-18;i<680;i+=10)for(const d of [-1,1]){
   const river=d===1&&i>181&&i<417
   const road=level(i)
   const monument=i>=57&&i<=101||i>=143&&i<=173||i>339&&i<374||i>471&&i<503||i>575&&i<610
   if(!river&&!monument){
     const bank=i>=188&&i<=413
     const w=7+rng()*3
     const dist=bank?10:4.7+rng()*3.2
     const y=road+(bank?7+rng()*6:-5.5+rng()*7.8)
     house(d*(dist+w/2),y,i,w,9.45,true)
     if(!bank&&rng()<.34)cypress(d*(dist-.58),y-6,i+3,8.5)
   }
   for(let row=0;row<3;row++){
     const x=river?73+row*13:24+row*13
     const y=road-4+rng()*10+row*1.65
     if(row===0&&monument&&d===1&&i<106)continue
     house(d*(x+rng()*3),y,i,10+rng()*3,9.8,false)
     if(row===2&&rng()<.28)tower(d*(x+5),i,y-2,9+rng()*7,4.3)
   }
 }
 // The central strip is always level across all three lanes. Pitch its
 // neighbours outward and expose the alley beneath each jumping gap.
 const gaps=makeRoute().filter(o=>o.kind==='gap')
 function panel(a:number,b:number,path:Branch,w:number,roof:boolean,planks:boolean){
   const s=(a+b)/2,x=center(s,path),y=(level(a,path)+level(b,path))/2
   const rise=level(b,path)-level(a,path),pitch=Math.atan2(rise,b-a)
   const len=Math.hypot(b-a,rise)+.025
   if(gaps.some(o=>o.branch===path&&Math.abs(o.s-s)<1.5))return
   const h=planks?.28:.36
   if(!planks&&!roof&&w===17.2)box(-9.65,y-4,s,2.1,8,b-a,0xffffff,10)
   box(x,y-h/2,s,w,h,len,0xffffff,roof?9:planks?11:10,pitch)
   if(!planks)box(x,y-9.16,s,w-.18,17.92,b-a,0xffe6cb,4)
   for(const side of [-1,1]){
     const edge=x+side*(w/2-.06)
     if(roof){
       box(edge+side*.71,y-.51,s,1.8,.26,len,0xf5c4a4,1,pitch,0,-side*.47)
       box(edge,y+.035,s,.23,.17,len,0xd07646,0,pitch)
     }else if(planks){
       box(edge,y-.06,s,.19,.3,len+.11,wood,0,pitch)
       post(edge,a,level(a,path)-15,15.95,.16)
       box(edge,y+.85,s,.1,.1,len+.15,wood,0,pitch)
     }
   }
 }
 for(let a=-12;a<624;a+=2){
   if(a>=220&&a<354){
     // Both paths start on a single paved quay. The raised walkway splits
     // off only where the two lanes have enough physical clearance.
     if(a<248||a>=326)panel(a,a+2,0,17.2,false,false)
     else{
       panel(a,a+2,-1,10.96,false,false)
       panel(a,a+2,1,6.65,false,true)
     }
   }else{
     const scaffold=a>=154&&a<210||a>=388&&a<452
     const roof=a<154||a>=452&&a<584
     panel(a,a+2,0,a>=210&&a<388?17.2:7.1,roof,scaffold)
   }
 }
 // Tiled ridges and pennants frame the open track.
 for(const s of [9,40,58,98,135,461,505,562]){
   for(const side of [-1,1]){
     const x=side*3.72
     post(x,s,-.44,4.7,.126,wood)
     add('ball',x,4.33,s,.24,.31,.24,gold)
     box(x+side*.58,4.08,s,1.34,.073,.093,wood)
     box(x+side*.62,3.04,s,1.09,2.01,.04,milk,8)
     for(const dx of [-.56,.56])box(x+side*.62+dx,3.04,s,.072,2.06,.062,rose)
     box(x+side*.62,2.01,s,1.14,.11,.08,gold)
   }
 }
 for(let s=5;s<584;s+=8){
   if(s>150&&s<457)continue
   if(gaps.some(o=>Math.abs(o.s-s)<3))continue
   const side=rng()<.5?1:-1
   if(rng()<.46)stack(side*3.94,-.32,s)
   if(s%24===5&&s>60){
     post(-3.59,s,-.15,2.98,.11)
     box(-3.59,2.23,s,.065,1.15,.84,0xffffff,8)
   }
 }
 function stall(x:number,s:number,y:number,n:number){
   const red=[0xa62e1e,0x327174,0xb07419][n%3]
   for(const a of [-1,1])for(const b of [-1,1])post(x+a*.89,s+b*1.78,y,2.77,.092)
   for(let i=0;i<9;i++){
     const c=i%2?milk:red
     box(x,y+2.7,s-1.8+i*.45,2.62,.08,.455,c,0,0,0,x<0?-.19:.19)
     box(x-Math.sign(x)*1.25,y+2.32,s-1.8+i*.45,.09,.38,.45,c)
   }
   box(x,y+.43,s,1.66,.86,3.54,0xbd845c,3)
   for(let j=0;j<20;j++)add('ball',x+rng()*1.34-.67,y+.97+rng()*.13,s+rng()*3.24-1.62,.32,.32,.32,[0xfa9b1c,0x9dab37,0xad2921][j%3])
 }
 function person(x:number,s:number,y:number,i:number){
   const gown=[0x304462,0x8e3128,0x794534,0xc79962,0x3c6561][i%5]
   add('drum',x,y+.64,s,.49,1.16,.42,gown)
   add('ball',x,y+1.23,s,.6,.44,.44,gown)
   add('ball',x,y+1.58,s,.33,.41,.35,0xc07d51)
   add('ball',x,y+1.71,s,.41,.25,.42,i%2?milk:coal)
   for(const d of [-1,1])box(x+d*.29,y+1.07,s,.14,.53,.18,milk,0,0,0,d*.22)
   box(x,y+.92,s,.55,.09,.43,wood)
 }
 for(let i=0;i<15;i++){
   const s=219+i*8
   stall(-8.98,s,-11,i)
   person(-8.2,s+2.64,-11,i)
   if(s>248&&s<323){
     stall(-.62,s+2,-11,i+1)
     person(-1.75,s-.73,-11,i+1)
   }
 }
 // Ponte Vecchio, three low segmental arches with projecting workshops.
 for(let i=0;i<3;i++){
   const x=18.5+20*i
   add('arcade',x,-17.2,368,20,5.7,9,0xf2bc84,2)
   box(x-10,-17.3,368,2.55,11.4,11,0xf1c192,2)
   box(x,-11.3,368,20,.62,9.7,milk)
   for(let j=-1;j<=1;j++){
     if(i===1&&j===0)continue
     const h=4+rng()*3.4
     box(x+j*6.6,-11+h*.5,368,6.6,h,10.6,0xffedde,4+Math.floor(rng()*4))
     roofTop(x+j*6.6,-11+h,368,7,10.8)
     for(const side of [-1,1])box(x+j*6.6+side*2,-12.1,363.3,.27,2.9,.34,wood,0,.7)
   }
 }
 for(const s of [206,217,230,240,337,349,362,374,383]){
   box(8.42,-10.51,s,1,.97,2.4,0xe6c591,2)
   if(s===362||s===374)continue
   for(const side of [-1,1])post(side*8.15,s,-11,4,.13)
   box(8.15,-7.77,s,.065,1.53,1.21,milk,8)
 }
 for(let i=0;i<6;i++){
   const x=14+rng()*29,s=225+i*28
   add('ball',x,-16.77,s,2,.97,5,0x643b1c)
   post(x,s,-16.77,3,.069)
   box(x+.56,-14.9,s,1.11,1.52,.045,milk)
 }
 for(const side of [-1,1]){
   for(let i=0;i<5;i++){
     const s=588+i*6
     box(side*5.28,3.4,s,1,6.8,1,milk,2)
     box(side*5.28,6.65,s,1.38,.55,1.4,ochre)
     if(i<4)add('arcade',side*5.28,6.9,s+3,6,3,.95,milk,2,0,pi/2)
     cypress(side*8,0,s,8)
   }
   box(side*4,2.26,603,1.66,4.55,1.5,milk,2)
   box(side*3.94,3.54,601.98,1.23,1.75,.09,milk,8)
 }
 add('arcade',0,4.55,603,9.65,3,1.42,milk,2)
 house(0,12,620,24,12,true)
 box(0,3.2,613.85,4,6.4,.33,wood,3)
 // Obstacles are drawn at their actual collision station.
 for(const o of makeRoute()){
   const x=center(o.s,o.branch)+o.lane*1.95,y=level(o.s,o.branch),s=o.s
   gate=o.s
   if(o.kind==='chimney')stack(x,y,s)
   if(o.kind==='crate'){
     for(let i=-2;i<=2;i++){
       const a=x+i*1.23
       box(a,y+.42,s,1.18,.84,.83,0xebb979,3)
       for(const d of [-1,1]){
         box(a+d*.52,y+.43,s-.43,.09,.83,.09,wood)
         box(a,y+.44,s-.46,1.23,.093,.07,0xffd692,0,0,0,d*.54)
       }
       box(a,y+.86,s,1.2,.09,.94,0xffc15e)
     }
   }
   if(o.kind==='linen'){
     for(const d of [-1,1])post(x+d*3.16,s,y,3.48,.14)
     box(x,y+3.22,s,6.63,.13,.16,wood)
     for(let i=-2;i<=2;i++){
       const a=x+i*1.23
       box(a,y+2.18,s,1.22,2,.069,i===0?milk:i%2?0xa82d27:0xd9a949,i===0?8:0)
       box(a,y+1.2,s-.02,1.22,.09,.087,gold)
     }
   }
   if(o.kind==='gap')for(const d of [-1,1])box(x,level(s+d,o.branch)+.025,s+d*1.09,6.95,.072,.2,gold)
 }
 const blocks=[...chunks.values()].map(({geo,mat,items,s,gate})=>{
   const mesh=new T.InstancedMesh(geo,mat,items.length)
   items.forEach((v,i)=>{mesh.setMatrixAt(i,v.matrix);mesh.setColorAt(i,new T.Color(v.tint))})
   mesh.computeBoundingSphere();mesh.receiveShadow=mesh.castShadow=true;scene.add(mesh)
   if(gate)mat.transparent=true
   return {mesh,s,gate}
 })
 const water=new T.Mesh(new T.PlaneGeometry(68,277),new T.ShaderMaterial({
   uniforms:{clock:{value:0}},vertexShader:`varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
   fragmentShader:`varying vec3 wp; uniform float clock;
   void main(){
     vec2 q=wp.xz; float t=clock;
     float f=sin(q.y*11.+sin(q.x*4.+t)+t*2.)*.43+sin(q.y*7.+q.x*1.7-t)*.31+sin(q.y*29.+t*3.+q.x*2.)*.26;
     vec3 col=mix(vec3(.026,.145,.135),vec3(.32,.54,.48),.43+f*.43);
     float sun=exp(-pow(abs(q.x-21.+sin(q.y*.75)*3.)*.087,2.));
     col+=vec3(1.,.72,.38)*sun*(.23+smoothstep(.42,.9,f)*2.);
     col*=.55+.45*smoothstep(3.,7.,abs(q.y+368.));
     gl_FragColor=vec4(mix(col,vec3(.94,.74,.5),smoothstep(25.,139.,distance(wp,cameraPosition))),1.);
     #include <colorspace_fragment>
   }`
 }))
 water.rotation.x=-pi/2;water.position.set(33,-16.74,-299);scene.add(water)
 return (s:number,time:number)=>{
   for(const b of blocks){
     b.mesh.visible=b.s>s-36&&b.s<s+172
     // Clear the sight line between the follow camera and the runner only
     // once the obstacle has passed behind the runner.
     if(b.gate&&b.mesh.visible){
       const behind=s-b.gate
       b.mesh.visible=behind<1.6
       b.mesh.material.opacity=Math.min(1,(1.6-behind)/1.1)
     }
   }
   water.material.uniforms.clock.value=time
 }
}
