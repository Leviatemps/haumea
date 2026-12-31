import * as T from 'three'
import type {GLTF} from 'three/addons/loaders/GLTFLoader.js'

// Sample a single copy of the bundled Walk_Loop before the runner takes
// ownership of the rig. All neighbours interpolate the same small table.
export function walking(model:GLTF){
 const clip=T.AnimationClip.findByName(model.animations,'Walk_Loop')!
 const mixer=new T.AnimationMixer(model.scene)
 const nodes=['pelvis','hand_l','lowerarm_l','upperarm_l','Head'].map(n=>model.scene.getObjectByName(n)!)
 const frames=32,n=nodes.length*3
 const keys=new Float32Array(frames*n)
 const at=new T.Vector3()
 mixer.clipAction(clip).play()
 for(let i=0;i<frames;i++){
   mixer.setTime(clip.duration*i/frames)
   model.scene.updateMatrixWorld(true)
   nodes.forEach((b,j)=>at.setFromMatrixPosition(b.matrixWorld).toArray(keys,i*n+3*j))
 }
 mixer.stopAllAction()
 mixer.uncacheRoot(model.scene)
 model.scene.updateMatrixWorld(true)
 return (cycle:number)=>{
   const f=(cycle-Math.floor(cycle))*frames,i=Math.floor(f),u=f-i
   return (joint:number,side=1)=>{
     const j=(i+(side<0?frames/2:0))%frames
     return T.MathUtils.lerp(keys[j*n+joint],keys[((j+1)%frames)*n+joint],u)
   }
 }
}
export type WalkCycle=ReturnType<typeof walking>
