import {codes} from '../sim/duels'
import * as T from 'three/webgpu'
import {GLTFLoader,type GLTF} from 'three/addons/loaders/GLTFLoader.js'
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {positionLocal,uniform,vec3,sin} from 'three/tsl'

export const wind = uniform(0)
export type Stone = 'slate'|'wall'|'planks'|'cliff'|'soil'|'moss'
const materials:Stone[]=['slate','wall','planks','cliff','soil','moss']
const flora = ['palm','vine','tree','plant','fern','flowers']
const names=['gate','idol','temple','pillar','hero','obstacles','pickups','guardian','flora_lod',...flora,...codes]
const url='./assets/'
// Far meshes reuse the UVs, positions, textures and normals of the full models.
const ruins=['gate','pillar','idol','temple']
function distantModels(models:Record<string,GLTF>,bytes:ArrayBuffer){
  const view=new DataView(bytes)
  let offset=0
  const result:Record<string,T.Group>={}
  for(const name of ruins){
    const group=models[name].scene.clone()
    group.traverse(o=>{
      const mesh=o as T.Mesh
      if(!mesh.isMesh)return
      const count=view.getUint32(offset,true),size=view.getUint32(offset+4,true)
      const indices=new Uint16Array(count)
      MeshoptDecoder.decodeGltfBuffer(new Uint8Array(indices.buffer),count,2,new Uint8Array(bytes,offset+8,size),'TRIANGLES')
      offset+=8+size
      const g=new T.BufferGeometry()
      for(const [key,attr] of Object.entries(mesh.geometry.attributes))g.setAttribute(key,attr)
      g.setIndex(new T.BufferAttribute(indices,1))
      mesh.geometry=g
    })
    result[name]=group
  }
  return result
}
export class Assets{
  distant:Record<string,T.Group>={}
  gltf:Record<string,GLTF>={}
  surface={} as Record<Stone,T.MeshStandardMaterial>
  waves!:T.Texture
  environment!:T.Texture
  async load(renderer:T.WebGPURenderer, progress:(pct:number)=>void){
    const lod=fetch(url+'models/ruins-lod.bin?v=16.1').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)
    const loader=new T.TextureLoader()
    const basis=new KTX2Loader().setTranscoderPath(url+'basis/').setWorkerLimit(2).detectSupport(renderer)
    const gl=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(basis)
    const stoneLibrary=new Map<string,T.MeshStandardMaterial>()
    let done=0
    const part=()=>progress(++done/(names.length+materials.length+2))
    await Promise.all([
      loader.loadAsync(url+'textures/waves.png').then(t=>{
        t.wrapS=t.wrapT=T.RepeatWrapping
        t.anisotropy=2
        this.waves=t
        part()
      }),
      new HDRLoader().loadAsync(url+'hdri/rainforest_trail.hdr').then(t=>{
        t.mapping=T.EquirectangularReflectionMapping
        this.environment=t;part()
      }),
      ...materials.map(async k=>{
        const path=url+'textures/'+k
        const [map,normalMap,arm]=await Promise.all([k==='slate'?basis.loadAsync(path+'.ktx2'):loader.loadAsync(path+'.jpg'),loader.loadAsync(path+'-n.jpg'),loader.loadAsync(path+'-arm.jpg')])
        map.colorSpace=T.SRGBColorSpace
        for(const t of [map,normalMap,arm]){
          t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
        }
        const m=new T.MeshStandardMaterial({map,normalMap,roughnessMap:arm,aoMap:arm,roughness:.93,aoMapIntensity:.74,vertexColors:true,side:T.DoubleSide})
        m.normalScale.setScalar(k==='slate'?1.23:.82)
        if(k==='slate')m.roughness=.81
        this.surface[k]=m;part()
      }),
      ...names.map(async name=>{
        const model=await gl.loadAsync(url+'models/'+name+'.glb'+(codes.includes(name)?'?v=13':''))
        this.gltf[name]=model
        const used=new Map<T.Material,T.Material>()
        model.scene.traverse(o=>{
          if(!(o as T.Mesh).isMesh)return
          const mesh=o as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
          const mat=mesh.material
          if(['gate','temple','pillar','idol'].includes(name)){
            if(!stoneLibrary.has(mat.name))stoneLibrary.set(mat.name,mat)
            mesh.material=stoneLibrary.get(mat.name)!
          }
          if(flora.includes(name)&&mat.isMeshStandardMaterial&&(mat.alphaTest>0||name==='plant'||name==='flowers'||name==='vine')){
            if(!used.has(mat)){
              const leaf=new T.MeshStandardNodeMaterial()
              T.MeshStandardMaterial.prototype.copy.call(leaf,mat)
              const strength=name==='tree'?.007:name==='palm'?.009:.033
              const tilt=sin(wind.mul(1.7).add(positionLocal.x.mul(1.8)).add(positionLocal.z)).mul(positionLocal.y.mul(strength))
              leaf.positionNode=positionLocal.add(vec3(tilt,0,tilt.mul(.59)))
              used.set(mat,leaf)
            }
            mesh.material=used.get(mat) as T.MeshStandardMaterial
          }
          mesh.castShadow=mesh.receiveShadow=true
        })
        part()
      })
    ])
    const data=await lod
    if(data){
      try{this.distant=distantModels(this.gltf,data)}catch{ /* full geometry remains available */ }
    }
    basis.dispose()
  }
}
