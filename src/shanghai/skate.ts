import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {at} from './avenue'
import {smooth} from './course'
import type {Ride} from './skateMotion'
import {flat,shadowMaterial} from './geometry'

// Laminated maple, kick tails and recessed truck bolts. Merge the static
// colours and hardware into one draw call, keeping the wheels independent.
function board(){
 const parts:T.BufferGeometry[]=[]
 const add=(g:T.BufferGeometry,tint:number,x=0,y=0,z=0)=>{
   const geo=g.index?g.toNonIndexed():g
   const c=new T.Color(tint),n=geo.attributes.position.count
   const rgb=new T.BufferAttribute(new Float32Array(3*n),3)
   for(let i=0;i<n;i++)rgb.setXYZ(i,c.r,c.g,c.b)
   geo.setAttribute('color',rgb);geo.deleteAttribute('uv')
   parts.push(geo.translate(x,y,z))
 }
 const deck=new T.Shape()
 deck.moveTo(-.135,-.39);deck.lineTo(-.135,.39)
 deck.bezierCurveTo(-.131,.552,.131,.552,.135,.39)
 deck.lineTo(.135,-.39);deck.bezierCurveTo(.131,-.552,-.131,-.552,-.135,-.39)
 for(const [color,y,h] of [[0x073f48,.093,.014],[0xe6b067,.107,.008],[0xff6720,.115,.008],[0x142029,.123,.006]]){
   const g=new T.ExtrudeGeometry(deck,{depth:h,bevelEnabled:false,curveSegments:12})
   g.rotateX(-Math.PI/2)
   // Bend the ends while leaving the standing area level.
   const v=g.attributes.position
   for(let i=0;i<v.count;i++)v.setY(i,v.getY(i)+.074*smooth(Math.abs(v.getZ(i)),.388,.516))
   g.computeVertexNormals()
   add(g,color,0,y)
 }
 for(const k of [-1,1]){
   const z=k*.305
   add(new T.BoxGeometry(.118,.031,.083),0x445661,0,.084,z)
   add(new T.CylinderGeometry(.016,.016,.32,10).rotateZ(Math.PI/2),0xb4bfbd,0,.048,z)
   for(const j of [-1,1]){
     add(new T.BoxGeometry(.036,.054,.04),0xa2aeab,.046*j,.068,z)
     for(const m of [-1,1])add(new T.CylinderGeometry(.007,.007,.005,7),0xc0c7ca,.065*j,.13,z+m*.026)
   }
   for(const j of [-1,1])add(new T.BoxGeometry(.117,.004,.021).rotateY(-k*j*.36),0x24e6c6,.052*j,.13,k*.356)
 }
 // Contrasting inlay on the underside makes the half-turn legible.
 for(const side of [-1,1]){
   add(new T.BoxGeometry(.195,.003,.035).rotateY(side*.44),0xff7c28,0,.092,.093*side)
   add(new T.BoxGeometry(.195,.003,.012).rotateY(side*.44),0x38efd3,0,.092,.148*side)
 }
 const root=new T.Group()
 const body=new T.Mesh(mergeGeometries(parts),new T.MeshPhongMaterial({vertexColors:true,shininess:24}))
 body.castShadow=body.receiveShadow=true
 root.add(body)
 parts.length=0
 for(const [radius,depth,color] of [[.048,.055,0xff842a],[.031,.057,0xffdf99],[.017,.06,0x293b45],[.008,.063,0xd4e1e3]]){
   add(new T.CylinderGeometry(radius,radius,depth,16).rotateZ(Math.PI/2),color)
 }
 add(new T.BoxGeometry(.059,.009,.012),0xb4541c,0,0,.023)
 const tire=new T.InstancedMesh(mergeGeometries(parts),new T.MeshLambertMaterial({vertexColors:true}),4)
 root.add(tire)
 const pen=new T.Matrix4()
 function spin(angle:number){
   pen.makeRotationX(angle)
   for(let i=0;i<4;i++)tire.setMatrixAt(i,pen.setPosition(i&1?.143:-.143,.048,i&2?.305:-.305))
   tire.instanceMatrix.needsUpdate=true
 }
 return {root,spin}
}

export function skateboard(scene:T.Scene){
 const {root:deck,spin}=board(),shadow=new T.Mesh(flat,shadowMaterial())
 const axle=new T.Group()
 deck.position.y=-.095
 axle.add(deck)
 scene.add(axle,shadow)
 function draw(r:Ride){
   axle.visible=shadow.visible=r.visible
   if(!r.visible)return
   const {s,x,y,yaw,pitch,roll}=r
   spin(s/.048)
   const q=at(s,x)
   axle.position.set(q.x,y+.101,-q.z)
   axle.rotation.set(pitch,-q.a-yaw,roll+r.flip,'YXZ')
   shadow.position.set(q.x,.032,-q.z)
   shadow.rotation.set(-Math.PI/2,-q.a-yaw,0,'YXZ')
   shadow.scale.set(.55+.24*y,1.25+.3*y,1)
   shadow.material.opacity=.86*(1-smooth(y,0,1.65))
 }
 return {axle,draw}
}
