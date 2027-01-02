import {bundFronts} from './bundFronts'
import {embankment} from './embankment'
import {boulevard} from './boulevard'
import * as T from 'three'
import {motorEvent,trafficPose} from './scooter'
import {localObstacle} from './lilong'
import {grime,afterHours} from './afterHours'
import {at} from './avenue'
import {along,floor,finish,type Hazard} from './course'
import {openDoor,shutterBottom} from './evening'
import {Parts,cube,ball,flat,quad,glow,shadowMaterial} from './geometry'
import {paint,random,pavement} from './materials'
import {automobile} from './vehicles'
import {highrise} from './architecture'
import {parked} from './couriers'

const ink=0x172032,coal=0x251a2a,red=0x9d1c25,gold=0xffbc53,peach=0xffe6bc
const shops=[
 ['月  色','LUNE  •  CLUB','#ff3175'],['深夜食堂','LATE NIGHT KITCHEN','#ff6736'],
 ['霓虹','NEON  /  HI-FI','#21e7ff'],['爵士之夜','BLUE NOTE  •  JAZZ','#9a84ff'],
 ['小笼包','DUMPLINGS','#ffac53'],['茶  室','TEA HOUSE','#51ffcb'],
 ['红  灯','RED LANTERN','#ff383d'],['花样年华','COCKTAILS','#f86dce'],
 ['烧烤','STREET GRILL','#ff8a36'],['唱片行','VINYL  •  RECORDS','#7cdcff'],
 ['巨鹿路','JULU RD.','#69d9ff'],['富民路','FUMIN RD.','#69d9ff'],['终点','FINISH   /   5 KM','#67ffdc'],
 ['汽车维修','AUTO SERVICE','#ff9e47'],['石库门','SHIKUMEN','#ffd588'],['面馆','NOODLES','#ff7640']
]
const signs=shops.map((_,i)=>quad((i+.005)/shops.length,(i+.995)/shops.length))
const porcelain=shops.map(row=>Number('0x'+row[2].slice(1)))
function lettering(){
 return new T.MeshBasicMaterial({side:T.DoubleSide,map:paint(256*shops.length,112,c=>{
   for(const [i,[name,en,col]] of shops.entries()){
     c.save();c.translate(i*256,0)
     c.fillStyle=i>9?'#103c68':'#150d22';c.fillRect(0,0,256,112)
     c.textAlign='center';c.shadowColor=col;c.strokeStyle=col;c.lineWidth=2;c.shadowBlur=9
     c.strokeRect(5,5,246,102)
     c.font='bold 54px "Noto Sans CJK SC",sans-serif'
     c.fillStyle=col;c.fillText(name,128,64,222);c.fillText(name,128,64,222)
     c.lineWidth=.85;c.strokeStyle='#fff7e6';c.strokeText(name,128,64,222)
     c.font='bold 17px sans-serif';c.fillStyle='#ffefdb';c.fillText(en,128,93,217)
     c.restore()
   }
 })})
}
// Recessed shop interiors share an atlas. Vary the silhouettes and
// pools of light independently from the projecting Mandarin signs.
function shopLights(){
 const rand=random(3445)
 return new T.MeshBasicMaterial({map:paint(2048,192,c=>{
   for(let i=0;i<8;i++){
     c.save();c.translate(i*256,0)
     c.beginPath();c.rect(0,0,256,192);c.clip()
     const jazz=i%3===0,food=i%3===1
     const warm=jazz?'#9864cc':food?'#ffbf6c':'#82cbd9'
     c.fillStyle=jazz?'#261633':food?'#672d1d':'#183449';c.fillRect(0,0,256,192)
     const spots=food?4:2
     for(let j=0;j<spots;j++){
       const x=256*(j+.5)/spots,y=12+rand()*22
       const light=c.createRadialGradient(x,y,1,x,y,97)
       light.addColorStop(0,warm);light.addColorStop(1,warm+'00')
       c.fillStyle=light;c.fillRect(0,0,256,192)
       c.fillStyle='#231422';c.fillRect(x-1,0,2,y)
       c.fillRect(x-12,y,24,7)
       c.fillStyle='#ffe2ad';c.fillRect(x-10,y+7,20,3)
     }
     if(jazz){
       for(let j=0;j<7;j++){
         c.fillStyle=j%2?'#432037':'#7f3159'
         c.fillRect(j*9-10,0,6,168);c.fillRect(256-j*9,0,6,168)
       }
     }else for(const y of [81,111]){
       for(let n=0;n<26;n++){
         const x=rand()*256,h=6+rand()*14
         c.fillStyle=['#311422','#187364','#9f4827','#e49133'][n%4]
         c.fillRect(x,y-h,6,h);c.fillRect(x+2,y-h-5,2,5)
         c.fillStyle='#dbcda4';c.fillRect(x,y-h*.7,6,3)
       }
       c.fillStyle='#241926';c.fillRect(0,y,256,5)
       c.fillStyle=warm;c.fillRect(0,y+5,256,1)
     }
     c.fillStyle='#1b1721';c.fillRect(0,137,256,55)
     c.fillStyle=warm;c.fillRect(0,137,256,3)
     for(let j=0;j<2+i%4;j++){
       const x=rand()*255,y=88+rand()*31
       c.fillStyle=j%2?'#231924':'#39222c'
       c.beginPath();c.ellipse(x,y,9,12,.14,0,7);c.fill()
       c.beginPath();c.ellipse(x,y+36,21,28,0,0,7);c.fill()
     }
     c.restore()
   }
 })})
}
const coloredGlass=new T.MeshPhongMaterial({color:0xb8e6ff,shininess:63,transparent:true,opacity:.19,depthWrite:false})
const lightPool=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 map:paint(128,128,c=>{
   const g=c.createRadialGradient(64,64,0,64,64,63)
   g.addColorStop(0,'#ffffffaa');g.addColorStop(.26,'#ffffff54');g.addColorStop(1,'#ffffff00')
   c.fillStyle=g;c.fillRect(0,0,128,128)
 })})
function atStreet(p:Parts,s:number,x=0){
 const q=at(along(s),x)
 return p.frame(q.x,q.z,q.a,floor(s))
}
function light(p:Parts,c:number,x:number,y:number,z:number,w:number,h:number,d:number){
 p.put(cube,glow,c,x,y,z,w,h,d)
}

// A strip in route UVs keeps the wet joints continuous around bends. The
// mirrored signs slide with the eye, broken up by the same rough pavers.
function streetSurface(){
 const pavementMap=pavement(),dirt=grime()
 const mat=new T.MeshBasicMaterial({map:pavementMap})
 mat.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 streetV;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     streetV=vec3(uv, length(cameraPosition-position));
     vMapUv=uv*vec2(.115,.144);
   `)
   shader.uniforms.dirt={value:dirt}
   shader.fragmentShader='uniform sampler2D dirt; varying vec3 streetV;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     float x=streetV.x, s=streetV.y;
     float dusk=smoothstep(3090.,3180.,s);
     vec3 stone=diffuseColor.rgb;
     float grain=texture2D(map,vMapUv*vec2(1.7,7.)).r-.33;
     float viewZ=streetV.z;
     float edge=abs(x);
     float j=s+(stone.r-.3)*2.1+grain*3.1;
     float pool=texture2D(map,vec2(x*.18,s*.06)).r;
     float wet=clamp(.17+pool*.94+grain*.72,.07,.87);
     vec3 colour=stone*mix(vec3(.74,.58,.68),vec3(.118,.132,.207),dusk);
     float ray=j+min(28.,viewZ*1.35)/max(.94,edge);
     float strip=.5+.5*cos(ray*.306+sign(x)*1.75);
     vec3 neon=mix(vec3(.018,.28,.59),vec3(.86,.018,.112),strip);
     float poolMask=pow(.5+.5*cos(j*.592+sign(x)*1.42),3.);
     float streak=pow(.5+.5*cos(ray*1.21+grain*5.),5.);
     colour+=neon*wet*dusk*(.09+.38*poolMask+.63*streak)*smoothstep(.2,4.6,edge);
     colour+=vec3(.13,.092,.146)*wet*(.21+.53*dusk);
     colour*=1.-.46*smoothstep(4.,6.,edge);
     if(s>3150.){
       vec3 stain=texture2D(dirt,vec2(x*.102+s*.012,s*.043)).rgb;
       float dirtMask=smoothstep(3150.,3170.,s)*(.34+.66*smoothstep(.86,3.54,edge));
       float indoor=smoothstep(3449.,3453.,s)*(1.-smoothstep(3558.,3562.,s));
       float alley=smoothstep(3558.,3562.,s)*(1.-smoothstep(3779.,3782.,s));
       float bazaar=smoothstep(3778.,3784.,s)*(1.-smoothstep(3908.,3913.,s));
       colour=mix(colour,stone*vec3(.09,.085,.118)+vec3(.036,.024,.021)*pool,alley*.91);
       colour*=vec3(1.+.64*bazaar,1.,1.-.41*bazaar);
       float scuff=clamp(stain.r*.78+stain.g*.6+stain.b*.48,0.,.9);
       colour*=1.-scuff*dirtMask;
       colour+=vec3(.133,.078,.032)*stain.b*dirtMask+neon*.074*stain.g*dirtMask;
       if(s>=3990.){
         float garage=smoothstep(3990.,4020.,s)*(1.-smoothstep(4178.,4200.,s));
         float lane=smoothstep(4185.,4202.,s)*(1.-smoothstep(4503.,4515.,s));
         float kitchen=smoothstep(4348.,4351.,s)*(1.-smoothstep(4418.,4422.,s));
         float spill=smoothstep(.22,.62,stain.r+stain.g*.65+grain*.33);
         vec3 wetRoad=stone*vec3(.11,.134,.15)+wet*vec3(.066,.077,.098);
         wetRoad+=mix(vec3(.048,.179,.27),vec3(.49,.23,.073),strip)*(.08+.52*streak+.26*poolMask)*spill;
         colour=mix(colour,wetRoad*(1.-scuff*.6),garage);
         vec3 pavers=stone*vec3(.32,.23,.155)*(.74+.32*cos(.63*s+x*.26))*(1.-scuff*.62);
         pavers+=vec3(.49,.095,.023)*poolMask*wet*(.21+.53*spill);
         colour=mix(colour,pavers,lane);
         vec2 joint=abs(fract(vec2(x,s)*1.61)-.5);
         float grout=smoothstep(.447,.496,max(joint.x,joint.y));
         colour=mix(colour,vec3(.196,.159,.112)*(.62+pool)*(1.-.44*grout-.34*scuff),kitchen);
         if(s>4504.){
           float tube=smoothstep(4648.,4654.,s)*(1.-smoothstep(4755.,4762.,s));
           float tyre=abs(abs(mod(x+1.07,2.14)-1.07)-.68);
           float grit=texture2D(map,vec2(.88*x,s*.79)).r;
           float tracks=(1.-smoothstep(.06,.27,tyre+grain*.16))*(1.-smoothstep(3.,3.7,edge));
           vec3 tar=vec3(.082,.094,.127)*(.32+grit+pool*.6)*(1.-.39*tracks-.41*scuff);
           float ripple=ray+grit*1.8;
           float glint=pow(.5+.5*cos(ripple*.6283),5.);
           vec3 city=mix(vec3(.067,.27,.32),vec3(.64,.21,.066),strip);
           vec3 lamps=mix(city,vec3(.14,.28,.37),tube);
           float bund=smoothstep(4816.,4840.,s);
           lamps=mix(lamps,mix(vec3(.64,.289,.076),vec3(.118,.235,.36),step(0.,x)*smoothstep(4881.,4901.,s)),bund*.71);
           tar+=lamps*(.1+spill+.52*wet)*(.11+glint*.76+streak*.32)*smoothstep(.1,3.3,edge);
           tar+=vec3(.17,.18,.2)*spill*.25;
           colour=mix(colour,tar,smoothstep(4504.,4514.,s));
         }
       }
       if(indoor>0.){
         vec2 cell=fract(vec2(x*.84,s*.81));
         float tile=smoothstep(.0,.034,min(min(cell.x,cell.y),min(1.-cell.x,1.-cell.y)));
         vec3 beam=mix(vec3(.015,.39,.66),vec3(.83,.015,.32),smoothstep(-2.,2.,x));
         colour=mix(colour,(.4+.6*tile)*(vec3(.015,.012,.038)+beam*(.083+streak*.32+poolMask*.28)*wet+stone*.046),indoor);
       }
     }
     diffuseColor.rgb=colour;
   `)
 }
 return mat
}
function surface(p:Parts,start:number,end:number,mat:T.Material){
 const mesh=new T.PlaneGeometry(14,end-start,8,2*(end-start))
 const {position,uv}=mesh.attributes
 for(let i=0;i<position.count;i++){
   const s=start+Math.round(uv.getY(i)*(end-start)*2)*.5
   const x=position.getX(i),q=at(along(s),x)
   position.setXYZ(i,q.x,floor(s),-q.z);uv.setXY(i,x,s)
 }
 mesh.computeVertexNormals()
 p.frame().put(mesh,mat,0xffffff,0,0,0,1,1,1)
}
function rail(p:Parts,s:number,x:number,offset:number,color:number,width:number,depth:number,lit=false){
 const a=at(along(s),x),b=at(along(s+2),x)
 const len=Math.hypot(b.x-a.x,b.z-a.z),dy=floor(s+2)-floor(s)
 p.frame((a.x+b.x)/2,(a.z+b.z)/2,Math.atan2(b.x-a.x,b.z-a.z),floor(s)+dy/2)
 const pitch=Math.atan2(dy,len),l=Math.hypot(len,dy)+.032
 if(lit)p.put(cube,glow,color,0,offset,0,width,depth,l,pitch)
 else p.box(color,0,offset,0,width,depth,l,pitch)
}

export function nightDistrict(scene:T.Scene,block:(z:number)=>Parts,heritage:T.Texture,fronts:T.Texture,tree:T.Material,glass:T.Material){
 const shadow=shadowMaterial(),r=random(80121),road=streetSurface(),boards=lettering()
 const shop=shopLights(),bays=Array.from({length:8},(_,i)=>quad((i+.005)/8,(i+.995)/8))
 const old=new T.MeshLambertMaterial({map:heritage}),newer=new T.MeshLambertMaterial({map:fronts})
 const wall=Array.from({length:5},(_,i)=>quad((i+.004)/5,(i+.996)/5))
 const oldWall=Array.from({length:4},(_,i)=>quad((i+.004)/4,(i+.996)/4))
 const tick={value:0},water=new T.MeshBasicMaterial({color:0x282e59})
 water.onBeforeCompile=shader=>{
   shader.uniforms.seconds=tick
   shader.fragmentShader='uniform float seconds;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     float wave=sin(riverPoint.x*2.+seconds)+sin(riverPoint.z*4.-seconds*1.3);
     float line=.5+.5*cos(riverPoint.x*.26+wave*.32);
     diffuseColor.rgb+=vec3(.93,.22,.11)*pow(line,11.)*(.25+.14*wave);
   `)
   shader.vertexShader='varying vec3 riverPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nriverPoint=(instanceMatrix*vec4(position,1.)).xyz;')
   shader.fragmentShader='varying vec3 riverPoint;\n'+shader.fragmentShader
 }
 const cell=(s:number)=>block(along(s))
 const site=(s:number,x=0)=>atStreet(cell(s),s,x)
 const sign=(p:Parts,i:number,x:number,y:number,z:number,w:number,angle=0)=>{
   p.box(ink,x,y,z,w+.1,w*.44+.1,.138,0,angle)
   p.put(signs[i],boards,0xffffff,x+.077*Math.sin(angle),y,z-.077*Math.cos(angle),w,w*.434,1,0,angle)
   p.put(flat,lightPool,porcelain[i],x+.11*Math.sin(angle),y,z-.11*Math.cos(angle),w*1.72,w*.96,1,0,angle)
 }
 // Huangpu descent. Truss ribs and cables descend with the road to the quay.
 for(let s=3000;s<finish+40;s+=40)surface(cell(s+20),s,s+40,road)
 for(let s=3000;s<3160;s+=2){
   const p=cell(s)
   for(const k of [-1,1]){
     rail(p,s,k*6.58,.33,ink,.56,.77)
     rail(p,s,k*6.58,1.31,0xc3abc5,.128,.126)
     rail(p,s,k*6.29,.53,k>0?0xff6579:0x6eeaff,.052,.059,true)
     rail(p,s,k*3.68,.016,peach,.073,.023,true)
     atStreet(p,s,k*6.58)
     p.box(ink,0,.92,0,.091,.96,.092)
     if(s%10===0){
       p.box(ink,0,2.4,0,.18,4.8,.21)
       light(p,peach,-k*.42,4.74,0,1.15,.095,.35)
       p.put(flat,lightPool,gold,-k*.42,4.7,-.12,3,2,1)
     }
   }
   // Skirts only at the rim. A rigid box under the full width cuts
   // through the sloping deck on the inside of a bend.
   for(const k of [-1,1])rail(p,s,k*6.86,-.56,ink,.23,1.08)
   if(s%20===0){
     atStreet(p,s)
     p.box(0x483a59,0,-(floor(s)+8)/2,0,5,floor(s)+5.9,2.6)
     for(const k of [-1,1]){
       p.box(0x733945,k*6.39,4.97,0,.62,11.38,.87,0,0,k*.133)
       p.box(0xbf6957,k*2.88,10.38,0,6.12,.34,.73,0,0,-k*.19)
       light(p,0xffac79,k*5.91,8.46,-.47,.137,2.25,.04)
     }
   }
 }
 const bank=at(along(3160))
 cell(3105).put(flat,water,0xffffff,bank.x,-5.7,bank.z-145,890,380,1,-Math.PI/2)
 cell(3140).box(0x645468,bank.x,-3.15,bank.z-22,730,6.17,6)
 for(let s=3150;s<finish+65;s+=30){
   const q=at(along(s)),p=cell(s)
   p.box(ink,0,-3.27,q.z,730,6.46,32)
   for(const k of [-1,1]){
     const h=21+r()*52,x=q.x+k*((s>=3990?69:33)+33*r())
     highrise(p,glass,x,q.z,18,18,h,0x9286a5,s%4,false)
     for(let j=2;j<h;j+=3.8)light(p,r()>.52?0xffb665:0x6097cb,x,j,q.z-9.18,7+r()*5,.135,.09)
   }
 }
 // Different silhouettes on the street and on the recessed upper floors.
 for(let s=3160;s<3450;s+=2)for(const k of [-1,1]){
   const p=cell(s)
   rail(p,s,k*5.68,.042,0x514050,3.8,.11)
   rail(p,s,k*3.76,.08,0xb79e92,.126,.168)
   if(s%6<4)rail(p,s,k*3.46,.01,0xd1ad79,.071,.016)
 }
 for(const k of [-1,1])for(let i=0;i<29;i++){
   const s=3165+10*i,q=at(along(s)),p=cell(s).frame(q.x,q.z,q.a)
   const kind=i===8?0:i%7===5?8:Math.floor(r()*10)
   const col=porcelain[kind],vintage=r()<.66
   const h=vintage?13+r()*3:17+r()*11
   const angle=-k*Math.PI/2
   p.box(coal,k*12,h/2,0,8.42,h,11.46)
   p.put(vintage?oldWall[i%4]:wall[i%5],vintage?old:newer,0xc4bdcc,k*7.74,h/2,0,10.14,h,1,0,angle)
   p.box(ink,k*7.58,h-.05,0,.69,.36,10.22)
   if(i%3===0)light(p,col,k*7.24,h-.19,0,.07,.073,10.21)
   for(let j=5.6;j<h-1;j+=3.4){
     for(const a of [-1,0,1])if(r()>.55){
       p.box(ink,k*7.55,j,a*2.8,.21,1.98,1.67)
       light(p,r()<.74?0xffbd76:0xa3dafa,k*7.43,j,a*2.8,.043,1.66,1.26)
       p.box(ink,k*7.38,j,a*2.8,.05,1.71,.075)
       p.box(ink,k*7.38,j+.23,a*2.8,.06,.073,1.32)
     }
     if(r()<.48){
       p.box(0x927c78,k*7.18,j-.62,3.92,.8,.69,1.02)
       for(let n=0;n<5;n++)p.box(ink,k*6.763,j-.83+n*.094,3.92,.03,.044,.85)
     }
   }
   // Lit shop bays with recessed doorways, bottles and canopies.
   p.box(ink,k*7.48,1.94,0,.39,3.88,9.91)
   for(const a of [-1,1]){
     const bay=(kind+(a>0?3:0)+i)%8
     p.put(bays[bay],shop,0xffffff,k*7.19,1.64,a*2.58,3.65,2.76,1,0,angle)
     p.box(coal,k*7.01,.44,a*2.58,.54,.26,3.68)
     if((kind+a)%3===0){
       for(let n=0;n<4;n++)p.box(0x926048,k*6.92,2.62-.112*n,a*2.58,.14,.062,3.5)
     }
     p.put(cube,coloredGlass,0xffffff,k*6.79,1.7,a*2.58,.043,2.83,3.66)
     for(const j of [1,2.64,4.46])p.box(ink,k*6.73,1.67,a*j,.23,3.24,.104)
   }
   p.box(kind%2?0x774039:ink,k*7.04,1.47,0,.19,2.94,1.84)
   light(p,col,k*6.926,2.84,0,.047,.059,1.77)
   for(const a of [-1,1]){
     p.box(0x272339,k*6.92,1.42,a*.448,.094,2.58,.809)
     p.rod(gold,k*6.84,1.27,a*.129,.038,.67,.038)
   }
   p.box(i%2?red:ink,k*6.7,3.36,0,1.95,.175,9.68,0,0,k*.19)
   light(p,col,k*5.73,3.17,0,.073,.098,9.52)
   if(i%5!==3){
     const y=4.46+(kind%4)*.303
     p.box(ink,k*6.68,y,-3.22,2.43,.134,.12)
     sign(p,kind,k*6.1,y,-3.3,2.22+(kind%3)*.31)
   }
   if(i%3!==0||i%5===3)sign(p,kind,k*7.02,4.31,.84,3.42,angle)
   if(i%4===0){
     p.rod(ink,k*4.29,2.8,2.74,.092,5.6,.092)
     light(p,peach,k*4.29,5.43,2.74,.41,.42,.41)
     p.put(flat,lightPool,gold,k*4.29,5.43,2.42,3.58,3.58,1)
     const size=6.2+2*r()
     for(const a of [0,1.4])p.put(flat,tree,0x91709e,k*5.27,size/2,3.62,size*.68,size,1,0,a)
   }else if(i%4===1){
     for(const a of [-1,0,1]){
       p.ellipse(red,k*5.97,2.73,2.68+a*.88,.48,.73,.48)
       light(p,0xff7c35,k*5.97,2.73,2.68+a*.88,.44,.47,.44)
       p.rod(gold,k*5.97,2.24,2.68+a*.88,.05,.29,.05)
     }
   }else if(i%4===2&&i!==8){
     parked(atStreet(p,s+3.46,k*4.98),shadow,i%5)
   }
 }
 function cable(s:number,h:number,lanterns:boolean){
   const p=site(s)
   for(let i=-8;i<=8;i++){
     const x=.86*i,y=h+.015*i*i
     p.box(ink,x,y,0,.886,.042,.044,0,0,.035*i)
     if(lanterns&&i%2===0){
       p.rod(ink,x,y-.14,0,.03,.28,.03)
       p.ellipse(red,x,y-.59,0,.51,.69,.51)
       light(p,0xff8844,x,y-.6,0,.42,.45,.42)
       p.rod(gold,x,y-1.08,0,.051,.32,.051)
       p.put(flat,lightPool,0xff4426,x,y-.59,-.34,1.78,1.78,1)
     }
   }
 }
 for(const s of [3179,3194,3215,3237,3258,3294,3314,3321,3355,3385,3409,3435])
   cable(s,5.58+r()*2,s===3194||s===3237||s===3294||s===3385||s===3435)
 for(const s of [3188,3296]){
   const p=site(s)
   p.rod(ink,4.52,2.71,0,.112,5.42,.112)
   p.box(ink,3.22,5.4,0,2.71,.13,.14)
   sign(p,s===3188?10:11,2.12,4.64,0,2.94)
 }
 for(const s of [3215,3285,3355,3425]){
   const k=s===3285||s===3425?-1:1,p=site(s,5.63*k)
   p.box(0x802130,0,.55,0,.94,.93,2.32)
   p.box(ink,0,1.03,0,1.02,.15,2.42)
   for(let j=-5;j<=5;j++){
     p.box(0xd5a45d,0,1.15,j*.188,.89,.036,.038)
     for(let n=-1;n<=1;n++)p.ellipse(j%3?0xcb5628:0xe9a551,n*.17,1.18,j*.188,.187,.134,.139)
   }
   for(const a of [-1,1])p.rod(ink,0,1.78,a*1.08,.054,1.65,.054)
   p.box(red,0,2.63,0,1.73,.12,2.67)
   light(p,gold,0,2.53,0,1.04,.071,2.43)
   sign(p,8,-k*.78,2.19,0,1.58,-k*Math.PI/2)
 }
 const stop=at(along(3175),5.47)
 const cab=cell(3175).frame(stop.x,stop.z,stop.a+Math.PI,.1)
 automobile(cab,0x328c84,true,0)
 const club=site(3450)
 club.box(ink,0,8.52,0,15,5.04,1)
 for(const k of [-1,1])club.box(ink,5.37*k,3,0,4.26,6,1)
 for(let i=0;i<4;i++){
   for(const k of [-1,1])light(club,i%2?0x8e5aff:0xff2787,k*(3.28+i*.61),2.21+i*.25,-.61,.12,4.42+i*.5,.08)
   light(club,i%2?0x8e5aff:0xff2787,0,4.42+i*.5,-.61,6.68+i*1.22,.116,.08)
 }
 sign(club,0,0,7.56,-.56,6.62)
 // A wet boulevard opens out from the last courtyard. Short strips follow
 // the curve at the same stations as the route and the vehicle wheels.
 const riverside=bundFronts(heritage,lightPool)
 const avenue=random(632),district=boulevard(site,lightPool,shadow,tree)
 for(let s=4510;s<finish+40;s+=2){
   const p=cell(s)
   const tunnel=s>=4650&&s<4760
   for(const k of [-1,1]){
     const quay=k>0&&s>=4890
     rail(p,s,k*5.87,.046,0x51485a,3.98,.11)
     rail(p,s,k*3.93,.105,0xcac1b1,.18,.21)
     if(!tunnel){
       rail(p,s,k*4.89,.106,0xc69b56,.29,.03)
       if(s%14===0){
         const grate=site(s,k*3.68)
         grate.box(ink,0,.016,0,.26,.03,.82)
         for(let j=-3;j<=3;j++)grate.box(0x737681,0,.034,j*.1,.24,.009,.038)
       }
     }
     if(s<4890){
       rail(p,s,k*3.48,.018,0xf5bd46,.09,.022)
       if(s%6===0)rail(p,s,k*.97,.013,0xffefcd,.091,.018)
     }
     if(s%10===0){
       const end=site(s,k*4.12)
       if(tunnel){
         district.tunnel(site(s+5),s+5,k)
       }else if(s>=4890){
         // Cast iron standards leave open sight lines over the right bank.
         const post=site(s,k*(k===1?5.84:4.19))
         post.rod(ink,0,2.18,0,.128,4.37,.128)
         post.rod(ink,0,.66,0,.26,1.15,.26)
         for(const y of [.18,1.18,3.77,4.12])post.rod(0x967243,0,y,0,.31,.095,.31)
         const count=k>0?1:2
         if(count===2)post.box(ink,0,4.28,0,1.49,.104,.116)
         for(let j=0;j<count;j++){
           const x=count===1?0:j*1.28-.64
           post.rod(ink,x,4.33,0,.43,.148,.43)
           post.put(ball,glow,peach,x,4.69,0,.55,.72,.55)
           post.rod(ink,x,5.01,0,.44,.114,.44)
           post.rod(0xd0a367,x,5.12,0,.088,.19,.088)
           post.put(flat,lightPool,gold,x,4.71,-.32,2.98,3.46,1)
         }
         post.put(flat,lightPool,0xdfab68,-k*1.28,.134,0,5.17,7.44,1,-Math.PI/2)
       }else{
         end.rod(ink,0,2.88,0,.108,5.75,.108)
         end.box(ink,-k*.68,5.72,0,1.47,.115,.141)
         light(end,peach,-k*1.17,5.61,0,.78,.1,.26)
         end.put(flat,lightPool,gold,-k*1.17,5.6,-.16,3.12,2.72,1)
         end.put(flat,lightPool,gold,-k*1.35,.043,0,3.9,6.32,1,-Math.PI/2)
       }
     }
     if(quay){
       rail(p,s,6,.21,ink,.32,.44)
       rail(p,s,6,.55,0x787580,.07,.054)
       rail(p,s,6,1.15,0xc4bdd2,.131,.105)
       rail(p,s,6,.81,0xffb875,.051,.056,true)
       const post=site(s,6)
       post.rod(ink,0,.62,0,.122,1.23,.122)
       if(s%8===0){
         light(post,peach,0,1.22,0,.17,.16,.17)
         post.put(flat,lightPool,gold,0,1.22,-.11,1.64,1.64,1)
       }
       continue
     }
     if(tunnel){
       rail(p,s,k*5.07,3.2,0x313044,.48,6.4)
       rail(p,s,k*4.16,4.92,0x6a7883,1.41,1.48)
       rail(p,s,k*1.65,5.65,0x586371,.26,.33)
       rail(p,s,k*1.29,5.74,0x404c57,.21,.23)
       rail(p,s,k*4.12,.51,0xefb36c,.071,.06)
     }else if(s%10===0){
       if(s>=4820){
         riverside(site(s+5),s,k)
         continue
       }
       const b=site(s+5),height=12+avenue()*21,a=-k*Math.PI/2
       const i=district.nextShop()
       b.box(ink,k*12,height/2,0,8.94,height,12.9)
       b.put(wall[i%5],newer,0xabbad5,k*7.5,height/2,0,11.4,height,1,0,a)
       district.store(b,k,s,i)
     }
   }
   if(tunnel)rail(p,s,0,6.13,0x202634,11.6,.53)
 }
 for(const s of [4522,4620,4794,4880,4958]){
   const p=site(s)
   for(let j=-5;j<=5;j++)p.box(0xbab9b1,j*.604,.024,0,.344,.024,2.59)
   p.rod(ink,-4.37,3.09,0,.166,6.18,.166)
   p.box(ink,-1.69,6.074,0,5.47,.12,.13)
   p.box(ink,.39,5.63,0,1.49,.74,.23)
   for(const j of [-1,0,1])p.rod(j===1?0x37fc96:0x353435,.39+.44*j,5.64,-.136,.334,.061,.334,Math.PI/2)
   p.put(flat,lightPool,0x20ff82,.83,5.64,-.23,1.53,1.53,1)
 }
 const boats=embankment(scene,site,lightPool,tree,tick)
 afterHours(site,light,sign,lightPool,shadow)
 return (s:number,t:number,motion:boolean)=>{tick.value=t;boats(s,motion?t:0)}
}

export function nightObstacle(p:Parts,shade:T.Material,o:Hazard,s:number,t:number){
 const d=s-o.s
 if(motorEvent(o)){
   for(let k=-1;k<=1;k++){
     if(k===o.lane)continue
     const v=trafficPose(o,s,k),q=at(along(v.z),v.x)
     p.frame(q.x,q.z,q.a+v.yaw)
     if(v.cones){
       p.box(ink,0,.074,0,1.66,.14,.62)
       for(const a of [-1,1]){
         p.rod(0xc64e22,a*.69,.51,0,.124,.94,.124)
         light(p,Math.sin(t*7)>0?gold:0xff581b,a*.69,1.046,0,.17,.159,.17)
       }
       p.box(0xd14212,0,.591,0,1.71,.483,.14)
       for(let j=-2;j<=2;j++)p.box(0xffefd9,j*.322,.591,-.081,.169,.48,.034,0,0,o.lane>k?-.38:.38)
     }else{
       p.put(flat,shade,0xffffff,0,.021,0,2.38,5.63,1,-Math.PI/2)
       const taxi=o.evening==='convoy'
       const braking=d> -19+k*4&&d<2+k,indicator=v.yaw&&Math.sin(t*8+k)>0?-k:0
       automobile(p,taxi?k>0?0x328c84:0xebb535:o.evening==='merge'?k?0x9b2b26:0xedece4:0x46525b,taxi,v.travel,
         {braking,indicator,steering:v.yaw})
       for(const side of [-1,1]){
         const lamp=indicator===side?0xffab29:braking?0xff3021:0x921b18
         p.put(flat,lightPool,lamp,side*.7,.041,-2.87,.94,braking?4.6:2.7,1,-Math.PI/2)
         p.put(flat,lightPool,lamp,side*.69,.69,-2.37,1.04,.45,1)
         p.put(flat,lightPool,0x829baa,side*.72,.036,4.21,2.22,5.4,1,-Math.PI/2)
       }
     }
   }
   return
 }
 if(o.s>=4000&&o.s<4500&&o.evening!=='shutter')return localObstacle(p,shade,o,s,t)
 if(o.evening==='taxicab'){
   const k=-o.lane
   atStreet(p,o.s,2.39*k)
   p.put(flat,shade,0xffffff,0,.02,0,3.47,5.66,1,-Math.PI/2)
   automobile(p,0x218879,true,0,{braking:true,indicator:Math.sin(t*7)>0?-k:0})
   const a=openDoor(d)
   for(const [y,h,color] of [[.62,.65,0x167465],[1.124,.38,0x253546],[1.341,.069,ink]]){
     p.box(color,-k*(.96+.68*Math.sin(a)),y,.47-.68*Math.cos(a),.103,h,1.36,0,-k*a)
   }
   light(p,0xff884d,-k*(.96+1.36*Math.sin(a)),.63,.47-1.36*Math.cos(a),.081,.56,.11)
   return
 }
 if(o.evening==='bins'){
   atStreet(p,o.s,1.94*o.lane)
   p.put(flat,shade,0xffffff,0,.017,0,2.15,1.85,1,-Math.PI/2)
   for(const k of [-1,1]){
     const x=.36*k
     p.box(k<0?0x194446:0x33465a,x,.59,0,.679,1.02,.86)
     p.box(ink,x,1.14,0,.712,.11,.93,-.083*k)
     p.box(0xd9d3ba,x,.68,-.439,.36,.25,.02)
     for(const a of [-1,1]){
       p.rod(ink,x+.22*a,.109,0,.184,.128,.184,0,0,Math.PI/2)
       light(p,0xff842a,x+.216*a,.976,-.441,.165,.074,.025)
     }
   }
   return
 }
 if(o.evening==='cases'){
   atStreet(p,o.s)
   for(let j=-2;j<=2;j++){
     const x=j*1.34
     p.box(ink,x,.329,0,1.31,.602,.74)
     for(const y of [.072,.432,.59])p.box(0xa19ea1,x,y,0,1.339,.042,.767)
     for(const k of [-1,1]){
       p.box(0xb7bac4,x+.629*k,.32,-.369,.053,.62,.059)
       p.box(0xc3b7ae,x+.36*k,.424,-.39,.092,.182,.067)
       light(p,gold,x+k*.13,.288,-.398,.326,.065,.028)
     }
   }
   return
 }
 if(o.evening!=='rail'&&o.evening!=='shutter')return
 atStreet(p,o.s)
 const rail=o.evening==='rail'
 if(rail){
   for(const k of [-1,1]){
     p.box(ink,k*3.29,.43,0,.117,.86,.143)
     p.box(ink,k*3.29,.072,0,.57,.126,.62)
   }
   for(let j=-8;j<=8;j++)p.box(j%2?0xe15038:0xffebcc,j*.4,.53,0,.406,.23,.16)
   for(const k of [-1,0,1])light(p,gold,2.4*k,.684,0,.194,.081,.19)
 }else{
   const edge=shutterBottom(d)
   for(const k of [-1,1])p.box(ink,3.72*k,2.25,0,.27,4.5,.39)
   p.box(ink,0,4.54,0,7.98,.61,.58)
   for(let j=0;j<18;j++){
     const h=(4.34-edge)/18
     p.box(j%2?0x586783:0x465573,0,edge+(j+.5)*h,0,7.37,h,.21)
   }
   light(p,0xff723a,0,edge+.064,-.13,7.37,.132,.061)
 }
 for(const k of [-1,1])p.put(cube,glow,0xffffbf,k*.247,rail?.53:shutterBottom(d)+.55,-.19,.603,.083,.05,0,0,k*(rail?-.57:.57))
}
