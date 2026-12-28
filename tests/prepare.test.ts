import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {prepareCourse} from '../src/render/prepare'

test('all route batches compile once, including empty and off-camera ones, without changing the playable scene',async()=>{
  const scene=new T.Scene(),group=new T.Group(),guard=new T.Group()
  guard.visible=false
  scene.add(group,guard)
  const box=new T.BoxGeometry(),material=new T.MeshBasicMaterial()
  const models=Array.from({length:73},(_,i)=>{
    const mesh=new T.InstancedMesh(box,material,3)
    mesh.visible=i%2===0
    mesh.frustumCulled=i%5!==0
    mesh.count=i%4
    group.add(mesh)
    return mesh
  })
  const snapshot=()=>models.map(m=>[m.visible,m.frustumCulled,m.count])
  const original=snapshot(),seen:T.InstancedMesh[]=[],progress:number[]=[]
  await prepareCourse(scene,guard,async()=>{
    assert.ok(guard.visible)
    const active=models.filter(m=>m.visible)
    assert.ok(active.length>0&&active.length<models.length)
    assert.ok(active.every(m=>!m.frustumCulled))
    seen.push(...active)
  },f=>progress.push(f))
  assert.deepEqual(seen,models)
  assert.equal(guard.visible,false)
  assert.deepEqual(snapshot(),original)
  assert.ok(box.boundingBox&&box.boundingSphere)
  assert.equal(progress.at(-1),1)
  assert.ok(progress.every((n,i)=>n>(progress[i-1]??0)))
})

test('interrupted preparation restores visibility and culling',async()=>{
  const scene=new T.Scene(),guard=new T.Group()
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial(),1)
  mesh.visible=guard.visible=false
  scene.add(mesh,guard)
  await assert.rejects(prepareCourse(scene,guard,async()=>{throw new Error('device lost')},()=>{}),/device lost/)
  assert.equal(guard.visible,false)
  assert.equal(mesh.visible,false)
  assert.equal(mesh.frustumCulled,true)
})
