import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {at} from './avenue'
import {lane,skateJump,skateLength,smooth,type Run} from './course'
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

// Blend the pose in on descent. A second jump postpones the meeting point.
export function ride(g:Run){
 const m=g.boardMetres
 const preview=g.next?.s===skateJump&&g.distance>skateJump-25
 const after=m-skateLength
 const missed=g.boardMissX!==null&&g.distance<skateJump+14
 const visible=missed||preview||g.boardPending||m>=0&&after<14
 const on=g.skating,air=on?smooth(g.y,0,.62):0
 const mount=g.boardPending?smooth(g.distance-skateJump,0,1.8)*smooth(-g.vy,0,3.8):0
 const weight=on?1:g.boardPending?mount:m<0?0:1-smooth(after,0,3.6)
 const steer=T.MathUtils.clamp((lane*g.lane-g.x)*.42,-.75,.75)
 const slide=on?smooth(.83-g.slide,0,.16)*smooth(g.slide,0,.13):0
 const flex=on?smooth(m,0,.92)*(1-smooth(m,.92,4.6)):0
 return {visible,on,after,weight,steer,slide,air,flex}
}

export function skateboard(scene:T.Scene){
 const {root:deck,spin}=board(),shadow=new T.Mesh(flat,shadowMaterial())
 scene.add(deck,shadow)
 return (g:Run,r:ReturnType<typeof ride>,turn:number)=>{
   deck.visible=shadow.visible=r.visible
   if(!r.visible)return
   const {on,after,steer}=r
   const exiting=after>=0
   let s=g.distance,x=g.x,y=0,yaw=0,pitch=0,roll=0
   if(on){
     y=g.y
     yaw=steer*.38
     pitch=.22*r.air*Math.tanh(g.vy*.31)
     roll=-.094*(turn+steer)
   }else if(exiting){
     // Coast to a stop on the near side of the crossing as the runner
     // steps away. The camera overtakes the board before it leaves view.
     const k=g.boardExitX<0?-1:1
     s+=Math.min(after,6)*(1-Math.min(after,6)/12)-after
     x=g.boardExitX+k*.88*smooth(after,0,5)
     yaw=k*.41*smooth(after,0,3)
     y=g.y*(1-smooth(after,0,3))
   }else{
     // The deck starts rolling beneath the jumper. If they miss, it
     // remains on the pavement, visible until the camera has passed it.
     if(g.boardPending)s+=.96*(1-smooth(s-skateJump,0,1.7))
     else{
       s=skateJump+.96
       x=g.boardMissX??g.x
     }
   }
   spin(s/.048)
   const q=at(s,x)
   deck.position.set(q.x,y+.006,-q.z)
   deck.rotation.set(pitch,-q.a-yaw,roll,'YXZ')
   shadow.position.set(q.x,.032,-q.z)
   shadow.rotation.set(-Math.PI/2,-q.a-yaw,0,'YXZ')
   shadow.scale.set(.55+.24*y,1.25+.3*y,1)
   shadow.material.opacity=.86*(1-smooth(y,0,1.65))
 }
}
