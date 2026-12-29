import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {ground,roofWeight,ridge,fall,pantile} from '../src/firenze/roofs'
import {laneWidth,level} from '../src/firenze/course'
import {streetLife} from '../src/firenze/life'
import {palazzo} from '../src/firenze/houses'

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
 const scene=new T.Scene(),update=streetLife(scene)
 const batches=scene.children as T.InstancedMesh[]
 for(const side of [-1,1]){
   for(let s=0;s<=600;s+=.5){
     update(s,s*.08,side*5)
     for(const b of batches){
       assert.ok(b.count<=b.instanceMatrix.count,'Instance buffer overflow at '+s)
       assert.equal(b.visible,b.count>0)
     }
   }
 }
 update(600,60,0)
 assert.equal(batches.filter(b=>b.visible).length,0)
 update(0,0,0)
 assert.ok(batches.some(b=>b.visible))
 const wave=(x:number)=>{
   update(260,13,x)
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
