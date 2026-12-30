import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {barrelTravel,hasBarrel,fortified,center,ease,gateHeight,level,loadX,moving,type Dispatch} from './course'

// Shared painted wood, ironwork and brass. Bake each rigid assembly once,
// including all of its bands and rivets, then reuse it at every station.
const walnut=0x613524,oak=0xaf6635,honey=0xda914a,iron=0x3e3440,brass=0xc98938
const gold=0xffcf6e,red=0x98253a,teal=0x236363,cream=0xffe6ab
function assemblies(){
 const pieces:T.BufferGeometry[]=[]
 const put=(g:T.BufferGeometry,c:number,x:number,y:number,z:number,angle=0)=>{
   g.rotateZ(angle);g.translate(x,y,z)
   const colors=new Float32Array(g.attributes.position.count*3),color=new T.Color(c)
   for(let i=0;i<colors.length;i+=3)color.toArray(colors,i)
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
 // Metal hoops and alternating staves make the rotation readable.
 for(let i=0;i<16;i++){
   const a=i*Math.PI/8
   put(new T.CylinderGeometry(.515,.515,1.81,2,1,true,a,Math.PI/8-.012).rotateZ(Math.PI/2),[oak,honey,0xc17b41,0xa35b31][i%4],0,0,0)
 }
 for(const side of [-1,1]){
   put(new T.CylinderGeometry(.507,.507,.064,16).rotateZ(Math.PI/2),walnut,.872*side,0,0)
   for(const at of [.4,.825])put(new T.CylinderGeometry(.533,.533,.094,16).rotateZ(Math.PI/2),iron,at*side,0,0)
   for(let j=0;j<8;j++){
     const a=j*Math.PI/4
     put(new T.SphereGeometry(.032,6,4),brass,.825*side,Math.cos(a)*.533,Math.sin(a)*.533)
   }
 }
 put(new T.CylinderGeometry(.526,.526,.185,16).rotateZ(Math.PI/2),red,0,0,0)
 for(const x of [-.118,.118])put(new T.CylinderGeometry(.53,.53,.038,16).rotateZ(Math.PI/2),cream,x,0,0)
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
   box(x,3.54,.29,.34,1.28,.045,red)
   box(x,3.04,.323,.34,.075,.026,gold)
   box(x,3.59,.334,.182,.182,.03,gold,Math.PI/4)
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
   box(i*1.83,.99,.14,1.13,.99,.092,red)
   for(const h of [.89,1.21])for(const d of [-1,1])
     box(i*1.83+d*.185,h,.201,.465,.102,.056,cream,d*.55)
 }
 const gate=bake()
 // Elsewhere a striped canvas blind hangs from the pulleys.
 for(let i=-5;i<=5;i++){
   const x=i*.535,z=.08*Math.sin(i*2)
   box(x,1.31,z,.55,2.38,.19,i%2?teal:cream)
   box(x,.15,z,.55,.18,.21,red)
   box(x,.06,z,.55,.055,.22,gold)
 }
 box(0,.44,.2,6,.12,.15,walnut)
 for(const i of [-1,0,1])for(const side of [-1,1])
   box(i*2.14+side*.17,.92,.28,.48,.11,.08,gold,side*.62)
 const awning=bake()
 // The same paired ropes hang from both wheels. Shear below the
 // fixed anchors so the hanging load stays level through its swing.
 for(const d of [-1,1])put(new T.CylinderGeometry(.035,.035,1,8),0xd6ac6a,d*.93,-.5,.27)
 const ropes=bake()
 for(let j=0;j<5;j++)box(0,-4.21+j*.256,0,2.84,.248,1.06,j%2?oak:honey)
 for(const d of [-1,1]){
   box(d*.93,-3.69,0,.157,1.43,1.13,iron)
   box(0,-3.69,d*.549,2.83,.15,.046,walnut)
   for(const dy of [-.51,0,.51])nail(d*.93,-3.69+dy,.59)
 }
 box(0,-3.69,.591,.862,.862,.09,gold,Math.PI/4)
 box(0,-3.69,.645,.734,.734,.05,teal,Math.PI/4)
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
 return (g:Dispatch)=>{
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
       barrel.rotation.x=-travel/rad+j*1.72
     }
   }
   for(let i=used;i<pool.length;i++)pool[i].root.visible=false
 }
}
