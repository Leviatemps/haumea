import {wildlife} from '../src/firenze/wildlife'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {cartAxle,center,crossings,Dispatch,laneWidth,level,makeRoute} from '../src/firenze/course'
import {traffic} from '../src/firenze/traffic'
import {streetLife} from '../src/firenze/life'
import {population,workshops} from '../src/firenze/quarter'

test('Cart direction, florins and clearance agree from either side on both deliveries',()=>{
 for(const lap of [0,1]){
   const route=makeRoute(lap)
   const carts=route.filter(o=>o.kind==='cart')
   assert.deepEqual(carts.map(o=>o.s),crossings)
   for(const o of carts){
     const path=route.filter(c=>c.kind==='florin'&&c.s>=o.s-12&&c.s<o.s)
     assert.ok(path.length>=2&&path.every(c=>c.lane===o.lane))
     for(const lane of [-1,0,1]){
       const g=new Dispatch()
       g.deliveries=lap;g.items=makeRoute(lap)
       g.s=o.s-2;g.lane=lane;g.x=laneWidth*lane
       while(g.s<o.s)g.update(1/120)
       if(lane===o.lane)g.input(lane===1?'left':'right')
       g.update(.24)
       assert.equal(g.hearts,lane===o.lane?3:2,'at '+o.s+' lane '+lane)
     }
   }
 }
})
test('Rig follows the collision axle, animated parts are bounded and pause is deterministic',()=>{
 const scene=new T.Scene(),render=traffic(scene),g=new Dispatch()
 const rig=scene.children[0]
 for(const o of g.items.filter(o=>o.kind==='cart')){
   for(const d of [29,13,2,0,-1]){
     g.s=o.s-d;render(g)
     assert.ok(rig.visible)
     assert.ok(Math.abs(rig.position.x-center(o.s)+o.lane*cartAxle(d))<.0001)
     assert.equal(rig.position.y,level(o.s))
     for(const mesh of rig.children){
       if(mesh instanceof T.InstancedMesh){
         assert.ok(mesh.count>0&&mesh.count<=mesh.instanceMatrix.count)
         const data=mesh.instanceMatrix.array.slice(0,mesh.count*16)
         assert.ok(data.every(Number.isFinite))
         render(g)
         assert.deepEqual(mesh.instanceMatrix.array.slice(0,mesh.count*16),data)
       }
     }
   }
   g.s=o.s+4;render(g)
   assert.ok(!rig.visible)
 }
})
test('All neighbourhoods fit the crowd and animal pools, including both sides of the lap seam',()=>{
 const scene=new T.Scene(),draw=streetLife(scene),animals=wildlife(48098222)
 assert.ok(population(0).length>300&&workshops.length>=20)
 for(let s=0;s<5000;s+=1.25){
   draw(s,s*.12,center(s),animals)
   for(const b of scene.children as T.InstancedMesh[]){
     assert.ok(b.count<=b.instanceMatrix.count,'Pool at '+s+': '+b.count+'/'+b.instanceMatrix.count)
   }
 }
})
