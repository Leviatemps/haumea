import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {ground,roofWeight,ridge,fall} from '../src/firenze/roofs'
import {laneWidth,level} from '../src/firenze/course'
import {streetLife} from '../src/firenze/life'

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
