import {wildlife} from '../src/firenze/wildlife'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {ground,roofWeight,ridge,fall,pantile} from '../src/firenze/roofs'
import {center,Dispatch,laneWidth,level} from '../src/firenze/course'
import {streetLife} from '../src/firenze/life'
import {runnerShadow} from '../src/firenze/shadow'
import {palazzo} from '../src/firenze/houses'
import {afternoon,castX,castZ,exposure,sunward} from '../src/firenze/daylight'

test('Firenze roofs meet the scaffolding and palace smoothly in all three lanes',()=>{
 for(const s of [154,452,584]){
   assert.equal(roofWeight(s),0)
   for(const x of [-laneWidth,0,laneWidth]){
     assert.equal(ground(s,x),level(s))
     assert.ok(Math.abs(ground(s+.001,x)-ground(s-.001,x))<.00001)
   }
 }
 for(let s=0;s<600;s+=.1){
   assert.ok(Number.isFinite(ridge(s)))
   assert.ok(fall(s,laneWidth)<.39)
   assert.ok(Math.abs(ground(s+.1,laneWidth)-ground(s,laneWidth))<.04)
 }
})

test('Street life stays within the render pools on both routes and resets on replay',()=>{
 const scene=new T.Scene(),update=streetLife(scene),animals=wildlife(1)
 const batches=scene.children as T.InstancedMesh[]
 for(const side of [-1,1]){
   for(let s=0;s<=600;s+=.5){
     update(s,s*.08,side*5,animals)
     for(const b of batches){
       assert.ok(b.count<=b.instanceMatrix.count,'Instance buffer overflow at '+s)
       assert.equal(b.visible,b.count>0)
     }
   }
 }
 update(5000,60,0,animals)
 const incoming=batches.map(b=>b.count)
 update(0,60,0,animals)
 assert.deepEqual(batches.map(b=>b.count),incoming)
 assert.ok(batches.some(b=>b.visible))
 const wave=(x:number)=>{
   update(260,13,x,animals)
   return Array.from(batches[0].instanceMatrix.array.slice(0,batches[0].count*16))
 }
 const near=wave(-5)
 assert.ok(near.length>0&&near.every(Number.isFinite))
 assert.notDeepEqual(near,wave(5))
 assert.deepEqual(near,wave(-5))
})

test('Window reveals stay inside the house and preserve the street elevation on both corners',()=>{
 const house=palazzo()
 house.computeBoundingBox()
 assert.deepEqual(house.boundingBox!.min.toArray(),[-.5,-.5,-.5])
 assert.deepEqual(house.boundingBox!.max.toArray(),[.5,.5,.5])
 const p=house.getAttribute('position'),uv=house.getAttribute('uv')
 for(const angle of [0,-Math.PI/2]){
   const depths=new Set<string>()
   for(let i=0;i<p.count;i++){
     const v=new T.Vector3().fromBufferAttribute(p,i).applyAxisAngle(new T.Vector3(0,1,0),angle)
     if(Math.abs(v.z-.466)<.001)depths.add('front')
     if(Math.abs(v.x-(angle===0?.466:-.466))<.001)depths.add('side')
     assert.ok(uv.getX(i)>=0&&uv.getX(i)<=1&&uv.getY(i)>=0&&uv.getY(i)<=1)
   }
   assert.equal(depths.size,2)
 }
})

test('Chipped tiles preserve roof coverage and the distant mesh uses fewer triangles',()=>{
 const intact=pantile(),worn=pantile(false,true),far=pantile(true)
 assert.ok(far.index!.count<intact.index!.count)
 assert.equal(worn.index!.count,intact.index!.count)
 assert.notDeepEqual(worn.attributes.position.array,intact.attributes.position.array)
 for(const tile of [worn,intact,far]){
   tile.computeBoundingBox()
   assert.ok(tile.boundingBox!.max.x>=.457)
   assert.ok(tile.boundingBox!.max.z-tile.boundingBox!.min.z>=1/3)
   assert.ok(tile.attributes.normal.array.every(Number.isFinite))
 }
})

test('Firenze stays in daylight with gradual exposure changes on both itineraries',()=>{
 for(const b of [-1,1]){
   let previous=exposure(0,b)
   for(let i=1;i<=6000;i++){
     const s=i/10,light=exposure(s,b)
     assert.ok(light.sun>3.3&&light.sun<5&&light.sky>1.5&&light.bounce>.4)
     for(const key of ['sun','sky','bounce'] as const)assert.ok(Math.abs(light[key]-previous[key])<.02)
     if(s<=220||s>=354)assert.deepEqual(light,exposure(s,0))
     previous=light
   }
 }
 assert.ok(exposure(280,-1).sun<exposure(280,1).sun)
})

test('Firenze projected shadows align with the sun across cached shadow updates',()=>{
 for(const mobile of [false,true]){
   const scene=new T.Scene(),renderer={shadowMap:{}} as unknown as T.WebGLRenderer
   const update=afternoon(scene,renderer,mobile,true)
   const sun=scene.children.find(o=>o instanceof T.DirectionalLight&&o.castShadow) as T.DirectionalLight
   const u=new T.Vector3().crossVectors(sun.shadow.camera.up,sunward).normalize()
   const v=new T.Vector3().crossVectors(sunward,u)
   const pitch=(sun.shadow.camera.right-sun.shadow.camera.left)/sun.shadow.mapSize.x
   for(let s=0;s<600;s+=10){
     update(s,1)
     const dir=sun.position.clone().sub(sun.target.position).normalize()
     assert.ok(dir.distanceTo(sunward)<1e-10)
     assert.ok(Math.hypot(dir.x+castX*dir.y,dir.z+castZ*dir.y)<1e-10)
     for(const axis of [u,v]){
       const grid=sun.target.position.dot(axis)/pitch
       assert.ok(Math.abs(grid-Math.round(grid))<1e-9)
     }
     assert.equal(renderer.shadowMap.needsUpdate,true)
     renderer.shadowMap.needsUpdate=false
     update(s+9,1)
     assert.equal(renderer.shadowMap.needsUpdate,false)
   }
 }
})

test('The courier shadow stops at each roof and walkway gap, then recovers its full length',()=>{
 const scene=new T.Scene(),hero=new T.Group(),g=new Dispatch()
 for(const name of ['Head','neck_01','pelvis','lowerarm_l','hand_l','lowerarm_r','hand_r','calf_l','foot_l','calf_r','foot_r']){
   const node=new T.Object3D()
   node.name=name;hero.add(node)
 }
 const update=runnerShadow(scene,hero)
 const mesh=scene.children[0] as T.Mesh
 const p=mesh.geometry.attributes.position
 for(const gap of g.items.filter(o=>o.kind==='gap')){
   g.branch=gap.branch
   for(const delta of [-1.01,0,1.01,3,4.5,7]){
     g.s=gap.s+delta
     hero.position.set(center(g.s,g.branch),level(g.s,g.branch),-g.s)
     update(g)
     assert.equal(mesh.visible,delta!==0)
     if(!mesh.visible)continue
     let longest=0
     for(let i=0;i<p.count;i++){
       assert.ok(Math.sign(delta)*(delta-p.getZ(i))>=.99999)
       longest=Math.max(longest,p.getZ(i))
     }
     if(delta===7)assert.ok(longest>4.9)
   }
 }
})
