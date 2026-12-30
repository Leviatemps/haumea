import * as T from 'three'
import {footprint} from './atelier'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {barrelTravel,hasBarrel,fortified,center,ease,gateHeight,level,loadX,moving,type Dispatch} from './course'

// Shared painted wood, ironwork and brass. Bake each rigid assembly once,
// including all of its bands and rivets, then reuse it at every station.
const walnut=0x603a27,oak=0x96603b,honey=0xc18751,iron=0x423e38,brass=0xb48149
const gold=0xffcf6e,red=0x98253a,teal=0x236363,cream=0xffe6ab
function assemblies(){
 const pieces:T.BufferGeometry[]=[]
 const put=(g:T.BufferGeometry,c:number,x:number,y:number,z:number,angle=0)=>{
   g.rotateZ(angle);g.translate(x,y,z)
   const colors=new Float32Array(g.attributes.position.count*3),color=new T.Color(c)
   const p=g.attributes.position
   for(let i=0;i<p.count;i++){
     const px=p.getX(i),py=p.getY(i),pz=p.getZ(i)
     const grain=.92+.063*Math.sin(px*63+py*71+pz*19)+.047*Math.sin(52*py+251*pz)
     colors[3*i]=color.r*grain;colors[3*i+1]=color.g*grain;colors[3*i+2]=color.b*grain
   }
   g.setAttribute('color',new T.BufferAttribute(colors,3));pieces.push(g)
 }
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:number,a=0)=>
   put(new T.BoxGeometry(w,h,d),c,x,y,z,a)
 const nail=(x:number,y:number,z:number,c=gold,r=.044)=>
   put(new T.CylinderGeometry(r,r,.046,10).rotateX(Math.PI/2),c,x,y,z)
 const bake=()=>{
   const geo=mergeGeometries(pieces)
   for(const g of pieces)g.dispose()
   pieces.length=0
   return geo
 }
 // The staves bow out at the bilge. Preserve the existing rolling
 // radius at the midsection, with smaller, recessed heads at the ends.
 const radius=(x:number)=>.533-.106*(x/.904)**2
 for(let i=0;i<20;i++){
   const a=i*Math.PI/10
   const stave=new T.CylinderGeometry(1,1,1.81,2,8,true,a,Math.PI/10-.008).rotateZ(Math.PI/2)
   const p=stave.attributes.position
   for(let j=0;j<p.count;j++){
     const r=radius(p.getX(j))
     p.setXYZ(j,p.getX(j),r*p.getY(j),r*p.getZ(j))
   }
   stave.computeVertexNormals()
   put(stave,[oak,0xb27645,0x95623c,0xa36c41,0x865032,0xad7648][i%6],0,0,0)
 }
 put(new T.CylinderGeometry(.42,.42,1.782,20).rotateZ(Math.PI/2),walnut,0,0,0)
 for(const side of [-1,1]){
   put(new T.CylinderGeometry(.398,.398,.045,20).rotateZ(Math.PI/2),oak,.863*side,0,0)
   for(let i=-2;i<=2;i++)box(.895*side,i*.139,0,.01,.129,2*Math.sqrt(.149-(i*.139)**2),i%2?oak:0xa87242)
   for(const at of [.335,.654,.857]){
     const w=at===.654?.037:.076
     const r=radius(at)+.012
     put(new T.CylinderGeometry(radius(at-w*.5)+.011,radius(at+w*.5)+.011,w,20,1,true)
       .rotateZ(side*Math.PI/2),iron,at*side,0,0)
     for(let j=0;j<6;j++){
       const a=j*Math.PI/3+at
       put(new T.SphereGeometry(.017,5,3),0x89725d,at*side,Math.cos(a)*r,Math.sin(a)*r)
     }
   }
 }
 nail(0,0,.529,walnut,.071)
 nail(0,0,.541,honey,.044)
 const barrel=bake()
 // Timber gantry with stone feet and two pulley wheels.
 for(const d of [-1,1]){
   const x=d*3.13
   box(x,2.52,0,.36,5.23,.54,walnut)
   box(x,.34,0,.62,.86,.75,0xb39373)
   box(x,4.76,0,.58,.82,.72,oak)
   box(d*2.52,4.18,-.21,.19,1.92,.17,oak,d*Math.PI/4)
   for(const h of [.16,.7,4.45,5.04]){
     box(x,h,0,.67,.098,.81,iron)
     nail(x,h,.418)
   }
   // Diagonal mortises, strap iron and binding around the joint.
   for(let j=0;j<4;j++)box(x,3.82+j*.065,0,.4,.047,.59,0xb69369)
   for(const k of [-1,1])box(x+k*.12,2.38,.268,.024,3.24,.032,0x472e21)
   box(x,5.19,.385,.276,.416,.063,iron)
   nail(x,5.18,.427,brass,.052)
 }
 box(0,4.96,0,7.02,.37,.57,walnut)
 box(0,5.19,0,7.14,.11,.68,oak)
 box(0,4.83,.303,6.19,.042,.034,brass)
 for(const d of [-1,1]){
   nail(d*.93,4.84,.313,iron,.265)
   nail(d*.93,4.84,.348,brass,.196)
   nail(d*.93,4.84,.388,walnut,.09)
 }
 const frame=bake()
 // Counterweighted grille with a gilt lower edge and downward chevrons.
 for(let i=-6;i<=6;i++){
   box(i*.46,1.34,0,.126,2.68,.145,walnut)
   put(new T.ConeGeometry(.124,.294,4).rotateX(Math.PI),iron,i*.46,.147,0)
   for(const y of [.44,1.58,2.58])nail(i*.46,y,.195)
 }
 for(const y of [.44,1.58,2.58])box(0,y,0,6,.17,.35,iron)
 box(0,.29,0,5.99,.11,.26,brass)
 for(let i=-1;i<=1;i++){
   box(i*1.83,.99,.14,.991,.77,.092,red)
   for(const h of [.89,1.21])for(const d of [-1,1])
     box(i*1.83+d*.185,h,.201,.465,.102,.056,cream,d*.55)
 }
 const gate=bake()
 // Weighted canvas valance, with shallow curved pleats, seams and
 // scallops rather than a row of solid blocks.
 for(let i=-5;i<=5;i++){
   const x=i*.535,z=.021*Math.cos(i)
   const cloth=i%2?0x814031:0xd9bf8e
   for(let j=-2;j<=2;j++){
     const y=.081*Math.cos(j*.95)
     box(x+j*.107,1.28,z+y,.121,2.286,.052,j%2?cloth:i%2?0x934939:0xe9d1a1)
   }
   put(new T.CylinderGeometry(.267,.267,.096,16).rotateX(Math.PI/2),cloth,x,.286,z)
   box(x,.497,.089,.549,.114,.098,0x85352a)
   box(x,.439,.104,.551,.028,.102,0xce9b56)
 }
 box(0,.35,.095,6,.086,.14,walnut)
 put(new T.CylinderGeometry(.148,.148,6.1,14).rotateZ(Math.PI/2),0x916343,0,2.412,0)
 for(const d of [-1,1]){
   box(.93*d,1.389,.151,.061,2.14,.056,walnut)
   nail(.93*d,.436,.243,iron,.108)
 }
 const awning=bake()
 // The same paired ropes hang from both wheels. Shear below the
 // fixed anchors so the hanging load stays level through its swing.
 for(const d of [-1,1])put(new T.CylinderGeometry(.035,.035,1,8),0xd6ac6a,d*.93,-.5,.27)
 const ropes=bake()
 for(let j=0;j<5;j++){
   const w=2.76+.06*Math.sin(j*3.71)
   const y=-4.21+j*.256
   box(0,y,-.021*Math.sin(j),w,.243,1.024,[oak,honey,0x996340,0xc1894e,0x956442][j])
   for(let m=0;m<3;m++)box(Math.sin(3*j+m)*.52,y+.041*(m-1),.519-.021*Math.sin(j),.84,.013,.012,j%2?oak:walnut)
 }
 for(const d of [-1,1]){
   box(d*.93,-3.69,0,.141,1.362,1.113,iron)
   put(new T.TorusGeometry(.119,.034,6,14),iron,d*.93,-3.036,.27)
   for(let j=0;j<3;j++){
     const x=d*(.773+.049*j)
     put(new T.CylinderGeometry(.027,.027,1.358,7),0xcaac75,x,-3.69,.564)
     box(x,-3.019,0,.047,.052,1.16,0xcaac75)
     box(x,-4.35,0,.047,.052,1.16,0xcaac75)
   }
   box(0,-3.69,d*.549,2.83,.15,.046,walnut)
   for(const dy of [-.51,0,.51])nail(d*.93,-3.69+dy,.59)
 }
 box(0,-3.69,.591,.982,.562,.09,walnut)
 box(0,-3.69,.645,.891,.481,.05,teal)
 for(const side of [-1,1])nail(side*.408,-3.69,.662,brass,.022)
 const load=bake()
 box(0,0,0,.639,.109,.04,cream)
 for(const d of [-1,1])box(.193,d*.119,0,.38,.106,.05,cream,-d*.78)
 return {barrel,frame,awning,gate,load,ropes,arrow:bake()}
}

export function machinery(scene:T.Scene){
 const geo=assemblies()
 function rig(){
   const root=new T.Group()
   const mat=new T.MeshLambertMaterial({vertexColors:true,transparent:true})
   const part=(geometry:T.BufferGeometry)=>{
     const mesh=new T.Mesh(geometry,mat)
     mesh.receiveShadow=true
     root.add(mesh)
     return mesh
   }
   const frame=part(geo.frame),gate=part(geo.gate),load=part(geo.load),arrow=part(geo.arrow)
   const cables=part(geo.ropes)
   cables.matrixAutoUpdate=false
   load.add(arrow)
   const barrels=[part(geo.barrel),part(geo.barrel),part(geo.barrel)]
   scene.add(root)
   return {root,mat,frame,gate,load,arrow,barrels,cables}
 }
 // Adjacent stations are at least 20 m apart with at most one paired
 // junction in view. No new meshes or materials are allocated mid-run.
 const pool=Array.from({length:6},rig)
 // One batch keeps rolling barrels grounded even without shadow maps.
 const shade=new T.InstancedMesh(footprint(),new T.MeshBasicMaterial({
   color:0x321f14,transparent:true,vertexColors:true,depthWrite:false,
   polygonOffset:true,polygonOffsetFactor:-1
 }),pool.length*3)
 shade.frustumCulled=false
 shade.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(shade)
 const patch=new T.Object3D()
 function contact(x:number,y:number,s:number,slope:number,w:number,d:number){
   patch.position.set(x,y+.024,-s)
   patch.rotation.x=Math.atan(slope)
   patch.scale.set(w,1,d)
   patch.updateMatrix()
   shade.setMatrixAt(shade.count++,patch.matrix)
 }
 return (g:Dispatch)=>{
   shade.count=0
   let used=0
   for(let i=Math.max(0,g.firstVisible-3);i<g.items.length;i++){
     const o=g.items[i],d=o.s-g.s
     if(d>78)break
     if(d< -3||!moving(o.kind))continue
     const {root,mat,frame,gate,load,arrow,barrels,cables}=pool[used++]
     root.visible=true
     mat.opacity=ease(d,-3,-.56)*ease(d,78,60)
     const at=o.s
     root.position.set(center(at,o.branch),level(at,o.branch),-at)
     frame.visible=o.kind!=='barrels'
     gate.visible=o.kind==='portcullis'
     if(gate.visible)gate.geometry=fortified(at)?geo.gate:geo.awning
     load.visible=o.kind==='load'
     cables.visible=frame.visible
     if(frame.visible){
       const x=load.visible?loadX(o.lane,d,at,g.speed):0
       const drop=load.visible?Math.sqrt(9-x*x):4.84-gateHeight(d)-.44
       cables.matrix.set(1,-x,0,0, 0,drop,0,4.84, 0,0,1,0, 0,0,0,1)
       cables.matrixWorldNeedsUpdate=true
       gate.position.y=gateHeight(d)
       load.position.set(x,4.84+3-drop,0)
       if(load.visible)contact(root.position.x+x,root.position.y,at,
         level(at+.5,o.branch)-level(at-.5,o.branch),1.83*mat.opacity,.88*mat.opacity)
       arrow.position.set(0,-3.69,.7)
       arrow.rotation.z=o.lane<0?Math.PI:0
     }
     for(let j=0;j<3;j++){
       const barrel=barrels[j]
       barrel.visible=o.kind==='barrels'&&hasBarrel(at,j-1,g.variant+g.deliveries)
       if(!barrel.visible)continue
       const lane=j-1,travel=barrelTravel(d,at,o.branch,lane,g.speed)
       const pos=at+travel,rad=.491+.035*Math.cos(at+j*4)
       const slope=level(pos+.5,o.branch)-level(pos-.5,o.branch)
       barrel.scale.set(1,rad/.533,rad/.533)
       barrel.position.set(center(pos,o.branch)-root.position.x+lane*1.95,
         level(pos,o.branch)-root.position.y+rad*Math.hypot(1,slope),-travel)
       contact(root.position.x+barrel.position.x,level(pos,o.branch),pos,slope,1.14*mat.opacity,.59*mat.opacity)
       barrel.rotation.x=-travel/rad+j*1.72
     }
   }
   shade.visible=shade.count>0
   if(shade.visible)shade.instanceMatrix.needsUpdate=true
   for(let i=used;i<pool.length;i++)pool[i].root.visible=false
 }
}
