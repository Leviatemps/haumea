import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {fleet,vessel} from '../src/shanghai/vessels'
import {along,finish} from '../src/shanghai/course'
import {at} from '../src/shanghai/avenue'

test('Shanghai · les coques restent à flot et en dehors du quai dans la courbe',()=>{
 const origin=at(along(finish))
 const glass=new T.MeshBasicMaterial()
 for(const [i,v] of fleet.entries()){
   const boat=vessel(i,glass)
   assert.equal(boat.children.length,3)
   const bounds=new T.Box3().setFromObject(boat)
   assert.ok(bounds.min.y<0&&bounds.max.y>v.deck+3)
   assert.ok(Math.abs(bounds.max.z-bounds.min.z-v.length)<.2)
   for(const part of boat.children){
     const geometry=(part as T.Mesh).geometry
     for(const a of Object.values(geometry.attributes))assert.ok(a.array.every(Number.isFinite))
     assert.ok(geometry.index!.array.every(n=>n<geometry.attributes.position.count))
   }
   for(let z=bounds.min.z;z<=bounds.max.z;z+=.5){
     const x=v.x+z*Math.sin(v.heading),station=v.z+z*Math.cos(v.heading)
     let distance=Infinity
     for(let s=4890;s<=finish+40;s+=.5){
       const rail=at(along(s),6)
       distance=Math.min(distance,Math.hypot(origin.x+x-rail.x,origin.z+station-rail.z))
     }
     assert.ok(distance>bounds.max.x+.5)
   }
 }
})
