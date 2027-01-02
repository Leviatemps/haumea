import * as T from 'three'
import {ease,type passenger} from './transfer'
import type {Swing} from './swing'
import type {Ride} from './skateMotion'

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
 const arms=['l','r'].map(side=>[bone('upperarm_'+side),bone('lowerarm_'+side),bone('hand_'+side)])
 const saved=[...arms.flat(),model,pelvis,spine,back,chest,neck,head,...legs.flatMap(l=>[l.thigh,l.calf,l.foot])]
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
 // The rig is solved from pelvis to extremities. Refresh each joint once
 // its parent is final, without walking all the way up the rig per query.
 const inverse=new T.Matrix4(),scale=new T.Vector3(),position=new T.Vector3()
 function parentRotation(node:T.Object3D){
   node.parent!.matrixWorld.decompose(position,parent,scale)
 }
 function orient(node:T.Object3D,yaw:number,pitch:number,roll=0){
   parentRotation(node);parent.invert()
   node.quaternion.copy(parent).multiply(q.setFromEuler(euler.set(pitch,yaw,roll,'YXZ')))
   node.updateWorldMatrix(false,false)
 }
 function aim(node:T.Object3D,end:T.Object3D,target:T.Vector3){
   base.setFromMatrixPosition(node.matrixWorld)
   end.updateWorldMatrix(false,false)
   from.setFromMatrixPosition(end.matrixWorld).sub(base).normalize()
   to.copy(target).sub(base).normalize()
   parentRotation(node)
   q.setFromUnitVectors(from,to).multiply(parent)
   node.quaternion.premultiply(q.premultiply(parent.invert()))
   node.updateWorldMatrix(false,false)
 }
 const tip=new T.Vector3()
 function apply(r:Ride,turn:number,t:number){
   if(!r.weight&&!r.focus)return
   for(const {node,p,q} of saved){p.copy(node.position);q.copy(node.quaternion)}
   dirty=true
   if(r.focus){
     // Lean in and look down without shifting the planted shoe.
     spine.rotateX(.13*r.prepare)
     back.rotateX(.08*r.prepare)
     head.rotateX(.16*r.focus)
     if(!r.weight)return
   }
   root.position.setScalar(0);root.quaternion.identity();model.quaternion.identity()
   const {step,leave,after,air,flex,slide:duck}=r
   const balance=(.017*r.sway+.047*r.settle)*(1-leave)
   const lean=turn*.24+r.steer*.32+balance
   const load=.137*flex+.096*air+.398*duck+.013*r.sway+.016*(1-r.speed)+.095*r.boost+.057*r.clearance+.058*r.pop+r.vibration
   const shift=.033*r.sway+.047*flex+.049*leave-.077*r.brake-.054*r.pop
   // The front foot (right) bears the landing first. Shift the mass back
   // between the trucks, then over the free leg as it reaches the ground.
   const height=.796-load+.048*leave-.119*step
   pelvis.parent!.updateWorldMatrix(true,false)
   inverse.copy(pelvis.parent!.matrixWorld).invert()
   pelvis.position.set(-.04-.13*lean+.138*step,height,shift).applyMatrix4(inverse)
   orient(pelvis,1.14-.92*leave+.038*r.sway,.18+.18*duck+.08*flex)
   orient(spine,1.03-.9*leave,.22+.62*duck+.16*flex,lean)
   orient(back,.84-.79*leave,.21+.75*duck+.14*flex,lean)
   orient(chest,.59-.62*leave+.042*r.sway,.22+.85*duck+.12*air+.12*flex-.12*r.brake,lean)
   orient(neck,.32-.32*leave-.13*r.gaze,.12+.53*duck,lean*.57)
   orient(head,.05-lean-.28*r.gaze,.075+.24*duck+.14*r.focus+.06*flex,lean*.26)
   // Independent shoulder and elbow targets keep the hands clear of the knees.
   for(let i=0;i<2;i++){
     const [arm,elbow,hand]=arms[i],side=i===0?1:-1
     const drift=.085*Math.sin(t*(i?3.7:2.9)+i)+.06*Math.sin(t*5.2+side)
     const spread=.58+.24*air+.15*flex-.31*duck-.37*leave
     const lift=side*lean+drift+.19*air+.15*flex
     arm.parent!.updateWorldMatrix(false,false) // clavicle
     arm.updateWorldMatrix(false,false)
     tip.setFromMatrixPosition(arm.matrixWorld)
     tip.x+=side*spread;tip.y+=-.66+lift;tip.z+=-side*.34-.15
     if(i===0&&duck>0)tip.lerp(base.set(.32,.08,-.13),duck)
     aim(arm,elbow,tip)
     elbow.updateWorldMatrix(false,false)
     tip.setFromMatrixPosition(elbow.matrixWorld)
     tip.x+=side*(spread+.1);tip.y+=-.19+lift+.12*Math.cos(2.6*t+side)
     tip.z+=.35-side*.33+.23*duck
     if(i===0&&duck>0){
       // Reach alongside the rear knee rather than through it.
       tip.lerp(base.set(.28,.08,-.14),duck)
     }
     aim(elbow,hand,tip)
     hand.rotateX(.16*side+.09*drift)
   }
   // Solve in the board's frame so both soles remain on the grip tape
   // during banking. Release the rear ankle before unpinning the front.
   for(const [i,{thigh,calf,foot,upper,lower}] of legs.entries()){
     const rear=i===0,side=rear?1:-1
     const yaw=rear?1.54-1.47*step:.93-.48*leave
     hip.copy(thigh.position).applyMatrix4(thigh.parent!.matrixWorld)
     ankle.set(-.057,.092,-side*.247-.03)
     if(rear){
       const plant=Math.max(0,Math.min(.68,after))
       ankle.x+=.34*step
       ankle.z+=.57*step-plant
       ankle.y+=r.rearLift+.158*Math.sin(Math.PI*step)-.12*step+.19*plant
     }else{
       ankle.x+=.024*leave
       ankle.y+=.076*(1-r.descent)*(r.m<0?1:0)+.17*step*Math.max(0,Math.min(1,after))
     }
     // Match foot height to the pitching deck, independently of torso
     // rotation. Flick the lead shoe out of the way of the spinning rail.
     ankle.y+=(rear?-.112:.105)*r.pop+.135*r.clearance
     ankle.x+=(rear?.042:-.14)*r.clearance
     ankle.z+=rear?-.055*r.pop:.083*r.pop
     axis.subVectors(ankle,hip)
     const d=axis.length(),along=(upper*upper-lower*lower+d*d)/(2*d)
     axis.normalize()
     knee.set(1-.9*leave,0,-side*.62+1.39*leave).projectOnPlane(axis).setLength(Math.sqrt(Math.max(0,upper*upper-along*along)))
     knee.add(hip).addScaledVector(axis,along)
     orient(thigh,yaw,Math.PI);aim(thigh,calf,knee)
     orient(calf,yaw,Math.PI);aim(calf,foot,ankle)
     orient(foot,yaw,2.03+(rear?.38*r.rearLift+.19*Math.sin(Math.PI*step):-.23*r.pop),-.31*r.pop+side*.14*r.clearance)
   }
   model.rotation.set(0,Math.PI,0)
   if(r.weight<1)for(const {node,p,q} of saved){
     node.position.lerp(p,1-r.weight);node.quaternion.slerp(q,1-r.weight)
   }
 }
 // The same two-bone solver also pins the shoes to the skid step and
 // cabin floor. Solve in the local forward frame before turning to the door.
 function board(v:ReturnType<typeof passenger>){
   const {u,x,step,crouch,exit}=v
   const weight=ease(u,1.01,1.51)
   if(!weight)return
   for(const {node,p,q} of saved){p.copy(node.position);q.copy(node.quaternion)}
   dirty=true
   root.position.setScalar(0);root.quaternion.identity();model.quaternion.identity()
   const sign=exit?-1:1,fold=ease(u,1.82,2.52)
   pelvis.parent!.updateWorldMatrix(true,false)
   inverse.copy(pelvis.parent!.matrixWorld).invert()
   pelvis.position.set(0,.841-.176*crouch-.185*fold,-.096*crouch).applyMatrix4(inverse)
   orient(pelvis,0,.14*crouch)
   orient(spine,0,.48*crouch)
   orient(back,0,.72*crouch)
   orient(chest,0,.76*crouch)
   orient(neck,0,.53*crouch)
   orient(head,0,.27*crouch)
   for(const [i,{thigh,calf,foot,upper,lower}] of legs.entries()){
     const lead=(i===0)!==exit
     const a=ease(u,lead?1.17:1.55,lead?1.56:2.03)
     const b=ease(u,lead?1.86:2.17,lead?2.23:2.57)
     const lift=.108*(Math.sin(Math.PI*a)+Math.sin(Math.PI*b))
     hip.copy(thigh.position).applyMatrix4(thigh.parent!.matrixWorld)
     ankle.set(i===0?.139:-.139,.093+.343*a+.316*b+lift-step,
       sign*((lead?.077:-.115)+a*(lead?.415:.433)+b*(lead?.637:.616)-x))
     axis.subVectors(ankle,hip)
     const d=axis.length(),along=(upper*upper-lower*lower+d*d)/(2*d)
     axis.normalize()
     knee.set(i===0?.19:-.19,0,1).projectOnPlane(axis).setLength(Math.sqrt(Math.max(0,upper*upper-along*along)))
     knee.add(hip).addScaledVector(axis,along)
     orient(thigh,0,Math.PI);aim(thigh,calf,knee)
     orient(calf,0,Math.PI);aim(calf,foot,ankle)
     orient(foot,0,2.03+.13*Math.sin(Math.PI*a))
   }
   for(let i=0;i<2;i++){
     const [arm,elbow,hand]=arms[i],side=i===0?1:-1
     arm.parent!.updateWorldMatrix(false,false);arm.updateWorldMatrix(false,false)
     const grab=v.reach*(i===0?1:.64)
     tip.set(side*(.4+.12*grab),.89-.24*fold,.14-.23*fold)
     aim(arm,elbow,tip)
     tip.set(side*.29,.72-.31*fold,.41)
     tip.lerp(base.set(side*.625,1.39-step,sign*(.536-x)),grab)
     aim(elbow,hand,tip)
   }
   model.rotation.set(0,Math.PI,0)
   if(weight<1)for(const {node,p,q} of saved){
     node.position.lerp(p,1-weight);node.quaternion.slerp(q,1-weight)
   }
 }
 // In the rig frame +Z is forward. Solve from the hip and shoulder
 // sockets so the feet and wrists stay on their targets while banking.
 function drive(weight:number,brake:number,lean:number,t:number,leaving:boolean){
   if(weight<=0)return
   for(const {node,p,q} of saved){p.copy(node.position);q.copy(node.quaternion)}
   dirty=true
   root.position.setScalar(0);root.quaternion.identity();model.quaternion.identity()
   const rise=Math.sin(weight*Math.PI),bow=.27-.13*brake+.072*rise+.012*Math.sin(10*t)
   pelvis.parent!.updateWorldMatrix(true,false)
   inverse.copy(pelvis.parent!.matrixWorld).invert()
   pelvis.position.set(0,.902+.068*rise,-.214+.035*brake).applyMatrix4(inverse)
   orient(pelvis,0,bow*.38)
   orient(spine,0,bow)
   orient(back,0,bow)
   orient(chest,0,bow)
   orient(neck,-lean*.25,bow*.52,-lean*.34)
   orient(head,-lean*.6,.046,-lean*.57)
   for(let i=0;i<2;i++){
     const side=i===0?1:-1
     const {thigh,calf,foot,upper,lower}=legs[i]
     hip.copy(thigh.position).applyMatrix4(thigh.parent!.matrixWorld)
     const step=side===(leaving?1:-1)?rise:0
     ankle.set(side*(.173+step*.23),.411-.217*step,.126-.22*step)
     axis.subVectors(ankle,hip)
     const d=axis.length(),along=(upper*upper-lower*lower+d*d)/(2*d)
     axis.normalize()
     knee.set(.29*side,0,1).projectOnPlane(axis).setLength(Math.sqrt(Math.max(0,upper*upper-along*along)))
     knee.add(hip).addScaledVector(axis,along)
     orient(thigh,.15*side,Math.PI);aim(thigh,calf,knee)
     orient(calf,0,Math.PI);aim(calf,foot,ankle)
     orient(foot,.135*side,2.03)
     const [arm,elbow,hand]=arms[i]
     arm.parent!.updateWorldMatrix(false,false);arm.updateWorldMatrix(false,false)
     hip.setFromMatrixPosition(arm.matrixWorld)
     tip.set(.267*side,1.139,.356)
     axis.subVectors(tip,hip)
     const a=elbow.position.length(),b=hand.position.length(),l=axis.length()
     const reach=(a*a-b*b+l*l)/(2*l)
     axis.normalize()
     knee.set(side*.68,-1,-.28).projectOnPlane(axis).setLength(Math.sqrt(Math.max(0,a*a-reach*reach)))
     knee.add(hip).addScaledVector(axis,reach)
     aim(arm,elbow,knee);elbow.updateWorldMatrix(false,false)
     aim(elbow,hand,tip)
     hand.rotateX(.21*side)
   }
   model.rotation.set(0,Math.PI,0)
   if(weight<1)for(const {node,p,q} of saved){
     node.position.lerp(p,1-weight);node.quaternion.slerp(q,1-weight)
   }
 }
 // Alternate lead arm with the side of the crane. Keep +Z forward until
 // the solve is complete so the same motion works around turns in Pudong.
 const knuckles=['l','r'].map(s=>bone('middle_01_'+s))
 function swing(v:Swing,line:T.Vector3){
   const {weight,plant,side,anticipation:load,push,tension,sweep,kick,gather,release,reach,flex,glide,vault}=v
   if(!weight)return
   for(const {node,p,q} of saved){p.copy(node.position);q.copy(node.quaternion)}
   dirty=true
   root.position.setScalar(0);root.quaternion.identity();model.quaternion.identity()
   const dip=.13*load+.395*flex
   const yaw=side*(.42*push+.31*tension-.67*gather-.24*glide-.36*reach)
   const lean=.29+.42*load+.38*push-1.09*sweep*tension+.61*gather+.7*glide+.67*flex
   const bank=side*(.34*tension-.46*gather+.19*glide-.31*flex)
   pelvis.parent!.updateWorldMatrix(true,false)
   inverse.copy(pelvis.parent!.matrixWorld).invert()
   pelvis.position.set(-side*.045*flex,.932-dip-.085*gather,-.12*load-.125*flex).applyMatrix4(inverse)
   orient(pelvis,-yaw*.48,lean*.41,-bank*.27)
   orient(spine,yaw*.28,lean*.75,bank*.5)
   orient(back,yaw*.7,lean*.92,bank*.83)
   orient(chest,yaw,lean,bank)
   orient(neck,yaw*.6,lean*.46-.23*push,bank*.54)
   orient(head,yaw*.24,.09-.42*push-.14*tension+.14*kick+.16*flex,bank*.22)
   for(let i=0;i<2;i++){
     const sign=i===0?1:-1,grip=sign===-side
     const {thigh,calf,foot,upper,lower}=legs[i]
     // The off knee leads the jump. The trailing leg passes it as the
     // hips swing through, then unfolds to carry the first landing step.
     const trailing=1-push*.73
     const lift=grip?-.63+.72*load+2.42*kick+1.35*gather+.12*glide+.26*vault:
       .16+1.83*push+.63*load-.59*trailing*tension+.88*kick+1.97*gather+.68*glide
     const bend=grip?.59+.58*load+.22*push-.21*kick+.79*gather+.46*glide:
       .82+1.13*push+.98*kick+.63*load+1.37*gather+.99*glide
     const spread=(grip?.09:.18)+.33*push+.11*kick+.43*gather+.28*glide
     hip.copy(thigh.position).applyMatrix4(pelvis.matrixWorld)
     const pin=grip?reach+plant:reach
     const forward=grip?.164-.365*plant:-.37
     ankle.set(sign*(.158+.116*flex),.097+(grip?.039*plant:.121-.069*flex),forward-.076*flex)
     axis.subVectors(ankle,hip)
     const d=axis.length(),along=(upper**2-lower**2+d*d)/(2*d)
     axis.normalize()
     knee.set(sign*(.32+.41*flex),0,1).projectOnPlane(axis).setLength(Math.sqrt(Math.max(0,upper**2-along**2)))
     knee.add(hip).addScaledVector(axis,along)
     tip.set(sign*spread,-Math.cos(lift),Math.sin(lift)).setLength(upper).add(hip).lerp(knee,pin)
     orient(thigh,sign*.15,Math.PI);aim(thigh,calf,tip)
     orient(calf,sign*.12,Math.PI)
     tip.setFromMatrixPosition(calf.matrixWorld)
     tip.add(base.set(sign*.04,-Math.cos(lift-bend),Math.sin(lift-bend)).setLength(lower)).lerp(ankle,pin)
     aim(calf,foot,tip)
     orient(foot,sign*(.09+.12*gather),2.03+(.65-.51*kick+.31*gather)*(1-pin)+.2*plant+(grip?0:.53)*reach)
     // Keep the loaded shoulder high. The other arm counterbalances the
     // legs, first sweeping back and then opening into the glide.
     const [arm,elbow,hand]=arms[i]
     arm.parent!.updateWorldMatrix(false,false)
     orient(arm,0,0,-sign*Math.PI/2)
     const hook=grip?(1-release)*(1-reach):0
     const open=.56+.57*glide+.43*tension-.21*load
     tip.setFromMatrixPosition(arm.matrixWorld)
     axis.set(sign*open,-.33-.56*load-.58*gather+.54*glide-.34*kick,-.88+.28*sweep+.65*gather)
     axis.lerp(base.set(sign*.34,-.88,grip?-.51:.49),reach)
     axis.lerp(base.set(line.x+sign*.25,line.y-.83*load,line.z+.55*load),hook)
     axis.x+=sign*1.35*hook*(1-hook)
     aim(arm,elbow,tip.add(axis))
     orient(elbow,0,0,-sign*Math.PI/2)
     tip.setFromMatrixPosition(elbow.matrixWorld)
     axis.set(sign*(open-.48*gather),-.13+.46*kick-.57*gather,.19+.53*push+.47*gather)
     axis.lerp(base.set(sign*.19,grip?-.42:-.92,grip?.85:.22),reach)
     axis.lerp(base.set(line.x-sign*.12,line.y-.39*load,line.z+.55*load),hook)
     axis.x+=sign*1.47*hook*(1-hook)
     aim(elbow,hand,tip.add(axis))
     orient(hand,0,0,-sign*Math.PI/2)
     tip.setFromMatrixPosition(hand.matrixWorld)
     axis.lerp(line,hook)
     aim(hand,knuckles[i],tip.add(axis))
   }
   model.rotation.set(0,Math.PI,0)
   if(weight<1)for(const {node,p,q} of saved){
     node.position.lerp(p,1-weight);node.quaternion.slerp(q,1-weight)
   }
 }
 return {reset,apply,board,drive,swing}
}
