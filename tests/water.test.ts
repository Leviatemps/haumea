import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {Wake,water,lagoon,whitewater,gorgeRiver} from '../src/render/water'
import type {Assets} from '../src/render/assets'
import type {Sim} from '../src/sim'

test('wake follows distance travelled and clears on restart',()=>{
  const trail=new Wake()
  const state={s:24,section:24,x:0,speed:14,gliding:true} as Sim
  trail.update(state,null,false)
  state.s+=1.5;state.x=1.95
  const path=trail.update(state,null,false)
  assert.equal(path.x,1.95)
  assert.equal(path.y,0)
  const before=path.clone()
  assert.ok(trail.update(state,null,false).equals(before))
  state.s=0;state.x=-1
  assert.deepEqual(trail.update(state,null,false).toArray(),[-1,-1,-1,-1])
})

for(const forceWebGL of [true,false])test('instanced water shaders '+(forceWebGL?'GLSL':'WGSL'),()=>{
  Object.assign(globalThis,{ImageBitmap:class {}})
  const assets={waves:new T.Texture()} as Assets
  const renderer=new T.WebGPURenderer({canvas:{} as HTMLCanvasElement,forceWebGL})
  renderer.hasFeature=()=>false
  for(const mesh of [water(assets,false),water(assets,true),lagoon(assets,false),lagoon(assets,true),whitewater(assets),gorgeRiver(assets),gorgeRiver(assets,true)]){
    const object=new T.InstancedMesh(mesh.geometry,mesh.material,4)
    const backend=renderer.backend as unknown as {createNodeBuilder(o:T.Object3D,r:T.WebGPURenderer):T.NodeBuilder}
    const builder=backend.createNodeBuilder(object,renderer)
    Object.assign(builder,{scene:new T.Scene(),camera:new T.PerspectiveCamera()})
    builder.build()
    assert.ok(builder.fragmentShader?.includes('texture'))
  }
})
