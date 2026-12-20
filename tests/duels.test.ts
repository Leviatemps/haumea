import test from 'node:test'
import assert from 'node:assert/strict'
import {Sim} from '../src/sim'
for(let boss=0;boss<4;boss++){
 test('guardian '+boss+' requires a dodge and rewards a clean run',()=>{
  const s=new Sim(1403,false,null,true)
  s.practice=boss;s.reset()
  s.update(5)
  assert.ok(!s.dead&&s.hearts<3)
  s.update(12)
  assert.ok(s.dead)
  s.reset()
  const a=s.arena!
  assert.equal(a.boss,boss)
  while(s.s<a.end&&!s.dead){s.autoplay();s.update(1/30)}
  assert.ok(!s.dead&&s.hearts===3&&s.victory>2&&s.score>3000)
  assert.ok(s.time>=31.95&&s.time<36.1)
 })
}
test('four arenas connect to the normal course across seeds',()=>{
 for(const seed of [1403,77,32,815,949]){
  const s=new Sim(seed,false,null,true)
  const seen=new Set()
  while(!s.dead&&s.s<4700){
   if(s.arena)seen.add(s.arena.boss)
   s.autoplay();s.update(1/30)
  }
  assert.ok(!s.dead,[seed,s.s,s.reason,s.biome(s.s)].join(' '))
  assert.equal(seen.size,4)
 }
})
import {Group,Mesh,BoxGeometry,MeshBasicMaterial,InstancedMesh} from 'three/webgpu'
import {Batch,Track} from '../src/render/track'
import {installGuardians,attack,Guardians} from '../src/render/guardians'
import {hazard} from '../src/sim'
import {readFile} from 'node:fs/promises'
import {GLTFLoader,type GLTF} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {codes} from '../src/sim/duels'
test('four animated creatures and all attack poses produce valid geometry',async()=>{
 // Parse real compressed meshes and clips in Node with a stand-in image decoder.
 Object.assign(globalThis,{self:globalThis,createImageBitmap:async()=>({width:256,height:256})})
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const models:Record<string,GLTF>={}
 for(const code of codes){
   const data=await readFile('public/assets/models/'+code+'.glb')
   const model=models[code]=await loader.parseAsync(Uint8Array.from(data).buffer,'')
   assert.equal(model.animations[0].tracks.length,7)
   let skinned=0
   model.scene.traverse(m=>{if('isSkinnedMesh' in m)skinned++})
   assert.ok(skinned>0)
 }
 const guardians=new Guardians(new Group(),models)
 const s=new Sim(1403,false,null,true),root=new Group(),track=new Track(s)
 const b=new Batch(root,track)
 installGuardians(b)
 for(const id of ['fire','glow_shield','warning'])b.add(id,new Mesh(new BoxGeometry(),new MeshBasicMaterial()),70,false)
 for(let i=0;i<4;i++){
   s.practice=i;s.reset()
   while(s.arena&&!s.dead){
     s.autoplay();s.update(1/15)
     if(!s.arena)break
     track.set(s.s)
     b.begin()
     guardians.update(track,s,false)
     const active=guardians.models.filter(m=>m.scene.visible)
     assert.equal(active.length,1)
     assert.equal(active[0].scene,models[codes[i]].scene)
     for(const bone of active[0].bones)assert.ok(Math.abs(bone.quaternion.length()-1)<.001)
     for(const o of s.items)if(o.id<0&&o.s>=s.s&&hazard(o.kind))attack(b,s,o)
     b.end()
     if(s.strike&&(s.strike.s-s.s)/s.speed<telegraph)assert.ok(b.count>0)
     for(const mesh of root.children as InstancedMesh[])if(mesh.visible)assert.ok(Number.isFinite(mesh.boundingSphere?.radius))
   }
   assert.ok(!s.dead)
 }
})
import {actionCue,telegraph} from '../src/sim/duels'
test('a single gesture per attack works with delayed reactions and no protection',()=>{
 for(const fps of [15,60])for(const delay of [0,.3,.55])for(let boss=0;boss<4;boss++){
   const s=new Sim(1403,false,null,true)
   s.practice=boss;s.reset()
   const arena=s.arena!
   let last=-1,previous=0,count=0
   while(s.arena&&!s.dead){
     const attack=s.strike
     if(attack&&last!==attack.s){
       const lane=attack.kind==='rock'
       const wait=(attack.s-s.s)/s.speed
       if(wait<(lane?telegraph:actionCue)-delay){
         assert.ok((attack.s-previous)/s.speed>=2.8)
         previous=last=attack.s
         count++
         if(lane){
           const target=arena.attacks.find(o=>o.s===attack.s&&o.kind==='gem')!
           assert.equal(s.lane*1.95,attack.x)
           s.input(target.x<attack.x?'left':'right')
         }else s.input(attack.kind==='log'?'up':'down')
       }
     }
     s.update(1/fps)
   }
   assert.equal(s.hearts,3,'boss '+boss+' delay '+delay+' fps '+fps)
   assert.equal(count,10)
 }
})
