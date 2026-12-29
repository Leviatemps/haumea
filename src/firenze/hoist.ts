import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {cableY,level,wire,type Dispatch} from './course'

// A pair of carpenters' gantries, a hemp line and a travelling brass sheave.
// Bake the fittings into two meshes, one fixed and one riding the cable.
export function hoist(scene:T.Scene){
 const parts:T.BufferGeometry[]=[]
 const timber=0x613326,oak=0xab6336,iron=0x372d38,brass=0xc37d2e,gold=0xffce68,red=0xa11c32
 function piece(geo:T.BufferGeometry,c:number,x=0,y=0,z=0,angle=0){
   const g=geo.index?geo.toNonIndexed():geo
   g.rotateZ(angle);g.translate(x,y,z)
   const colors=new Float32Array(g.attributes.position.count*3),tone=new T.Color(c)
   for(let i=0;i<colors.length;i+=3)tone.toArray(colors,i)
   g.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(g)
 }
 function box(x:number,y:number,z:number,w:number,h:number,d:number,c:number,a=0){
   piece(new T.BoxGeometry(w,h,d),c,x,y,z,a)
 }
 function pin(x:number,y:number,z:number,r:number,d:number,c:number){
   piece(new T.CylinderGeometry(r,r,d,12).rotateX(Math.PI/2),c,x,y,z)
 }
 function build(){
   const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshLambertMaterial({vertexColors:true}))
   for(const g of parts)g.dispose()
   parts.length=0;scene.add(mesh)
   return mesh
 }
 for(const s of [wire.start,wire.end]){
   const y=level(s),top=cableY(s),h=top-y
   for(const d of [-1,1]){
     const x=3.19*d
     box(x,y+h/2,-s,.29,h+.78,.36,timber)
     box(x,y+.31,-s,.48,.72,.56,oak)
     box(x,top-.12,-s,.47,.69,.54,oak)
     for(const a of [y+.12,y+.61,top-.4,top+.15]){
       box(x,a,-s,.51,.092,.59,iron)
       pin(x,a,-s+.301,.037,.04,gold)
     }
     box(2.48*d,top-.75,-s,.18,2.1,.24,oak,d*Math.PI/4)
     box(x,top-1.23,-s+.21,.42,1.37,.074,red)
     box(x,top-1.88,-s+.26,.43,.075,.04,gold)
     box(x,top-1.1,-s+.256,.225,.225,.04,gold,Math.PI/4)
     box(x,top-1.1,-s+.284,.114,.114,.04,red,Math.PI/4)
     piece(new T.SphereGeometry(.138,10,6),brass,x,top+.46,-s)
   }
   box(0,top,-s,7.53,.28,.39,timber)
   box(0,top+.16,-s,7.61,.083,.46,oak)
   box(0,top-.09,-s+.2,7.38,.038,.03,brass)
   box(0,top+.07,-s,.91,.91,.46,brass,Math.PI/4)
   box(0,top+.07,-s+.04,.78,.78,.46,red,Math.PI/4)
   // Double chevron marking the upward gesture.
   for(const d of [-1,1])for(const dy of [-.04,.135])
     box(d*.113,top+dy,-s+.29,.305,.068,.04,gold,-d*.62)
 }
 const pts=[]
 for(let s=wire.start;s<=wire.end;s++)pts.push(new T.Vector3(0,cableY(s),-s))
 piece(new T.TubeGeometry(new T.CatmullRomCurve3(pts),32,.038,7,false),timber)
 const frame=build()
 frame.castShadow=frame.receiveShadow=true
 for(const d of [-1,1]){
   piece(new T.CylinderGeometry(.156,.156,.042,16).rotateZ(Math.PI/2),brass,d*.088,.074,0)
   box(d*.1,-.111,0,.043,.4,.132,iron)
   box(d*.18,-.34,0,.37,.045,.065,brass,-d*.51)
   box(d*.441,-.42,0,.085,.149,.14,gold)
   for(let i=0;i<6;i++)box(d*(.165+.036*i),-.42,0,.018,.116,.116,oak)
 }
 box(0,-.42,0,.89,.103,.108,iron)
 pin(0,-.227,.057,.127,.1,gold)
 pin(0,-.227,.117,.082,.04,red)
 box(0,-.23,.145,.072,.072,.025,gold,Math.PI/4)
 const carriage=build()
 return (g:Dispatch)=>{
   frame.visible=carriage.visible=g.s>0&&g.s<222
   if(!frame.visible)return
   // After release the empty handle coasts into its stop.
   const s=g.tookWire?T.MathUtils.clamp(g.s,wire.catch,wire.end-.66):wire.catch
   carriage.position.set(0,cableY(s),-s)
 }
}
