import test from 'node:test'
import assert from 'node:assert/strict'
import {Run,along,finish,lane,route,routeCount,safeLane,touches} from '../src/shanghai/course'
import {at} from '../src/shanghai/avenue'
import {riding} from '../src/shanghai/mobility'
import {acoustics} from '../src/shanghai/acoustics'
import {leafAngle,reverseX,vanSwing} from '../src/shanghai/evening'

test('Shanghai · deux quarts de tour puis trois, deux et une voie dans les lilong',()=>{
 for(const [a,b,k] of [[4061,4097,1],[4097,4133,-1]])
   assert.ok(Math.abs(at(along(b)).a-at(along(a)).a-k*Math.PI/2)<1e-8)
 assert.equal(finish,5000)
 for(let seed=0;seed<routeCount;seed++){
   const extension=route(seed).filter(o=>o.s>=4000&&o.s<4500)
   assert.equal(extension.length,13)
   const viable=(s:number)=>{
     const o=extension.find(o=>o.s===s)
     return [-1,0,1].filter(k=>!o||!touches(o,s,k*lane,seed))
   }
   assert.deepEqual(viable(4210),[-1,0,1])
   assert.equal(viable(4221).length,2)
   assert.deepEqual(viable(4295),[0])
   const bike=extension.find(o=>o.evening==='bikeLane')!
   const pose=riding(bike,bike.s)
   assert.equal(pose.yaw>Math.PI/2,true)
   assert.ok(touches(bike,pose.z,pose.x,seed))
   for(const o of extension.filter(o=>o.kind==='work')){
     for(let j=-80;j<=80;j++){
       const s=o.s+j/20
       assert.ok(!touches(o,s,safeLane(o,seed)*lane,seed),o.evening)
     }
   }
 }
})
test('Shanghai · portières, feux et grondement précèdent le passage',()=>{
 assert.equal(reverseX(-48),7.1)
 assert.equal(reverseX(-9),reverseX(0))
 assert.equal(leafAngle(-38),0)
 assert.equal(leafAngle(-10),leafAngle(0))
 assert.equal(vanSwing(-12),vanSwing(0))
 assert.equal(acoustics(new Run(0,3900)).overhead,0)
 assert.ok(acoustics(new Run(0,4080)).overhead>0)
 assert.equal(acoustics(new Run(0,4230)).overhead,0)
})

test('Shanghai · le pneu se saute ou se contourne et un écart au portail ne coûte qu’un cœur',()=>{
 for(const key of ['left','right'] as const){
   const g=new Run(0,4048)
   assert.ok(g.promptNow)
   g.move(key)
   assert.equal(g.promptNow,false)
   assert.equal(g.cue,'')
   g.update(.65)
   assert.ok(g.distance>4060)
   assert.equal(g.hearts,3)
   const arch=new Run(0,4277)
   arch.move(key)
   arch.update(.94)
   assert.ok(arch.distance>4297)
   assert.equal(arch.hearts,2)
   assert.equal(arch.lane,0)
   assert.ok(Math.abs(arch.x)<.26)
 }
})
