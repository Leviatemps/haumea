import {portraits} from './surfaces'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {bonnet,doublet,footprint,visage} from './atelier'
import {footfall,knee} from './stride'
import {center,ease,laneWidth,level,type Dispatch} from './course'
import {ground} from './roofs'
import {ripple,tension} from './responses'
import {festival} from './festivals'

const timber=0x87502f,oak=0xb0713f,iron=0x43332a,gilt=0xe6a13d,honey=0xffda73
const linen=0xffebbc,crimson=0x962538,jade=0x185958,lapis=0x244779
const pi=Math.PI
// Each rigid prop becomes one vertex-coloured mesh, shared by every
// instance on the course. No geometry is built while running.
function models(){
 const parts:T.BufferGeometry[]=[]
 function put(g:T.BufferGeometry,c:number,x:number,y:number,z:number){
   const tint=new T.Color(c),p=g.attributes.position
   const values=new Float32Array(p.count*3)
   for(let i=0;i<p.count;i++){
     const a=.936+.063*Math.cos(p.getY(i)*83+p.getX(i)*27)
     values[3*i]=tint.r*a;values[3*i+1]=tint.g*a;values[3*i+2]=tint.b*a
   }
   g.setAttribute('color',new T.BufferAttribute(values,3));g.translate(x,y,z);parts.push(g)
 }
 function finish(){
   const mesh=mergeGeometries(parts)
   for(const g of parts)g.dispose()
   parts.length=0
   return mesh
 }
 function box(c:number,x:number,y:number,z:number,w:number,h:number,l:number,angle=0){
   put(new T.BoxGeometry(w,h,l).rotateZ(angle),c,x,y,z)
 }
 function disc(c:number,x:number,y:number,z:number,r:number,h:number,axis=0,n=14){
   const g=new T.CylinderGeometry(r,r,h,n)
   if(axis===1)g.rotateX(pi/2)
   if(axis===2)g.rotateZ(pi/2)
   put(g,c,x,y,z)
 }
 function lily(x:number,y:number,z:number,r:number,c:number){
   const path=new T.Shape()
   path.moveTo(0,.56)
   path.bezierCurveTo(-.32,.19,-.02,.16,-.05,-.13)
   path.bezierCurveTo(-.17,.43,-.65,.18,-.34,-.1)
   path.bezierCurveTo(-.39,.08,-.13,.052,-.14,-.16)
   path.lineTo(-.23,-.33);path.lineTo(-.057,-.26);path.lineTo(0,-.48)
   path.lineTo(.057,-.26);path.lineTo(.23,-.33);path.lineTo(.14,-.16)
   path.bezierCurveTo(.13,.052,.39,.08,.34,-.1)
   path.bezierCurveTo(.65,.18,.17,.43,.05,-.13)
   path.bezierCurveTo(.02,.16,.32,.19,0,.56)
   put(new T.ShapeGeometry(path,6).scale(r,r,1),c,x,y,z)
   box(c,x,y-.154*r,z+.004,r*.42,.068*r,.014)
 }
 // The staves widen towards the lip. The hoops are open in the middle
 // so they cannot cut through the moving surface.
 const staveColors=[0x955325,0x844022,0xa96837,0x965428,0x784226]
 for(let i=0;i<24;i++){
   const a=2*pi*i/24
   const stave=new T.CylinderGeometry(.826,.706,.894,2,1,true,a,pi/12-.006)
   put(stave,staveColors[i%5],0,.44,0)
   const r=.827
   put(new T.SphereGeometry(.027,6,4),0xc98644,r*Math.sin(a),.69,r*Math.cos(a))
 }
 for(const y of [.123,.205,.657,.737,.875]){
   const r=.722+.134*y
   put(new T.CylinderGeometry(r+.005,r-.005,.061,32,1,true),y>.8?0xb57740:iron,0,y,0)
   put(new T.TorusGeometry(r,.012,4,32).rotateX(pi/2),0xbc845c,0,y+.031,0)
 }
 put(new T.TorusGeometry(.798,.042,6,32).rotateX(pi/2),oak,0,.893,0)
 put(new T.CylinderGeometry(.812,.696,.881,24,1,true),0x3f261c,0,.439,0)
 put(new T.CylinderGeometry(.76,.753,.141,28,1,true),0x4c2639,0,.81,0)
 box(timber,-.473,.98,-.23,.069,.72,.064,.64)
 box(0xc08d50,-.675,1.24,-.23,.097,.12,.08,.64)
 for(const d of [-1,1]){
   put(new T.TorusGeometry(.095,.021,5,14).rotateY(pi/2),iron,d*.815,.61,0)
   box(iron,d*.809,.702,0,.065,.132,.068)
 }
 const vat=finish()
 const surface=new T.RingGeometry(.0001,.772,36,13).rotateX(-pi/2)
 // A striped warp hangs over a timber roller. The bottom is always
 // above a sliding courier. Separate uprights sit on the lane boundaries.
 for(const d of [-1,1]){
   box(timber,d*.929,1.26,0,.092,2.68,.14)
   box(iron,d*.929,.085,0,.156,.23,.418)
   box(gilt,d*.929,2.49,0,.134,.09,.168)
 }
 disc(oak,0,2.343,0,.099,1.94,2)
 for(const d of [-1,1]){
   box(timber,d*.929,.08,0,.178,.166,.68)
   for(let j=0;j<5;j++)disc(0xc59b63,d*.929,2.18+j*.039,0,.116,.032,0,8)
   disc(iron,d*.929,2.354,.08,.054,.074,1,8)
   disc(iron,d*.85,2.35,0,.122,.043,2,12)
 }
 const frame=finish()
 // Double counterweighted doors. Lattice above the solid dado leaves
 // a view of the road behind them as the courier approaches the plate.
 for(const d of [-1,1]){
   box(0xc49365,d*3.09,2.03,0,.41,4.35,.76)
   for(const y of [.13,.37,3.54,3.86,4.18])box(y===3.86?jade:linen,d*3.09,y,0,.563,.159,.91)
 }
 box(0xbd8b60,0,4.032,0,6.8,.626,.78)
 box(jade,0,4.037,.423,6.35,.364,.103)
 for(const d of [-1,1]){
   box(linen,0,4.037+d*.304,0,6.91,.121,.94)
   for(let j=1;j<=6;j++)box(gilt,d*(.37+j*.37),4.038,.496,.143,.143,.052,.785)
 }
 disc(gilt,0,4.04,.516,.614,.145,1,24)
 disc(crimson,0,4.04,.596,.526,.072,1,24)
 lily(0,4.04,.657,.859,linen)
 // A vaulted passage through a guild house. Stone returns continue
 // below the street on grades, while the central bay stays traversable.
 const limestone=0xe6c79c,shutter=0x33564a
 for(const d of [-1,1]){
   const x=d*3.958
   box(0xb78a60,x,1.26,-.64,1.378,5.63,2.04)
   for(let i=0;i<9;i++){
     box(i%2?0xc99b74:0xd9b78c,x,.157+i*.437,.398,1.367,.423,.176)
     box(0x935e40,d*3.184,.157+i*.437,-1.28,.32,.422,.63)
   }
   for(const y of [.272,3.54,4.14])box(limestone,x,y,-.55,1.459,.161,2.32)
   box(0x935037,d*2.995,3.87,-.912,.28,.284,1.88)
 }
 box(0x885631,0,3.992,-.861,6.49,.476,1.883)
 for(let j=-4;j<=4;j++)box(timber,j*.645,3.748,-.934,.156,.23,1.71)
 const entrance=finish()
 // Battlements replace the tiled living quarters at the two city walls.
 for(let i=0;i<5;i++){
   for(let j=-4;j<=4;j++){
     box((i+j)%3?0xb99475:0xcbac88,j*1.022,4.522+i*.412,-.571,1.016,.402,2.117)
   }
 }
 for(const h of [4.354,6.52])box(limestone,0,h,-.55,9.455,.192,2.376)
 for(let j=-3;j<=3;j++){
   const x=j*1.351
   box(0xceb08b,x,6.987,-.54,.785,.824,2.19)
   box(limestone,x,7.435,-.54,.884,.129,2.284)
   if(j%2){
     box(0x51382b,x,5.541,.508,.129,.929,.071)
     box(0x51382b,x,5.573,.512,.431,.11,.075)
   }
 }
 const battlement=finish()
 box(0xe3aa74,0,5.46,-.57,9.253,2.652,2.131)
 for(const y of [4.394,4.55,6.55,6.734])box(limestone,0,y,-.55,9.53,.125,2.46)
 for(let j=-2;j<=2;j++){
   const x=j*1.846
   box(0x392925,x,5.37,.526,.917,1.16,.065)
   disc(0x392925,x,5.89,.526,.46,.072,1,18)
   for(let i=0;i<11;i++){
     const a=pi*(i+.5)/11
     box(limestone,x+.528*Math.cos(a),5.89+.528*Math.sin(a),.581,.158,.15,.166,a)
   }
   for(const d of [-1,1]){
     box(limestone,x+d*.53,5.361,.581,.14,1.099,.162)
     box(shutter,x+d*.318,5.361,.593,.25,1.093,.092)
     for(const h of [5,5.74])box(iron,x+d*.323,h,.652,.26,.061,.061)
   }
   box(limestone,x,4.793,.65,1.362,.126,.408)
   box(0xc19365,x,5.54,.567,.05,1.47,.038)
 }
 for(let i=-9;i<=9;i++)box(timber,.497*i,6.785,.55,.175,.21,.892)
 for(const d of [-1,1]){
   put(new T.BoxGeometry(9.92,.17,1.62).rotateX(d*.32),0xaf4929,0,7.114,-.55+d*.763)
   for(let i=-19;i<=19;i++){
     put(new T.CylinderGeometry(.084,.092,1.68,6).rotateX(pi/2+d*.32),i%3?0xbd6134:0xd77a46,i*.253,7.208,-.55+d*.766)
   }
 }
 disc(0xb35a34,0,7.481,-.55,.137,10,2)
 const arch=finish()
 for(let i=0;i<12;i++){
   const x=(i+.5)*.24
   box(i%2?timber:0x64371f,x,.637,0,.235,1.31,.153)
   box(iron,x,2.421,0,.065,2.237,.09)
   box(gilt,x,3.243,.029,.105,.11,.08,.785)
 }
 for(const y of [.13,1.24,2.97,3.56])box(iron,1.44,y,0,2.88,.159,.262)
 for(const x of [.071,2.77])box(iron,x,1.854,0,.15,3.68,.25)
 for(const y of [.14,1.24,2.972])for(let i=0;i<6;i++)disc(gilt,.145+i*.51,y,.153,.045,.045,1,7)
 disc(gilt,1.44,2.078,.123,.57,.047,1)
 disc(jade,1.44,2.078,.168,.505,.065,1)
 lily(1.44,2.07,.23,.88,honey)
 const door=finish()
 for(const [z,r,c] of [[0,.928,iron],[.02,.876,gilt],[.04,.793,jade]])disc(c,0,0,z,r,.059,1,8)
 lily(0,0,.095,1.24,honey)
 const plate=finish()
 lily(0,0,0,.78,0xffdd66)
 const badge=finish()
 // Oak winding drums, short striped tabs and a slightly sagging line.
 for(const side of [-1,1]){
   const x=side*2.99
   // Braced uprights with a working deck above the courier.
   box(timber,x,2.013,0,.204,4.231,.217)
   box(iron,x,.08,0,.407,.18,1.237)
   for(const d of [-1,1]){
     put(new T.BoxGeometry(.111,.96,.122).rotateX(-d*.532),oak,x,.423,d*.256)
     box(oak,x,3.742,d*.443,.178,.196,1.08)
   }
   box(oak,side*2.619,3.35,0,.131,1.216,.143,side*-.729)
   for(let i=0;i<4;i++)disc(0xc19d6e,x,3.544+.058*i,0,.162,.048,0,8)
   disc(iron,x,.94,0,.298,.36,1)
   for(const z of [-.21,.21])disc(oak,x,.94,z,.347,.082,1)
   for(let i=0;i<5;i++)disc(0xd0a361,x,.94,(i-2)*.054,.311,.043,1)
   disc(gilt,x,.94,.286,.116,.094,1)
   box(timber,x,.747,.324,.078,.469,.074)
   disc(iron,x,.54,.401,.064,.23,1)
 }
 for(const d of [-1,1])box(timber,0,3.717,d*.491,6.537,.182,.162)
 for(let i=-2;i<=2;i++)box(i%2?oak:timber,0,3.864,.311*i,6.656,.126,.296)
 const spool=finish()
 for(let i=0;i<36;i++){
   const x=(i-17.5)/6,h=.82+x*x*.015
   put(new T.CylinderGeometry(.041,.041,.177,7).rotateZ(pi/2+.03*x),i%2?0xc18a46:0xf4cc83,x,h,0)
   if(i%5===2){
     const ribbon=new T.PlaneGeometry(.154,.307,2,4)
     put(ribbon,i%3?crimson:0xc15528,x,h-.14,.031)
     box(honey,x,h-.248,.036,.154,.033,.011)
     disc(iron,x,h,0,.057,.057,2,8)
   }
 }
 const cord=finish()
 // An articulated procession using the same faces and garments as
 // the Florentine crowd. Broad standards mark the occupied lanes.
 disc(timber,0,1.56,0,.037,3.12)
 disc(gilt,0,3.154,0,.083,.169)
 disc(gilt,0,2.966,0,.038,1.24,2)
 const pole=finish()
 // Embroider the lily in the cloth grid itself. The motif follows the
 // waves without a rigid decal poking through a waving banner.
 const silk=new T.PlaneGeometry(1.054,.911,38,34)
 put(silk,0xffffff,0,2.48,0)
 const point=silk.attributes.position,thread=silk.attributes.color
 for(let i=0;i<point.count;i++){
   const u=Math.abs(point.getX(i)),v=point.getY(i)-2.491
   const stalk=u<.042+.038*Math.cos(v*19)&&v>-.27&&v<.35
   const band=u<.176&&Math.abs(v+.1)<.037
   const petal=Math.hypot((u-.189)*.93,v-.018)
   const leaf=petal<.133&&petal>.064&&(v>-.017||u<.14||u>.272)
   const tip=v<-.113&&v>-.228&&Math.abs(u-.091+v*.63+.181)<.048
   if(stalk||band||leaf||tip)thread.setXYZ(i,1,.781,.331)
 }
 for(const side of [-1,1])put(new T.PlaneGeometry(.037,.912,1,10),honey,side*.488,2.48,.006)
 put(new T.PlaneGeometry(1.038,.052,14,1),gilt,0,2.057,.006)
 for(let j=-6;j<=6;j++)box(gilt,j*.077,1.984,0,.027,.093,.017)
 const standard=finish()
 return {vat,surface,frame,entrance,battlement,arch,door,plate,badge,spool,cord,standard,pole}
}

export function pageant(scene:T.Scene,motion=true){
 const wood=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const cloth=new T.MeshLambertMaterial()
 const light=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const tint=new T.Color(),pose=new T.Object3D()
 const batches:T.InstancedMesh[]=[]
 function batch(geo:T.BufferGeometry,capacity:number,mat:T.Material=wood){
   const b=new T.InstancedMesh(geo,mat,capacity)
   b.castShadow=b.receiveShadow=mat!==light
   b.frustumCulled=false;b.visible=false;b.count=0
   b.instanceMatrix.setUsage(T.DynamicDrawUsage)
   batches.push(b);scene.add(b)
   return b
 }
 function put(b:T.InstancedMesh,x:number,y:number,z:number,rx=0,ry=0,rz=0,c=0xffffff,w=1,h=1,d=1){
   pose.position.set(x,y,z);pose.rotation.set(rx,ry,rz)
   pose.scale.set(w,h,d);pose.updateMatrix()
   b.setColorAt(b.count,tint.setHex(c));b.setMatrixAt(b.count++,pose.matrix)
 }
 function leaf(b:T.InstancedMesh,x:number,y:number,z:number,angle:number,grade:number){
   // Shear along the street. A rotation in pitch would pull the top
   // hinge away from its jamb.
   pose.rotation.set(0,angle,0);pose.position.set(x,y,z);pose.scale.setScalar(1)
   pose.updateMatrix()
   const m=pose.matrix.elements
   m[1]=-m[2]*grade;m[9]=-m[10]*grade
   b.setMatrixAt(b.count++,pose.matrix)
 }
 const geo=models()
 const vat=batch(geo.vat,6),frames=batch(geo.frame,12)
 const liquid=batch(geo.surface,6,new T.MeshPhongMaterial({shininess:47,specular:0xbcbfc8,side:T.DoubleSide}))
 liquid.castShadow=false
 const waves=ripple(liquid,'vat')
 const portals=batch(geo.entrance,4),arches=batch(geo.arch,4),ramparts=batch(geo.battlement,4)
 const left=batch(geo.door,4),right=batch(geo.door.clone().scale(-1,1,1),4)
 const plates=batch(geo.plate,4,light),badges=batch(geo.badge,4,light)
 const spools=batch(geo.spool,8),cords=batch(geo.cord,8)
 const poles=batch(geo.pole,16),banners=batch(geo.standard,16)
 const lines=ripple(cords,'rope'),flags=ripple(banners,'flag')
 const slack=new T.InstancedBufferAttribute(new Float32Array(cords.instanceMatrix.count*2),2)
 cords.geometry.setAttribute('slack',slack)
 const jackets=batch(doublet(),16),faces=batch(visage(),16),hats=batch(bonnet(),16)
 const sphere=batch(new T.SphereGeometry(1,8,6),176,cloth)
 const limbs=batch(new T.CylinderGeometry(1,1,2,8),160,cloth)
 const shadow=batch(footprint(),48,new T.MeshBasicMaterial({
   color:0x321f14,transparent:true,vertexColors:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1
 }))
 shadow.castShadow=shadow.receiveShadow=false
 const direction=new T.Vector3(),up=new T.Vector3(0,1,0)
 function bar(c:number,x:number,y:number,z:number,a:number,b:number,d:number,r:number){
   direction.set(a-x,b-y,d-z)
   pose.position.set((x+a)/2,(y+b)/2,(z+d)/2)
   pose.scale.set(r,direction.length()/2,r)
   pose.quaternion.setFromUnitVectors(up,direction.normalize());pose.updateMatrix()
   limbs.setColorAt(limbs.count,tint.setHex(c));limbs.setMatrixAt(limbs.count++,pose.matrix)
 }
 const portrait=portraits(faces)
 const shades=[0xc58959,0xde9d66,0xbb7448,0xe3aa74]
 const bath=[0x3f347b,0x73223c,0x175659,0x9b4422]
 let wind=0
 function guard(x:number,y:number,z:number,cycle:number,stride:number,side:number,id:number,second:boolean,attention:number){
   const swing=Math.cos(2*pi*cycle-.22),bob=-.022-(.014+.003*(id%4))*Math.cos(cycle*4*pi-.37)
   const skin=shades[id%4],dye=second?lapis:crimson
   const build=.93+.025*(id%7),capTilt=(id%9-4)*.03
   const look=(.07+attention*(.14+.047*(id%5)))*side
   put(jackets,x,y+bob,z,0,.065*swing,0,dye,build,1,1)
   const blink=motion?Math.max(0,Math.cos(wind*(1.25+.06*(id%8))+id%89))**460:0
   portrait?.setXYZW(faces.count,id%11===0?2:0,blink,0,(id%13-6)/13)
   put(faces,x,y+1.566+bob,z+.033,0,look,0,skin,.94+.031*(id%5),.996+capTilt*.22,1)
   put(hats,x,y+1.638+bob,z+.025,0,look,capTilt,dye,1.04+.041*(id%4),.81+.12*(id%4),1.1)
   function bead(c:number,a:number,b:number,d:number,w:number,h:number,l:number){
     put(sphere,x+a,y+b,z+d,0,0,0,c,w,h,l)
   }
   bead(iron,0,1.582+bob,-.028,.116,.122,.11)
   bead(timber,0,.987+bob,0,.177,.058,.143)
   bead(gilt,0,.989+bob,.139,.043,.039,.022)
   bead(honey,0,1.353+bob,.153,.045,.054,.03)
   for(const k of [-1,1]){
     const foot=footfall(cycle,stride,1,k)
     const leg=knee(.923+bob,.115+foot.lift,foot.z)
     const a=x+k*.121
     bar(iron,a,y+.923+bob,z,a,y+leg.y,z+leg.z,.092)
     bar(timber,a,y+leg.y,z+leg.z,a,y+.09+foot.lift,z+foot.z,.068)
     put(sphere,a,y+.073+foot.lift,z+foot.z+.05,foot.pitch,0,0,iron,.087,.07,.159)
     const hand=k===side?.307:(.136+.018*(id%5))*k*swing,elbow=.067+k*.081*swing
     bar(dye,x+.187*k,y+1.354+bob,z,x+.267*k,y+1.104+bob,z+elbow,.093)
     const h=y+bob+(k===side?1.286:.879)
     bar(linen,x+.267*k,y+1.104+bob,z+elbow,x+.314*k,h,z+hand,.064)
     bead(skin,k*.314,h-y,hand,.061,.073,.064)
     if(!portrait)bead(iron,k*.043,1.576+bob,.137,.016,.009,.012)
   }
   const tilt=.018*swing+.012*Math.sin(id+wind*1.41)
   const poleX=x+side*.314+tilt*1.205
   put(poles,poleX,y+.081+bob,z+.307,0,.04*swing,tilt)
   flags.setXYZW(banners.count,wind+id*.32,second?1:0,0,0)
   put(banners,poleX,y+.081+bob,z+.307,0,.04*swing,tilt)
 }
 return (g:Dispatch)=>{
   wind=motion?g.time:0
   for(const b of batches)b.count=0
   let first=g.firstVisible
   while(first&&g.items[first-1].s>=g.s-10)first--
   for(let i=first;i<g.items.length;i++){
     const o=g.items[i],s=o.s,remaining=s-g.s
     if(remaining>104)break
     if(remaining< -10||!festival(o.kind))continue
     const x=center(s,o.branch),z=-s,y=level(s,o.branch)
     const rise=Math.atan(level(s+.5,o.branch)-level(s-.5,o.branch))
     const target=x+o.lane*laneWidth
     const age=motion&&o.impact?Math.max(0,g.time-o.impact.time):10
     if(o.kind==='dyes'){
       const color=bath[(s+o.lane)&3]
       const struck=o.impactLane===undefined?age:10
       for(let j=-1;j<=1;j++){
         const a=x+j*laneWidth,b=level(s,o.branch),low=j===o.lane
         put(shadow,a,b+.03,z,rise,0,0,0xffffff,1.17,1,low?1.12:.45)
         if(!low){put(frames,a,b,z);continue}
         put(vat,a,b,z)
         waves.setXYZW(liquid.count,wind+s*.17,0,struck,(o.impact?.x??a)-a)
         put(liquid,a,b+.833,z,0,0,0,color)
         // A short, asymmetric crown of droplets only on a real vat hit.
         if(struck<.68)for(let k=0;k<19;k++){
           const t=struck-.013*(k%5)
           const u=k*2.399+s,v=1.46+.95*Math.cos(k*11.37)
           const h=v*t-4.905*t*t
           if(t<=0||h<-.17)continue
           const r=.33+(1+.55*Math.sin(k*57))*t
           const size=(.016+.009*(k%4))*(1-ease(t,.28,.59))
           if(size>0)put(sphere,a+r*Math.sin(u),b+.853+h,z+r*Math.cos(u)-t,0,0,0,k%3?color:0xc2acd6,size,size*(1+Math.abs(v-9.81*t)*.46),size)
         }
       }
     }else if(o.kind==='lily'){
       put(plates,target,y+.037,z,-pi/2+rise,0,0,o.activated?0x86ffcc:0xffffff,1,1.29,1)
       if(!o.done)put(badges,target,y+.91+.073*Math.sin(g.time*3),z)
     }else if(o.kind==='portal'){
       const open=o.plate?.activated?ease(g.s,o.plate.s-.8,s-.77):ease(g.s,s-.35,s+2.25)
       put(portals,x,y,z)
       put(s>=2500&&s<3000?ramparts:arches,x,y,z,0,0,0,s>=4500?0xffead9:0xffffff)
       // The leaves swing uphill/downhill with the street. Keep the
       // lintel and its masonry vertical.
       leaf(left,x-2.874,y,z,open*pi*.485,Math.tan(rise))
       leaf(right,x+2.874,y,z,-open*pi*.485,Math.tan(rise))
     }else if(o.kind==='winch'){
       const base=ground(s,0),drop=base-ground(s,2.99)
       // Keep the crank axle and the rope ends at exactly the same height.
       put(spools,x,base-drop,z,0,0,0,0xffffff,1,1+drop/.94,1)
       const release=o.releasedAt===undefined?0:motion?ease(g.time-o.releasedAt,0,.4):1
       slack.setXY(cords.count,release,drop)
       lines.setXYZW(cords.count,wind+s,tension(remaining/g.speed),age,(o.impact?.x??x)-x)
       put(cords,x,base,z)
     }else{
       // March towards the player. The rank crosses its authored station
       // exactly when the courier arrives, at every speed and after a pause.
       const walk=Math.max(-1,Math.min(3.2,remaining/g.speed))
       const at=s+walk*1.08
       for(let j=-1;j<=1;j++){
         if(j===o.lane)continue
         const a=center(at,o.branch)+j*laneWidth,b=level(at,o.branch)
         put(shadow,a,b+.03,-at,rise,0,0,0xffffff,.59,1,.43)
         const id=Math.imul((Math.floor(s)*3+j)^(g.variant+g.deliveries),0x5bd1e995)>>>0
         const phase=(id>>>16)/65536,stride=1.12+.023*(id%7)
         const startled=age<.8&&Math.abs(a-(o.impact?.x??a))<1.22?Math.sin(5.1*age)*Math.exp(-2.8*age):0
         const cycle=phase-walk*1.08/stride
         guard(a+Math.sign(j-o.lane)*.33*startled,b,-at-.37*startled,cycle,stride,j<o.lane?1:-1,id,!!o.second,
           motion?ease(remaining,8+phase*6,1):0)
       }
     }
   }
   if(portrait&&faces.count)portrait.needsUpdate=true
   for(const b of batches){
     b.visible=b.count>0
     if(!b.visible)continue
     const pulse=b.geometry.getAttribute('pulse')
     if(pulse)pulse.needsUpdate=true
     if(b===cords)slack.needsUpdate=true
     b.instanceMatrix.needsUpdate=true
     if(b.instanceColor)b.instanceColor.needsUpdate=true
   }
 }
}
