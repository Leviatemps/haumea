import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {footfall,knee} from '../src/firenze/stride'
import {streetLife} from '../src/firenze/life'
import {center} from '../src/firenze/course'
import {wildlife} from '../src/firenze/wildlife'

const almost=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b)
test('A planted foot stays fixed on the street throughout support, with alternating strides',()=>{
 for(const length of [1.01,1.16,1.406])for(const side of [-1,1]){
   const start=side===1?-.5:-1
   const anchor=footfall(start,length,1,side).z
   let highest=0
   for(let j=0;j<=100;j++){
     const phase=j/100,cycle=start+phase
     const foot=footfall(cycle,length,1,side)
     const opposite=footfall(cycle+.5,length,1,-side)
     almost(foot.z,opposite.z);almost(foot.lift,opposite.lift)
     if(j<=60){
       almost(foot.z+phase*length,anchor);almost(foot.lift,0);almost(foot.pitch,0)
     }
     highest=Math.max(highest,foot.lift)
     assert.ok(foot.lift>=0&&foot.lift<=.16)
     const rest=footfall(cycle,length,0,side)
     almost(rest.lift,0);almost(rest.z,side*.046)
   }
   assert.ok(highest>.13)
 }
})

test('Knees bend forward and both bones retain their length on sloping terrain',()=>{
 for(const ankle of [.044,.081,.14,.225])for(let toe=-.41;toe<.42;toe+=.01){
   const hip=Math.min(.91,ankle+Math.sqrt(.872**2-toe**2))
   const joint=knee(hip,ankle,toe)
   almost(Math.hypot(joint.y-hip,joint.z),.438)
   almost(Math.hypot(joint.y-ankle,joint.z-toe),.438)
   assert.ok(joint.z>toe*.5)
 }
})

test('Crowd portraits, clothing and articulation stay finite and reproduce the paused frame',()=>{
 const scene=new T.Scene(),draw=streetLife(scene)
 for(const seed of [0,7,2311,65536]){
   const animals=wildlife(seed)
   for(const s of [0,235,637,997,1010,1270,1472,1540,2541,3304,4591,4998]){
     const sample=()=>{
       draw(s,23.2,center(s),animals,seed)
       return (scene.children as T.InstancedMesh[]).map(b=>{
         assert.ok(b.count<=b.instanceMatrix.count)
         const data=b.instanceMatrix.array.slice(0,b.count*16)
         assert.ok(data.every(Number.isFinite))
         return data
       })
     }
     const frame=sample()
     draw(s+1,23.3,center(s+1),animals,seed)
     assert.deepEqual(sample(),frame)
   }
 }
})
