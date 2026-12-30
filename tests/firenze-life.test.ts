import {wildlife} from '../src/firenze/wildlife'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {flotilla} from '../src/firenze/boats'
import {silk} from '../src/firenze/silk'
import {swifts} from '../src/firenze/swifts'

test('Arno boats stay on water, clear both banks and the bridge and keep their wakes attached',()=>{
 const scene=new T.Scene(),update=flotilla(scene,true)
 const [boats,wakes]=scene.children as T.InstancedMesh[]
 assert.equal(scene.children.length,2)
 const pose=new T.Matrix4(),foam=new T.Matrix4()
 const centres=Array.from({length:boats.count},()=>new T.Vector3())
 for(let i=0;i<=550;i++){
   update(260,i/10)
   for(const [j,centre] of centres.entries()){
     boats.getMatrixAt(j,pose);wakes.getMatrixAt(j,foam)
     centre.setFromMatrixPosition(pose)
     assert.ok(centre.x>10.7&&centre.x<64)
     assert.ok(centre.z> -357&&centre.z< -196)
     assert.ok(Math.abs(centre.y+16.74)<.044)
     assert.equal(foam.elements[12],centre.x)
     assert.equal(foam.elements[14],centre.z)
     for(let k=0;k<j;k++)assert.ok(centre.distanceTo(centres[k])>8)
   }
 }
 update(260,5)
 const before=boats.instanceMatrix.array.slice()
 update(5000,52)
 assert.ok(!boats.visible&&!wakes.visible)
 update(260,5)
 assert.deepEqual(boats.instanceMatrix.array,before)
 const low=new T.Scene()
 flotilla(low,false)(260,5)
 assert.equal(low.children.length,1)
})

test('Silk batches survive jumps in distance and retain the obstacle until it has passed the camera target',()=>{
 for(const mobile of [true,false]){
   const scene=new T.Scene()
   const pieces=[{x:0,y:3.18,s:49,w:1.225,h:2,pattern:0,gate:true},
     {x:4,y:3,s:65,w:1,h:1,pattern:6,side:true},
     {x:-5,y:1,s:252,w:.4,h:.5,pattern:2,pennant:true}]
   const update=silk(scene,pieces,mobile,new T.Texture())
   assert.equal(scene.children.length,1)
   const mesh=scene.children[0] as T.InstancedMesh
   for(const s of [0,48.9,49,49.5,50.59,50.61,71,102,142,252,5000,0,5000,252,52,48]){
     update(s,1)
     const active=pieces.map(p=>({...p,s:p.s+(s===5000?5000:0)})).filter(p=>p.s-s<=110&&s<p.s+(p.gate?1.6:10))
     assert.equal(mesh.count,active.length)
     assert.equal(mesh.visible,active.length>0)
     for(const [i,p] of active.entries()){
       const m=new T.Matrix4()
       mesh.getMatrixAt(i,m)
       assert.equal(m.elements[14],-p.s)
       assert.equal(mesh.geometry.attributes.bolt.getX(i),p.pattern)
     }
   }
   const version=mesh.instanceMatrix.version
   update(48.1,2)
   assert.equal(mesh.instanceMatrix.version,version)
 }
})

test('Swift flocks share a bounded mesh and follow the paused clock',()=>{
 const scene=new T.Scene(),update=swifts(scene)
 const animals=wildlife(48098222)
 const at=animals.find(a=>a.kind==='swift')!.at
 const geo=(scene.children[0] as T.Mesh).geometry
 const p=geo.attributes.position
 for(let s=0;s<5000;s+=5){
   update(s,s*.08,animals)
   assert.ok(geo.drawRange.count<=p.count)
   for(let i=0;i<geo.drawRange.count;i++)assert.ok(Number.isFinite(p.getY(i)))
 }
 update(at,1,animals)
 const first=p.array.slice()
 update(at,1,animals)
 assert.deepEqual(p.array,first)
 update(at,1.3,animals)
 assert.notDeepEqual(p.array,first)
})
