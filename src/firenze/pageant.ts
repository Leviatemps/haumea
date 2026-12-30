import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {bonnet,doublet,footprint,visage} from './atelier'
import {footfall,knee} from './stride'
import {center,ease,laneWidth,level,type Dispatch} from './course'
import {ground} from './roofs'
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
 // Copper-banded indigo vat, wet surface and stirring paddle.
 for(let i=0;i<18;i++){
   const a=2*pi*i/18
   put(new T.BoxGeometry(.278,.835,.068).rotateY(a),i%2?oak:timber,.776*Math.sin(a),.412,.776*Math.cos(a))
 }
 for(const y of [.13,.63,.826])disc(y>.8?gilt:iron,0,y,0,.832,.062)
 disc(0x282242,0,.86,0,.759,.026)
 disc(0x4b3776,0,.88,0,.708,.02)
 for(let i=0;i<3;i++)put(new T.TorusGeometry(.24+i*.126,.012,4,22).rotateX(pi/2),0x8372ae,.083,.891,-.036)
 box(timber,-.44,1.001,0,.074,.472,.093,.64)
 const vat=finish()
 // A striped warp hangs over a timber roller. The bottom is always
 // above a sliding courier. Separate uprights sit on the lane boundaries.
 for(const d of [-1,1]){
   box(timber,d*.929,1.26,0,.092,2.68,.14)
   box(iron,d*.929,.085,0,.156,.23,.418)
   box(gilt,d*.929,2.49,0,.134,.09,.168)
 }
 disc(oak,0,2.343,0,.092,1.94,2)
 const frame=finish()
 for(let i=0;i<20;i++){
   const x=(i-9.5)*.088,f=.047*Math.cos(i*1.41),dy=.05*Math.sin(i*.48)
   box(i%5===1?0xffdfa0:i%3===0?0xc64e30:crimson,x,1.804+dy*.5,f,.091,1.263-dy,.115)
   for(const h of [1.223,1.295])box(honey,x,h+dy,f+.064,.09,.032,.018)
 }
 disc(crimson,0,2.34,0,.134,1.744,2)
 const bolts=finish()
 // One pictogram per lane. Its orientation is the required gesture.
 disc(iron,0,0,0,.305,.068,1)
 disc(gilt,0,0,.042,.271,.036,1)
 disc(0x321f23,0,0,.065,.232,.021,1)
 for(const d of [-1,1])box(linen,d*.074,.018,.098,.225,.069,.028,-d*.756)
 const chevron=finish()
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
   box(timber,x,.54,0,.23,1.34,.27)
   box(iron,x,.08,0,.421,.18,.76)
   disc(iron,x,.94,0,.298,.36,1)
   for(const z of [-.21,.21])disc(oak,x,.94,z,.347,.082,1)
   for(let i=0;i<5;i++)disc(0xd0a361,x,.94,(i-2)*.054,.311,.043,1)
   disc(gilt,x,.94,.286,.116,.094,1)
   box(timber,x,.747,.324,.078,.469,.074)
   disc(iron,x,.54,.401,.064,.23,1)
 }
 const spool=finish()
 for(let i=0;i<24;i++){
   const x=(i-11.5)*.25,h=.82+x*x*.015
   box(i%2?linen:gilt,x,h,0,.263,.071,.071,.03*x)
   if(i%3===1){
     box(crimson,x,h-.14,.036,.198,.315,.038)
     box(honey,x,h-.246,.059,.19,.037,.021)
   }
 }
 const cord=finish()
 // An articulated procession using the same faces and garments as
 // the Florentine crowd. Broad standards mark the occupied lanes.
 disc(timber,0,1.56,0,.037,3.12)
 disc(gilt,0,3.154,0,.083,.169)
 disc(gilt,0,2.966,0,.038,1.24,2)
 box(crimson,0,2.48,0,1.054,.911,.051)
 for(const side of [-1,1])box(honey,side*.488,2.48,.036,.037,.912,.023)
 box(gilt,0,2.057,.042,1.038,.052,.037)
 lily(0,2.503,.062,.73,linen)
 const standard=finish()
 return {vat,frame,bolts,chevron,arch,door,plate,badge,spool,cord,standard}
}

export function pageant(scene:T.Scene){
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
 const geo=models()
 const vat=batch(geo.vat,6),frames=batch(geo.frame,12),bolts=batch(geo.bolts,12)
 const tips=batch(geo.chevron,24,light),arches=batch(geo.arch,4)
 const left=batch(geo.door,4),right=batch(geo.door.clone().scale(-1,1,1),4)
 const plates=batch(geo.plate,4,light),badges=batch(geo.badge,4,light)
 const spools=batch(geo.spool,8),cords=batch(geo.cord,8)
 const banners=batch(geo.standard,16),jackets=batch(doublet(),16),faces=batch(visage(),16),hats=batch(bonnet(),16)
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
 const shades=[0xc58959,0xde9d66,0xbb7448,0xe3aa74]
 const clothDye=[0xffeed9,0xb7d4ff,0xa7ffc6,0xffdb98]
 function guard(x:number,y:number,z:number,cycle:number,side:number,id:number,second:boolean){
   const swing=Math.sin(2*pi*cycle),bob=-.022+.019*Math.cos(cycle*4*pi)
   const skin=shades[id%4],dye=second?lapis:crimson
   const frame=second?0x9bc6ff:0xfff0ce
   put(jackets,x,y+bob,z,0,.065*swing,0,dye)
   put(faces,x,y+1.566+bob,z+.033,0,.14*side,0,skin)
   put(hats,x,y+1.638+bob,z+.025,0,0,.113*side,dye,1.12,1,1.1)
   function bead(c:number,a:number,b:number,d:number,w:number,h:number,l:number){
     put(sphere,x+a,y+b,z+d,0,0,0,c,w,h,l)
   }
   bead(iron,0,1.582+bob,-.028,.116,.122,.11)
   bead(timber,0,.987+bob,0,.177,.058,.143)
   bead(gilt,0,.989+bob,.139,.043,.039,.022)
   bead(honey,0,1.353+bob,.153,.045,.054,.03)
   for(const k of [-1,1]){
     const foot=footfall(cycle,1.18,1,k)
     const leg=knee(.923+bob,.115+foot.lift,foot.z)
     const a=x+k*.121
     bar(iron,a,y+.923+bob,z,a,y+leg.y,z+leg.z,.092)
     bar(timber,a,y+leg.y,z+leg.z,a,y+.09+foot.lift,z+foot.z,.068)
     put(sphere,a,y+.073+foot.lift,z+foot.z+.05,foot.pitch,0,0,iron,.087,.07,.159)
     const hand=k===side?.307:-.146*k*swing,elbow=.067-k*.081*swing
     bar(dye,x+.187*k,y+1.354+bob,z,x+.267*k,y+1.104+bob,z+elbow,.093)
     const h=y+bob+(k===side?1.286:.879)
     bar(linen,x+.267*k,y+1.104+bob,z+elbow,x+.314*k,h,z+hand,.064)
     bead(skin,k*.314,h-y,hand,.061,.073,.064)
     bead(iron,k*.043,1.576+bob,.137,.016,.009,.012)
   }
   put(banners,x+side*.314,y+.081+bob,z+.307,0,.04*swing,.018*swing,frame)
 }
 return (g:Dispatch)=>{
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
     if(o.kind==='dyes'){
       for(let j=-1;j<=1;j++){
         const a=x+j*laneWidth,b=ground(s,j*laneWidth)+(y-level(s)),low=j===o.lane
         put(shadow,a,b+.03,z,rise,0,0,0xffffff,1.17,1,low?1.12:.45)
         if(low){
           put(vat,a,b,z)
           put(tips,a,b+.53,z+.879)
         }else{
           put(frames,a,b,z)
           // Swing on the roller, keeping the gesture marker attached.
           const age=Math.max(0,(.32-remaining)/g.speed)
           const swing=o.impactLane===j?1.36*Math.sin(5.2*age)*Math.exp(-1.64*age):0
           const tilt=swing+.019*Math.sin(g.time*1.86+j)
           const dz=Math.sin(tilt),dy=Math.cos(tilt)
           put(bolts,a,b+2.34*(1-dy),z-2.34*dz,tilt,0,0,clothDye[(s+j)&3])
           put(tips,a,b+2.34-.516*dy-.163*dz,z-.516*dz+.163*dy,tilt,0,pi)
         }
       }
     }else if(o.kind==='lily'){
       put(plates,target,y+.037,z,-pi/2+rise,0,0,o.activated?0x86ffcc:0xffffff,1,1.29,1)
       if(!o.done)put(badges,target,y+.91+.073*Math.sin(g.time*3),z)
     }else if(o.kind==='portal'){
       const open=o.plate?.activated?ease(g.s,o.plate.s-.8,s-.77):ease(g.s,s-.35,s+2.25)
       put(arches,x,y,z)
       put(left,x-2.874,y,z,0,open*pi*.485)
       put(right,x+2.874,y,z,0,-open*pi*.485)
     }else if(o.kind==='winch'){
       const base=ground(s,0),pull=ease(remaining/g.speed,2.4,.78)
       const h=.28*(pull-1)
       const drop=base-ground(s,2.99)
       put(spools,x,base-drop,z,0,0,0,0xffffff,1,1+drop,1)
       put(cords,x,base+h,z)
       put(tips,x,base+.84+h,z+.078,0,0,0,o.second?0xa2e9ff:0xffffff)
     }else{
       // March towards the player. The rank crosses its authored station
       // exactly when the courier arrives, at every speed and after a pause.
       const walk=Math.max(-1,Math.min(3.2,remaining/g.speed))
       const at=s+walk*1.08
       for(let j=-1;j<=1;j++){
         if(j===o.lane)continue
         const a=center(at,o.branch)+j*laneWidth,b=level(at,o.branch)
         put(shadow,a,b+.03,-at,rise,0,0,0xffffff,.59,1,.43)
         guard(a,b,-at,s*.43-walk*.915+j*.34,j<o.lane?1:-1,Math.floor(s)+j+1,!!o.second)
       }
     }
   }
   for(const b of batches){
     b.visible=b.count>0
     if(!b.visible)continue
     b.instanceMatrix.needsUpdate=true
     if(b.instanceColor)b.instanceColor.needsUpdate=true
   }
 }
}
