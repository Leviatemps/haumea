import * as T from 'three'
import type {ride} from './skate'

// Overlay a sideways stance on the shared runner animation. The mixer must
// see its own transforms again on the next frame, including after a restart.
export function skatePose(root:T.Group){
 const model=root.children[0]
 const bone=(name:string)=>model.getObjectByName(name)!
 const pelvis=bone('pelvis'),spine=bone('spine_01'),back=bone('spine_02'),chest=bone('spine_03')
 const neck=bone('neck_01'),head=bone('Head')
 const legs=['l','r'].map(side=>{
   const thigh=bone('thigh_'+side),calf=bone('calf_'+side),foot=bone('foot_'+side)
   return {thigh,calf,foot,upper:calf.position.length(),lower:foot.position.length()}
 })
 const saved=[model,pelvis,spine,back,chest,neck,head,...legs.flatMap(l=>[l.thigh,l.calf,l.foot])]
   .map(node=>({node,p:node.position.clone(),q:node.quaternion.clone()}))
 let dirty=false
 function reset(){
   if(!dirty)return
   for(const {node,p,q} of saved){node.position.copy(p);node.quaternion.copy(q)}
   dirty=false
 }
 const euler=new T.Euler(),q=new T.Quaternion(),parent=new T.Quaternion()
 const from=new T.Vector3(),to=new T.Vector3(),base=new T.Vector3()
 const hip=new T.Vector3(),ankle=new T.Vector3(),knee=new T.Vector3(),axis=new T.Vector3()
 function orient(node:T.Object3D,yaw:number,pitch:number,roll=0){
   node.parent!.getWorldQuaternion(parent).invert()
   node.quaternion.copy(parent).multiply(q.setFromEuler(euler.set(pitch,yaw,roll,'YXZ')))
 }
 function aim(node:T.Object3D,end:T.Object3D,target:T.Vector3){
   node.getWorldPosition(base)
   end.getWorldPosition(from).sub(base).normalize()
   to.copy(target).sub(base).normalize()
   node.parent!.getWorldQuaternion(parent)
   q.setFromUnitVectors(from,to).multiply(parent)
   node.quaternion.premultiply(q.premultiply(parent.invert()))
 }
 function apply(r:ReturnType<typeof ride>,turn:number,t:number){
   if(!r.weight)return
   for(const {node,p,q} of saved){p.copy(node.position);q.copy(node.quaternion)}
   dirty=true
   // Solve in deck coordinates. The view places the root in the street
   // after this pass, with exactly the same bank and pitch as the trucks.
   root.position.setScalar(0);root.quaternion.identity();model.quaternion.identity()
   const lean=turn*.16+r.steer*.24,duck=r.slide
   const load=.115*r.flex+.094*r.air+.34*duck+.016*Math.sin(5.2*t)
   pelvis.position.copy(pelvis.parent!.worldToLocal(base.set(-.04-.08*lean,.802-load,-.014)))
   orient(pelvis,1.14,.18+.18*duck)
   orient(spine,1.03,.22+.62*duck,lean)
   orient(back,.84,.21+.75*duck,lean)
   orient(chest,.59,.22+.85*duck+.08*r.air,lean)
   orient(neck,.32,.12+.53*duck,lean*.57)
   orient(head,.05-lean,.075+.24*duck)
   // Two-link inverse kinematics keeps both soles on the grip tape while
   // knees absorb the landing, lower under a beam or tuck during an ollie.
   for(const [i,{thigh,calf,foot,upper,lower}] of legs.entries()){
     const side=i===0?1:-1,yaw=i===0?1.54:.93
     thigh.getWorldPosition(hip)
     ankle.set(-.057,.092,-side*.247-.03)
     axis.subVectors(ankle,hip)
     const d=axis.length(),along=(upper*upper-lower*lower+d*d)/(2*d)
     axis.normalize()
     knee.set(1,0,-side*.62).projectOnPlane(axis).setLength(Math.sqrt(Math.max(0,upper*upper-along*along)))
     knee.add(hip).addScaledVector(axis,along)
     orient(thigh,yaw,Math.PI);aim(thigh,calf,knee)
     orient(calf,yaw,Math.PI);aim(calf,foot,ankle)
     orient(foot,yaw,2.03)
   }
   model.rotation.set(0,Math.PI,0)
   if(r.weight<1)for(const {node,p,q} of saved){
     node.position.lerp(p,1-r.weight);node.quaternion.slerp(q,1-r.weight)
   }
 }
 return {reset,apply}
}
