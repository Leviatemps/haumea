import {pace} from '../src/shanghai/avenue'
import test from 'node:test'
import assert from 'node:assert/strict'
import {location,residents} from '../src/shanghai/residents'
import {collection,front,meal,passage,serving,units,visits} from '../src/shanghai/shops'
import {route} from '../src/shanghai/course'
import {gesture} from '../src/shanghai/errands'

test('Shanghai · tables, places assises et remise du bol sur les deux trottoirs',()=>{
 const occupancy=new Set(),sides=new Set()
 for(let seed=0;seed<12;seed++){
   const people=residents(seed,route(seed))
   for(const shop of units){
     const t=meal(shop,seed)
     if(!t)continue
     const guests=people.filter(p=>p.activity==='diner'&&p.x===t.x&&p.meeting===shop.s+t.z)
     occupancy.add(guests.length)
     assert.equal(guests.length,t.diners)
     for(const a of guests){
       assert.equal(a.seat,t.seat)
       assert.ok(Math.abs(a.s-shop.s-shop.offset)>1.65)
     }
     const server=people.find(p=>p.activity==='waiter'&&p.s===shop.s+t.z&&Math.sign(p.x)===shop.side)
     assert.equal(!!server,t.serve)
     if(!server)continue
     sides.add(shop.side)
     const after=serving(0)
     for(let i=-400;i<=50;i++){
       const f=serving(i/100)
       assert.ok(f.walk>=0&&f.walk<=1)
       if(f.release){
         assert.equal(f.bowlY,after.bowlY)
         assert.equal(f.bowlZ,after.bowlZ)
         assert.ok(Math.abs(server.x-t.x)-f.bowlZ+.122<t.radius)
         assert.ok(Math.abs(f.bowlY-.052-.805)<.004)
       }
     }
   }
 }
 assert.equal(sides.size,2)
 assert.equal(occupancy.size,3)
})

test('Shanghai · le livreur prend sa commande avant de franchir la porte et tourne ensuite',()=>{
 for(let seed=0;seed<12;seed++){
   const orders=visits(seed).filter(v=>v.delivery)
   assert.ok(orders.length)
   for(const v of orders){
     assert.ok(v.exiting&&[0,1,3].includes(v.shop.kind))
     const speed=pace(v.shop.s)
     let prev=passage(v,v.at-4*speed)
     for(let i=-399;i<=310;i++){
       const time=i/100,f=passage(v,v.at+time*speed),bag=collection(time,v.pace)
       assert.ok(Math.hypot(f.x-prev.x,f.z-prev.z)<.03)
       if(!bag.held)assert.ok(Math.abs(f.x)>front+1.9)
       if(Math.abs(f.x)<front+1.4)assert.equal(bag.lift,1)
       if(Math.abs(Math.abs(f.x)-front)<.43)assert.ok(f.open===1&&f.turn===0)
       prev=f
     }
     assert.ok(Math.abs(prev.turn)===Math.PI/2)
     assert.equal(prev.walk,0)
   }
 }
})

test('Shanghai · familles, accompagnants et gestes de rue restent en dehors du parcours',()=>{
 const activities=new Set()
 for(let seed=0;seed<8;seed++){
   const people=residents(seed,route(seed))
   for(const [i,a] of people.entries()){
     if(a.activity==='walk')continue
     activities.add(a.activity)
     assert.ok(!a.encounter)
     if(a.activity==='parent'||a.activity==='escort'){
       const b=people[i+1]
       assert.equal(b.activity,a.activity==='parent'?'child':'elder')
       assert.equal(a.speed,b.speed)
       assert.equal(a.meeting,b.meeting)
     }
     for(const d of [-35,-18,-9,0,4]){
       const v=location(a,a.s+d,seed)
       assert.ok(Math.abs(v.side)>2.94)
       assert.ok(Number.isFinite(gesture(a,v.elapsed,1).pitch))
     }
   }
 }
 for(const kind of ['photo','taxi','hair','glasses','parent','commuter','elder','cook','waiter','diner','salon','counter'])assert.ok(activities.has(kind),kind)
})
