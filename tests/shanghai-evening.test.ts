import test from 'node:test'
import assert from 'node:assert/strict'
import {Run,finish,floor,along,lane,route,routeCount,safeLane,touches} from '../src/shanghai/course'
import {at,pace} from '../src/shanghai/avenue'
import {residents,location} from '../src/shanghai/residents'
import {dark,dusk,nightSlope,party,partyPose,openDoor,shutterBottom,eveningLabels} from '../src/shanghai/evening'

test('Shanghai · descente continue vers Puxi, du plein jour à la nuit',()=>{
 assert.equal(floor(3000),64)
 assert.equal(floor(3160),0)
 assert.equal(dusk(2980),0)
 assert.equal(dark(3210),1)
 for(let s=2990;s<=finish;s+=.25){
   assert.ok(floor(s)<=floor(s-.25)&&floor(s-.25)-floor(s)<.151)
   assert.ok(Math.abs(nightSlope(s)-nightSlope(s-.25))<.004)
   assert.ok(dusk(s)>=dusk(s-.25)&&dark(s)>=dark(s-.25))
   assert.ok(Math.abs(dark(s)-dark(s-.25))<.004)
   assert.ok(pace(s)>=pace(s-.25))
 }
})
test('Shanghai · le passage annoncé reste dégagé pendant chaque croisement de nuit',()=>{
 for(let seed=0;seed<routeCount;seed++){
   const events=route(seed).filter(o=>o.evening)
   assert.deepEqual(new Set(events.map(o=>o.evening)),new Set(Object.keys(eveningLabels)))
   for(const [i,o] of events.entries()){
     assert.ok((o.s-(events[i-1]?.s??3000))/pace(o.s)>.9)
     if(o.kind==='beam'||o.kind==='duct'){
       assert.ok(touches(o,o.s,0,seed))
       assert.ok(!touches(o,o.s,0,seed,o.kind==='duct'?1:0,o.kind==='beam'?.3:0))
       continue
     }
     const safe=lane*safeLane(o,seed)
     let blocked=false
     for(let j=-54;j<=54;j++){
       const s=o.s+j*.05
       for(const dx of [-.35,0,.35])assert.ok(!touches(o,s,safe+dx,seed),o.evening)
       for(const x of [-lane,0,lane])blocked ||= touches(o,s,x,seed)
     }
     assert.ok(blocked,o.evening)
   }
 }
 assert.equal(openDoor(-42),0)
 assert.equal(openDoor(-16),openDoor(0))
 assert.equal(shutterBottom(-15),shutterBottom(0))
})
test('Shanghai · les acteurs et les contacts partagent les mêmes positions dans les virages',()=>{
 for(const seed of [0,1,7,18,31]){
   const g=new Run(seed,3000)
   const people=residents(seed,g.obstacles,true)
   for(const o of g.obstacles.filter(o=>party(o))){
     const actors=people.filter(a=>a.encounter?.hazard===o)
     assert.equal(actors.length,party(o))
     for(const [index,a] of actors.entries())for(let d=-42;d<3;d+=.5){
       const v=location(a,o.s+d,seed),pose=partyPose(o,o.s+d,index)
       const q=at(along(pose.z),pose.x)
       assert.equal(v.x,q.x);assert.equal(v.z,q.z)
       assert.ok(Number.isFinite(v.cycle)&&Number.isFinite(v.yaw))
     }
   }
 }
})

test('Shanghai · club traversant et public en retrait sur les 32 itinéraires',()=>{
 for(let seed=0;seed<routeCount;seed++){
   const g=new Run(seed,3420)
   const guests=residents(seed,g.obstacles,true).filter(a=>a.s>=3160)
   const extras=guests.filter(a=>!a.encounter)
   assert.ok(extras.filter(a=>a.activity==='dance').length>=26)
   assert.equal(extras.filter(a=>a.activity==='reveler').length,5)
   for(const a of extras)for(let d=-56;d<=4;d+=2){
     const v=location(a,a.s+d,seed)
     assert.ok(Math.abs(v.side)>lane+1)
     assert.ok(Number.isFinite(v.cycle+v.yaw))
   }
   const extension=g.obstacles.filter(o=>o.s>=3450&&o.s<4000)
   assert.equal(extension.length,15)
   assert.ok(extension[0].s>=3472&&extension.at(-1)!.s<=finish-30)
   for(const s of [3450,3560,3630,3780,3910]){
     assert.ok(extension.every(o=>Math.abs(o.s-s)>=10))
   }
 }
})
