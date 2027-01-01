import test from 'node:test'
import assert from 'node:assert/strict'
import {Run,exit,shortGaps,spans,route,lane,touches} from '../src/shanghai/course'
import {at,skyStart,skyEnd,radius,cruise,crossings,pedestrianGreen} from '../src/shanghai/avenue'
import {metroX} from '../src/shanghai/metroPath'
import {location,residents} from '../src/shanghai/residents'
import {overtake,trafficPattern,parkingExit} from '../src/shanghai/mobility'

test('Shanghai · palier du métro et raccords de vitesse',()=>{
 for(const [s,k] of [[0,48],[250,54],[500,61],[700,68],[732,50],[900,54],[1068,58],[1100,68],[1500,74],[2000,82]]){
   assert.ok(Math.abs(cruise(s)*3.6-k)<1e-6)
 }
 for(let s=700;s<=1100;s++)assert.ok(Math.abs(cruise(s)-cruise(s-1))<.25)
})

test('Shanghai · les six voyageurs du slalom occupent les voies réellement bloquées',()=>{
 for(let seed=0;seed<8;seed++){
   const events=route(seed),people=residents(seed,events)
   const gates=events.filter(o=>o.rail==='traveler')
   assert.equal(gates.length,3)
   assert.equal(new Set(gates.map(o=>o.lane)).size,3)
   for(const gate of gates){
     const pair=people.filter(p=>p.encounter?.hazard===gate)
     assert.equal(pair.length,2)
     for(const actor of pair){
       const a=location(actor,gate.s,seed)
       assert.equal(a.walk,0)
       assert.ok(location(actor,gate.s-15,seed).walk>0)
       assert.ok(Math.abs(a.x-metroX(a.z,lane*gate.lane))>.88)
       assert.ok(touches(gate,a.z,(a.x-metroX(a.z))/.47,seed))
     }
     for(const k of [-1,0,1]){
       const game=new Run(seed,gate.s-7)
       if(k)game.move(k<0?'left':'right')
       game.update(.65)
       assert.equal(game.hearts,k===gate.lane?3:2)
     }
   }
 }
})

test('Shanghai · raccords de la passerelle, deux directions à angle droit et voies concentriques',()=>{
 assert.equal(at(skyStart+radius).a,Math.PI/2)
 assert.equal(at(skyEnd-radius).a,-Math.PI/2)
 for(let s=skyStart-1;s<skyEnd+1;s+=.05){
   const q=at(s)
   for(const k of [-lane,0,lane]){
     const a=at(s,k),b=at(s+.05,k)
     assert.ok(Math.abs(Math.hypot(a.x-q.x,a.z-q.z)-Math.abs(k))<1e-6)
     assert.ok(Math.abs(b.a-a.a)<.006&&Math.hypot(b.x-a.x,b.z-a.z)<.09)
     assert.ok((b.x-a.x)*Math.sin(a.a)+(b.z-a.z)*Math.cos(a.a)>.04)
   }
 }
 for(const s of [skyStart,skyEnd])assert.deepEqual(at(s),{x:0,z:s,a:0})
})

test('Shanghai · double saut, rattrapage et fenêtre plus courte à la deuxième grue',()=>{
 const gap=shortGaps[1]
 assert.equal(gap.start,exit+305)
 for(const twice of [false,true]){
   const g=new Run(0,gap.start-4)
   g.move('up')
   g.update(.38)
   if(twice)g.move('up')
   g.update(.7)
   assert.ok(g.distance>gap.end)
   assert.equal(g.hearts,twice?3:2)
 }
 for(const [i,span] of spans.entries()){
   assert.equal(!!new Run(0,span.start-24).span,i===0)
   const g=new Run(0,span.start)
   while(g.window<.10)g.update(.005)
   g.grip(true)
   assert.equal(g.hearts,i?2:3)
 }
})

test('Shanghai · dépassement et sortie de garage en dehors du couloir, dégagement au vert',()=>{
 const styles=new Set()
 for(let seed=0;seed<8;seed++){
   for(const c of crossings)for(const side of [-1,1]){
     const flow=trafficPattern(c.s,side,seed)
     styles.add(JSON.stringify(flow))
     assert.ok((pedestrianGreen+flow.lead)*.94-(flow.coach?5:2.4)>7.1)
   }
   for(let s=0;s<65;s+=.1){
     const v=overtake(s,1,seed),car=parkingExit(s-65,seed)
     assert.ok(v.x>lane+1&&car.x>lane+3)
     assert.ok(car.x>=parkingExit(s-64.9,seed).x)
   }
   assert.ok(overtake(18,1,seed).z<18)
   assert.ok(overtake(48,1,seed).z>48)
   assert.equal(overtake(60,1,seed).yaw,Math.PI/2)
 }
 assert.ok(styles.size>12)
})
