import test from 'node:test'
import assert from 'node:assert/strict'
import {Run,cartX,junctionPose,lane,route,safeLane,scaffold,touches,unload} from '../src/shanghai/course'
import {walkSignal} from '../src/shanghai/avenue'
import {filterLane} from '../src/shanghai/mobility'
import {residents} from '../src/shanghai/residents'
import {office,passage} from '../src/shanghai/shops'

const seeds=Array.from({length:8},(_,i)=>i)
test('Shanghai · trois passages praticables, à pied et en skate, même à 15 images/s',()=>{
 for(const seed of seeds)for(const o of route(seed).filter(o=>o.kind==='gantry')){
   const {high,low}=scaffold(o,seed)
   assert.deepEqual([o.lane,high,low].sort((a,b)=>a-b).map(n=>n||0),[-1,0,1])
   for(const target of [high,low,o.lane])for(const act of [false,true]){
     const g=new Run(seed,o.s-12)
     if(o.s>500)g.boardStart=508
     if(target)g.move(target>0?'right':'left')
     if(12/g.speed>.67)assert.doesNotMatch(g.guidance,/Saute|Glisse/)
     while(g.distance<o.s-5)g.update(1/15)
     if(act&&target!==o.lane){
       assert.match(g.guidance,target===high?/Glisse/:/Saute/)
       g.move(target===high?'down':'up')
     }
     while(g.distance<o.s+1)g.update(1/15)
     assert.equal(g.hearts,act||target===o.lane?3:2,[seed,o.s,target,act].join(' '))
   }
 }
})

test('Shanghai · trajectoires tangentes au virage et marge autour de la voie indiquée',()=>{
 for(const seed of seeds){
   const events=route(seed)
   assert.equal(events.filter(o=>o.turn).length,1)
   for(const o of events.filter(o=>o.turn||o.express)){
     for(let d=-28;d<14;d+=.1){
       const s=o.s+d,a=junctionPose(o,s),b=junctionPose(o,s+.001)
       assert.ok(Math.abs((b.x-a.x)*Math.cos(a.yaw)-(b.z-a.z)*Math.sin(a.yaw))<.000001)
       for(const dx of [-.25,0,.25])assert.ok(!touches(o,s,safeLane(o,seed)*lane+dx,seed))
     }
     assert.ok(touches(o,o.s,o.lane*lane,seed))
     assert.equal(touches(o,o.s,0,seed),!!o.turn)
   }
 }
})

test('Shanghai · le coursier cède le passage pendant le feu piéton',()=>{
 for(const side of [-1,1])for(const seed of seeds){
   const at=(d:number)=>filterLane(d,side,seed)
   assert.ok(at(-30).travel<at(-15).travel)
   assert.equal(at(0).stopped,1)
   assert.equal(at(0).travel,at(5).travel)
   assert.ok(at(13).travel>at(5).travel)
   assert.ok(!walkSignal(0,side,side)&&walkSignal(0,-side,side))
   assert.ok(!walkSignal(6,-side,side))
 }
})

test('Shanghai · chariot en contact avec le livreur puis roue libre sans à-coup',()=>{
 for(const seed of seeds){
   const o=route(seed).find(o=>o.scene==='trolley')!
   const x=(d:number)=>cartX(o,o.s+d,seed)
   for(let d=-38;d<=-24;d++)assert.ok(Math.abs(Math.abs(unload(o,o.s+d,seed).worker-x(d))-1.21)<1e-6)
   assert.ok(Math.abs(x(-24.01)+x(-23.99)-2*x(-24))<1e-5)
   assert.ok(Math.abs(x(-10))<Math.abs(x(-18)))
   assert.ok(Math.abs(x(0))<1e-6)
 }
})

test('Shanghai · deux halls avec portes synchronisées et rôles de rue distincts',()=>{
 for(const seed of seeds){
   const actors=residents(seed,route(seed))
   const staff=actors.filter(a=>a.job==='office')
   assert.equal(staff.length,2)
   for(const a of staff){
     const v=a.visit!
     assert.ok(office(v.shop)&&v.exiting&&a.role==='coffee')
     assert.equal(passage(v,v.at).open,1)
     assert.ok(Math.abs(passage(v,v.at-8).x)>Math.abs(passage(v,v.at+8).x))
   }
   for(const job of ['visitor','chase','handler','colleague'])assert.ok(actors.some(a=>a.job===job),job)
 }
})
