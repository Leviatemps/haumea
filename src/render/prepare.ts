import {foliageBounds} from './visibility'
import {touch} from '../config'
import * as T from 'three/webgpu'

// Three builds an individual pipeline for each instanced mesh. A normal
// compile sees only the current camera view, missing even adjacent zones.
// Compile the real meshes in the same scene and lighting, without drawing,
// advancing the game or populating any future section of the course.
export async function prepareCourse(scene:T.Scene,guard:T.Object3D,compile:()=>Promise<unknown>,progress:(fraction:number)=>void){
  const models:{mesh:T.InstancedMesh,visible:boolean,culled:boolean}[]=[]
  const pursuing=guard.visible
  scene.traverse(mesh=>{
    if(mesh instanceof T.InstancedMesh)models.push({mesh,visible:mesh.visible,culled:mesh.frustumCulled})
  })
  try{
    guard.visible=true
    for(const {mesh} of models){
      mesh.visible=false
      mesh.frustumCulled=false
      if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere()
      if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox()
      if(touch)foliageBounds(mesh)
    }
    // Yield to the loader between groups on devices without parallel
    // compilation. Keep the same camera and material identities throughout.
    const size=32
    for(let i=0;i<models.length;i+=size){
      const end=Math.min(i+size,models.length)
      for(let j=i;j<end;j++)models[j].mesh.visible=true
      await compile()
      for(let j=i;j<end;j++)models[j].mesh.visible=false
      progress(end/models.length)
      if(end<models.length)await new Promise(resolve=>setTimeout(resolve,0))
    }
  }finally{
    guard.visible=pursuing
    for(const {mesh,visible,culled} of models){
      mesh.visible=visible
      mesh.frustumCulled=culled
    }
  }
}
