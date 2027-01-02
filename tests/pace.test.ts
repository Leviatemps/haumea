import test from 'node:test'
import assert from 'node:assert/strict'
import {Sim} from '../src/sim'
import {pace as jungle} from '../src/sim/course'
import {Dispatch} from '../src/firenze/course'
import {Run,approach,lane} from '../src/shanghai/course'
import {pace as shanghai} from '../src/shanghai/avenue'
import {pickup,dropoff,trafficContact,trafficPose,motorEvent,scooterMotion} from '../src/shanghai/scooter'

test('Les trois mondes démarrent à 48 km/h et partagent la progression de Shanghai',()=>{
 const game=new Sim(),city=new Dispatch(),night=new Run()
 for(const runner of [game,city,night])assert.equal(runner.speed,48/3.6)
 for(let s=0;s<5000;s++){
   city.s=s
   assert.equal(city.speed,shanghai(s))
   assert.equal(jungle(s),shanghai(s))
 }
 city.deliveries=2;city.s=15
 assert.equal(city.speed,96/3.6)
 assert.equal(jungle(20000),city.speed)
})

test('Shanghai · commande du scooter, freinage, reprise et sortie à pied',()=>{
 const g=new Run(0,pickup-25)
 let last=0
 while(g.distance<dropoff+15){
   const state=scooterMotion(g,0)
   assert.ok(state.station>=last-1e-8)
   last=state.station
   if(g.distance>=pickup&&g.distance<dropoff){
     assert.ok(g.motoring)
     g.move('up')
     assert.equal(g.jumps,0)
   }else assert.ok(!g.motoring)
   if(g.cue==='↔  Esquive')g.move(g.guidance.startsWith('→')?'right':'left')
   g.update(1/15)
   assert.equal(g.hearts,3)
 }
 g.move('up');g.update(.16)
 assert.ok(g.y>0)
 const fast=new Run(0,4580),slow=new Run(0,4580)
 slow.move('down');slow.update(.34);fast.update(.34)
 assert.ok(slow.speed<fast.speed*.7&&slow.distance<fast.distance)
 assert.equal(slow.slide,0)
 slow.update(.96)
 assert.ok(slow.speed>32.9)
})
test('Shanghai · les huit passages du scooter ont chacun une voie libre sur les 32 variantes',()=>{
 for(let seed=0;seed<32;seed++){
   const events=new Run(seed,4475).obstacles.filter(motorEvent)
   assert.equal(events.length,8)
   for(const o of events)for(let k=-1;k<=1;k++){
     const v=trafficPose(o,o.s,k)
     assert.equal(trafficContact(o,v.z,v.x),k!==o.lane)
   }
 }
})
test('Shanghai · rétroviseurs séparés, voie annoncée libre pendant toute la manœuvre',()=>{
 for(let seed=0;seed<32;seed++){
   for(const o of new Run(seed,4475).obstacles.filter(motorEvent)){
     const occupied=[-1,0,1].filter(k=>k!==o.lane)
     for(let d=-48;d<=16;d+=.5){
       const s=o.s+d
       assert.equal(trafficContact(o,s,lane*o.lane),false)
       if(Math.abs(d)>=approach(o)){
         for(const k of occupied)assert.equal(trafficContact(o,s,lane*k),false)
       }
       const [a,b]=occupied.map(k=>trafficPose(o,s,k))
       if(!a.cones&&!b.cones){
         assert.ok(Math.abs(a.x-b.x)>2.28)
         assert.ok(a.z!==b.z)
       }
     }
   }
 }
})
