import test from 'node:test'
import assert from 'node:assert/strict'
import {acting,pickup,stepPose} from '../src/shanghai/acting'
import {residents,location} from '../src/shanghai/residents'
import {route} from '../src/shanghai/course'
import {front} from '../src/shanghai/shops'

test('Shanghai · les deux appuis restent au sol pendant la phase de soutien',()=>{
 const walkers=residents(3).filter(a=>a.speed)
 assert.ok(new Set(walkers.map(a=>a.gait.contact)).size>40)
 for(const a of walkers){
   for(const k of [-1,1]){
     const foot=(c:number)=>stepPose(c,a.length,1,k,a.gait)
     const first=k===1?0:-.5
     const start=foot(first)
     for(let i=0;i<55;i++){
       const f=foot(first+i/100)
       assert.equal(f.lift,0)
       assert.ok(Math.abs(f.z+i*a.length/100-start.z)<1e-8)
     }
     assert.ok(foot(first+.83).lift>.022)
     assert.ok(Math.abs(foot(first+.99999).z-start.z)<.0001)
     assert.equal(stepPose(.86,a.length,0,k,a.gait).lift,0)
   }
 }
})

test('Shanghai · les interlocuteurs se répondent et les deux regards suivent le téléphone',()=>{
 for(let seed=0;seed<8;seed++){
   const people=residents(seed,route(seed))
   const group=people.filter(p=>p.encounter?.hazard.kind==='group'&&!p.encounter.hazard.scene&&p.meeting>60)
   assert.equal(group[1].role,'phone')
   for(const a of group){
     for(const delta of [-26,-15,-1]){
       const v=location(a,a.meeting+delta,seed)
       const action=acting(a,v,v.station-a.meeting-delta,4,0)
       assert.equal(action.share,Number(delta===-15))
       assert.ok(Number.isFinite(action.yaw+action.pitch+action.emphasis))
     }
   }
   for(const a of people.filter(p=>p.partner===1&&p.role==='chat'&&!p.encounter)){
     const b=people[people.indexOf(a)+1]
     let turns=0
     for(let i=-55;i<5;i++){
       const pose=(actor:typeof a)=>{
         const v=location(actor,a.s+i,seed)
         return acting(actor,v,v.station-a.s-i,5+i/13,0)
       }
       const u=pose(a),v=pose(b)
       assert.ok(!u.mouth||!v.mouth)
       if(u.mouth>.1)turns|=1
       if(v.mouth>.1)turns|=2
     }
     assert.equal(turns,3)
   }
 }
})

test('Shanghai · une tasse passe au guichet entre deux personnes hors des voies',()=>{
 for(let seed=0;seed<12;seed++){
   const people=residents(seed,route(seed))
   const workers=people.filter(a=>a.service===1)
   assert.ok(workers.length>=2&&workers.length<=4)
   for(const server of workers){
     const customers=people.filter(a=>a.service===-1&&a.s===server.s)
     assert.equal(customers.length,1)
     const customer=customers[0]
     assert.ok(Math.abs(server.x)>front&&Math.abs(customer.x)<front&&Math.abs(customer.x)>8)
     assert.equal(customer.phase,server.phase)
     assert.equal(Math.abs(customer.heading-server.heading),Math.PI)
     assert.ok(!server.skirt||!server.shorts)
     assert.ok(server.cut!==3||server.skirt)
   }
 }
 for(let i=-250;i<30;i++){
   const p=pickup(i/100),next=pickup((i+1)/100)
   assert.ok(Math.abs(p.cup-next.cup)<.008)
   assert.ok(p.cup===p.server||p.cup===p.customer)
   assert.ok(p.high>1.04&&p.high<1.28)
 }
 assert.equal(pickup(-.85).transfer,1)
 assert.ok(pickup(-2).cup>0&&pickup(0).cup<0)
})
