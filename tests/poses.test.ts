import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {Vector3} from 'three/webgpu'
import {Hero} from '../src/hero'

test('hero rig remains stable during spins, landing, transfers and pause',async()=>{
  Object.assign(globalThis,{self:globalThis,createImageBitmap:async()=>({width:256,height:256})})
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const data=await readFile('public/assets/models/hero.glb')
  const model=await loader.parseAsync(Uint8Array.from(data).buffer,'')
  const hero=new Hero(model)
  const hand=model.scene.getObjectByName('hand_l')!
  const position=()=>hand.getWorldPosition(new Vector3())
  for(const fps of [15,60]){
    for(const pose of ['run','jump','fall','run','slide','run','jump','idle','jump','run']){
      for(let i=0;i<fps*.36;i++){
        const yaw=pose==='jump'?Math.PI:0
        hero.root.rotation.y=yaw
        const update=(dt:number)=>hero.update(dt,pose,14,.4,i/fps,yaw,pose==='idle'?1:0,undefined,fps===15)
        update(1/fps)
        const before=position()
        assert.ok(before.length()<2.5)
        update(0)
        assert.ok(before.distanceTo(position())<1e-5,pose+' drift on pause')
        for(const foot of hero.feet)assert.ok(foot.getWorldPosition(new Vector3()).length()<2.5)
      }
    }
  }
})
