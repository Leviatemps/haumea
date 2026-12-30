import test from 'node:test'
import assert from 'node:assert/strict'
import {firstMarket,merchants,population} from '../src/firenze/quarter'
import {transaction,wardrobe} from '../src/firenze/encounters'

test('Firenze — traffic includes lone strollers, conversations and rare, distinct deliveries',()=>{
 const cargo=new Set<string>()
 for(let seed=0;seed<64;seed++){
   const people=population(seed),porters=people.filter(p=>p.role==='porter')
   assert.ok(porters.length<12)
   for(const [j,p] of porters.entries()){
     assert.ok(p.load)
     cargo.add(p.load)
     assert.equal(p.activity,'pass')
     if(j){
       assert.ok(p.s-porters[j-1].s>=128)
       assert.notEqual(p.load,porters[j-1].load)
     }
   }
   const walkers=people.filter(p=>p.stroll)
   assert.ok(walkers.length>=15)
   assert.ok(walkers.every(p=>!p.load&&!p.part&&Math.abs(p.pace)<1))
   assert.ok(people.some(p=>p.part?.scene.kind==='chat'))
   const outfits=new Set(people.map(({i})=>{
     const {coat,hat,sleeve,tone}=wardrobe(i)
     return [coat,hat,sleeve,tone].join('-')
   }))
   assert.ok(outfits.size>people.length*.87)
 }
 assert.deepEqual(cargo,new Set(['jug','linen','grain']))
})

test('Firenze — both partners agree on payment, handover and inspection, also after a pause',()=>{
 for(let seed=0;seed<24;seed++)for(const stalls of [firstMarket(seed),merchants(seed)]){
   const customers=stalls.filter(p=>p.role==='buyer')
   assert.ok(customers.length>=2)
   for(const buyer of customers){
     const vendor=stalls.find(a=>a.part?.scene===buyer.part?.scene&&a.role==='seller')!
     assert.equal(buyer.fabric,vendor.fabric)
     const mid=(buyer.s+vendor.s)/2
     let paid=false,sold=false,inspect=false
     for(let step=-120;step<=8;step++){
       const station=mid+step*.25
       const pose=transaction(vendor.part!,station)
       assert.deepEqual(pose,transaction(buyer.part!,station))
       if(pose.paid!==paid)assert.equal(pose.coin,1)
       if(pose.sold!==sold)assert.equal(pose.goods,1)
       if(pose.sold)assert.ok(pose.paid)
       if(pose.inspect){assert.ok(pose.sold);inspect=true}
       paid=pose.paid;sold=pose.sold
     }
     assert.ok(paid&&sold&&inspect)
   }
 }
})
