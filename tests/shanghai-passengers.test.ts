import test from 'node:test'
import assert from 'node:assert/strict'
import {route,lane} from '../src/shanghai/course'
import {manifest,closedDoor,cushion,visiblePassenger} from '../src/shanghai/passengers'
import {doors,carCenter,boarding,leaving,metroX,station} from '../src/shanghai/metroPath'
import {location,residents} from '../src/shanghai/residents'
import {acting} from '../src/shanghai/acting'

test('Shanghai · chaque place correspond à une banquette et chaque accès reste libre',()=>{
 for(let seed=0;seed<8;seed++){
   const people=residents(seed,route(seed)).filter(p=>p.journey)
   const aboard=people.filter(p=>p.x>3)
   assert.ok(people.some(p=>p.x>0&&p.x<3))
   assert.ok(aboard.length>=100&&people.length-aboard.length>=90)
   assert.ok(aboard.filter(a=>!a.seat).length>=12)
   const seats=new Set()
   for(const p of aboard){
     assert.ok(doors.every(d=>Math.abs(p.s-d)>6))
     const bay=boarding+4*Math.round((p.s-boarding)/4)
     assert.equal(closedDoor(bay),!p.seat)
     if(!p.seat)continue
     const slot=Array.from({length:6},(_,i)=>bay+cushion(i)).indexOf(p.s)
     assert.ok(slot>=1)
     const key=[p.x,bay,slot].join('/')
     assert.ok(!seats.has(key))
     seats.add(key)
   }
   for(const p of people){
     for(const delta of [-46,-15,-2,0,4]){
       const v=location(p,p.s+delta,seed)
       for(const x of [-lane,0,lane])assert.ok(Math.abs(v.x-metroX(v.station,x))>.63)
       if(p.journey==='rest')assert.equal(acting(p,v,-delta,3,carCenter).blink,1)
       if(p.journey==='walk')assert.ok(v.station>station+45&&v.walk>=0&&v.walk<=1)
     }
   }
 }
})

test('Shanghai · les groupes varient entre courses, les parois masquent la foule sauf aux portes',()=>{
 assert.deepEqual(manifest(0),manifest(0))
 assert.notDeepEqual(manifest(0),manifest(1))
 for(const s of [boarding,leaving]){
   assert.ok(visiblePassenger(carCenter,s,0,s))
   assert.ok(visiblePassenger(-4,s,carCenter,s))
 }
 assert.ok(!visiblePassenger(carCenter,900,0,895))
 assert.ok(!visiblePassenger(-4,900,carCenter,895))
 assert.ok(visiblePassenger(carCenter+1.6,900,carCenter,895))
})
