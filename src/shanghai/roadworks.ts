import * as T from 'three'
import {smooth,lane,scaffold,type Hazard} from './course'
import {paint,random} from './materials'
import {cube,flat,glow,matte,Parts} from './geometry'

const iron=0x46525b,black=0x22252c,orange=0xee5422,white=0xf8f2de
const cone=new T.CylinderGeometry(.043,.178,.58,12)
const band=new T.CylinderGeometry(.087,.114,.111,12)
const spool=new T.TorusGeometry(.34,.056,6,24)
const roll=new T.CylinderGeometry(.061,.061,6.52,12)
const canvas=new T.PlaneGeometry(6.52,2.1,28,8)
const vertices=canvas.attributes.position
for(let i=0;i<vertices.count;i++){
 const x=vertices.getX(i),v=vertices.getY(i)
 vertices.setXYZ(i,x,2.49+.31*v+.037*Math.cos(x*7.7)-.139*(1-(v/1.05)**2),-v)
}
canvas.computeVertexNormals()

// Paint the markings once, so the repair sites use the same few draw calls.
export function streetWorks(){
 const warning=new T.MeshLambertMaterial({map:paint(1024,128,c=>{
   c.fillStyle='#f8efd3';c.fillRect(0,0,1024,128)
   c.fillStyle='#d04124'
   for(let j=-1;j<10;j++){
     c.beginPath()
     for(const [x,y] of [[0,0],[56,0],[124,128],[68,128]])c.lineTo(x+j*114,y)
     c.fill()
   }
   const r=random(315)
   for(let j=0;j<800;j++){
     c.fillStyle=r()<.5?'#30211230':'#f9d2a935'
     c.fillRect(r()*1024,r()*128,r()*10,.5+r()*3)
   }
   for(let j=0;j<4;j++)for(const y of [14,114]){
     c.fillStyle='#57483c';c.beginPath();c.arc(42+j*313,y,4.7,0,7);c.fill()
   }
 })})
 const signs=['前方施工','小心脚下','鲜果市集','安全通道'].map((label,i)=>
   new T.MeshLambertMaterial({map:paint(512,128,c=>{
     c.fillStyle=['#113f5c','#d5631b','#862729','#144e60'][i];c.fillRect(0,0,512,128)
     c.strokeStyle='#ffedcd';c.lineWidth=4;c.strokeRect(7,7,498,114)
     c.textAlign='center';c.fillStyle='#fff4d8';c.font='bold 83px sans-serif';c.fillText(label,256,93,460)
   })}))
 const awning=new T.MeshLambertMaterial({side:T.DoubleSide,map:paint(512,128,c=>{
   c.fillStyle='#e7d0ac';c.fillRect(0,0,512,128)
   for(let j=0;j<8;j++){
     c.fillStyle='#b6392a';c.fillRect(j*64,0,32,128)
     c.fillStyle='#431f182b';c.fillRect(j*64,0,3,128)
   }
 })})
 function trafficCone(p:Parts,x:number,z:number){
   p.box(black,x,.039,z,.439,.078,.439)
   p.put(cone,matte,orange,x,.363,z,1,1,1)
   p.put(band,matte,white,x,.426,z,1,1,1)
 }
 function repair(p:Parts,shade:T.Material,s:number,t:number){
   const pipe=s>300
   const color=pipe?0x3487ab:orange
   p.put(flat,shade,0xffffff,0,.03,0,7.23,2.83,1,-Math.PI/2)
   // Exposed service run, rim plates and low portable trestles.
   p.box(0x302d28,0,.016,0,5.79,.029,.87)
   for(const k of [-1,1]){
     p.box(0x79746e,0,.039,k*.423,5.93,.058,.103)
     p.rod(k>0?iron:color,0,.159,k*.128,.209,6.19,.209,0,0,Math.PI/2)
     for(const z of [-1,1])trafficCone(p,3.064*k,z*(k>0?1.06:1.55))
     for(const x of k<0?[0,2.73]:[2.73]){
       p.box(black,k*x,.063,0,.185,.126,1.139)
       p.box(iron,k*x,.294,0,.098,.53,.098)
       p.rod(iron,k*x,.154,0,.266,.145,.266,0,0,Math.PI/2)
     }
     p.box(pipe?white:orange,1.39*k,.436,0,2.784,.239,.149)
     p.put(flat,warning,0xffffff,1.39*k,.436,-.079,2.75,.212,1)
     p.rod(black,2.744*k,.579,0,.161,.065,.161)
     p.put(cube,glow,Math.sin(t*5.1+k)>.2?0xffdc58:0xf17e15,2.744*k,.647,0,.109,.108,.103)
   }
   const side=pipe?1:-1
   p.rod(iron,side*3.09,.61,.038,.057,1.21,.057)
   p.box(iron,side*3.09,1.114,.038,1.12,.316,.062)
   p.put(flat,signs[Number(pipe)],0xffffff,side*3.09,1.114,0,1.093,.285,1)
   // Hose reel on the other side of the excavation.
   for(const z of [-.25,.25])p.rod(0x957047,-side*3.02,.405,z,.814,.049,.814,Math.PI/2)
   for(let j=-2;j<=2;j++)p.put(spool,matte,color,-side*3.02,.405,j*.089,.91,.91,1)
   p.rod(iron,-side*3.02,.405,0,.153,.604,.153,Math.PI/2)
 }
 function passage(p:Parts,shade:T.Material,market:boolean){
   p.put(flat,shade,0xffffff,0,.029,.22,8.35,4.45,1,-Math.PI/2)
   for(const k of [-1,1]){
     const x=3.149*k
     for(const z of [-.97,.97]){
       p.box(iron,x,.06,z,.38,.12,.438)
       const h=market?2.49+.31*z:2.55
       p.rod(market?0xb6946a:iron,x,h/2,z,.109,h,.109)
       for(let j=0;j<3;j++)p.rod(j===1?black:0xf4af21,x,.25+j*.219,z,.126,.22,.126)
     }
     if(!market)for(const d of [-1,1])p.rod(0x929895,x,1.276,0,.06,2.97,.06,d*.708)
     p.box(iron,x,market?2.445:2.43,0,.109,.125,2.12,market?-.301:0)
   }
   if(market){
     p.put(canvas,awning,white,0,0,0,1,1,1)
     // Narrow produce tables stand outside the three running lanes.
     for(const k of [-1,1]){
       const x=2.87*k
       for(const z of [-.61,.61])p.box(0x714624,x,.347,z,.46,.694,.102)
       p.box(0xb47642,x,.696,0,.586,.092,1.68)
       for(let j=-1;j<=1;j++){
         const z=j*.537
         p.box(0x86572d,x,.806,z,.561,.148,.49)
         for(const d of [-1,1])p.box(0xc39561,x+.268*d,.883,z,.04,.138,.513)
         for(let n=0;n<6;n++)p.ellipse([0xa3a93d,0xf78a24,0xb73823][j+1],x+(n%3-1)*.152,.924+.023*(n%2),z+(n<3?.109:-.109),.163,.165,.173)
       }
     }
     p.put(roll,matte,0x732f24,0,2.17,-1.03,1,1,1,0,0,Math.PI/2)
     for(let j=-8;j<=8;j++){
       const x=.38*j,h=.774+.055*Math.cos(2.1*j)
       p.box(j%2?0xf7dfb0:0xb5372d,x,2.16-h*.5,-1.03,.381,h,.046)
       p.ellipse(j%2?0xf7dfb0:0xb5372d,x,2.16-h,-1.03,.381,.211,.061)
     }
   }else{
     p.box(0x446577,0,2.549,0,6.595,.147,2.31)
     p.box(iron,0,1.903,-.99,6.55,1.098,.124)
     p.put(flat,warning,0xffffff,0,1.51,-1.058,6.54,.285,1)
   }
   p.put(flat,signs[market?2:3],0xffffff,0,1.909,-1.103,1.648,.412,1)
   for(const k of [-1,1])for(const j of [-1,1])
     p.put(cube,glow,0xfff0cc,k*1.81+j*.173,1.785,-1.101,.471,.078,.035,0,0,j*.663)
 }
 function gantry(p:Parts,shade:T.Material,o:Hazard,seed:number,t:number,s:number){
   const {high,low}=scaffold(o,seed)
   const moving=o.s>500?1-smooth(s,o.s-43,o.s-22):0
   const lintel=high*lane,pallet=low*lane+(o.lane-low)*lane*moving
   p.put(flat,shade,white,0,.026,0,7.9,3.8,1,-Math.PI/2)
   // Coupled tubes define three bays. Keep their dividing lines free
   // of uprights so even a late sidestep doesn't pass through a pole.
   for(const k of [-1,1]){
     const x=3.12*k
     for(const j of [-1,1]){
       p.rod(iron,x,1.56,j*.61,.092,3.12,.092)
       p.box(black,x,.055,j*.61,.31,.11,.342)
       for(let n=0;n<5;n++)p.rod(n%2?black:orange,x,.31+n*.19,j*.61,.118,.19,.118)
       p.box(iron,0,2.77,j*.61,6.47,.128,.097)
     }
     p.rod(iron,x,1.47,0,.071,2.96,.071,k*.43)
     trafficCone(p,x,-1.7)
     p.rod(black,x,3.15,0,.21,.08,.21)
     p.put(cube,glow,Math.sin(t*7.4+k)>.1?0xffbe38:orange,x,3.26,0,.13,.18,.13)
     p.rod(iron,lintel+k*.773,2.2,-.26,.072,1.325,.072)
   }
   for(let j=-2;j<=2;j++)p.box(0x877761,0,2.886,j*.29,6.57,.097,.276)
   p.box(iron,lintel,1.69,-.26,1.88,.8,.178)
   p.put(flat,warning,white,lintel,1.414,-.36,1.86,.239,1)
   for(const k of [-1,1])p.put(cube,glow,0xffdb73,lintel+.204*k,1.822,-.366,.53,.098,.021,0,0,k*.654)
   for(let j=-1;j<=1;j++){
     p.box(0x885b37,pallet+.683*j,.087,0,.183,.162,.903)
     p.box(0xbf9261,pallet,.167,.32*j,1.811,.056,.28)
   }
   for(let j=-2;j<=2;j++)p.rod(j%2?0x33738b:iron,pallet,.331,j*.18,.175,1.75,.175,0,0,Math.PI/2)
   for(const k of [-1,1])p.box(orange,pallet+.56*k,.31,0,.067,.256,.909)
   p.put(flat,warning,white,pallet,.332,-.46,1.79,.215,1)
   for(const k of [-1,1])p.put(cube,glow,0xffdb73,pallet+.203*k,.34,-.481,.481,.062,.015,0,0,-k*.428)
   // Leave the central sightline clear, with the paint aligned to the coins.
   for(const k of [-1,1])p.put(cube,glow,0x82e6b6,o.lane*lane+.177*k,.02,-.64,.077,.014,.488,0,-k*.84)
 }
 return {repair,passage,gantry}
}
