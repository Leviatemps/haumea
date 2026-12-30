import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Dispatch,level,cableY,wire,skyFlorins,finish} from '../src/firenze/course'
import {hoist} from '../src/firenze/hoist'

for(const fps of [20,30,60,120])for(const side of [-1,1] as const){
 test('Zipline to '+(side===1?'the Arno':'the market')+' with all three seals at '+fps+' fps',()=>{
   const g=new Dispatch()
   let last=0,airCoins=0,rotated=false
   while(!g.ended&&g.s<600&&g.time<70){
     const n=g.next
     if(g.choosing){
       if(!g.branch)g.input(side===1?'right':'left')
     }else if(g.offered||g.canTrick){
       g.input('up')
     }else if(!g.tookWire||g.s>=wire.land){
       const seal=g.items.find(o=>o.kind==='seal'&&!o.done&&o.s>=g.s&&o.s-g.s<9&&(!o.branch||o.branch===g.branch))
       const lane=(n?.kind==='cart'||n?.kind==='load')&&n.s-g.s<14?n.lane:seal?.lane??(n?.kind==='chimney'&&n.s-g.s<8&&n.lane===0?1:0)
       if(lane!==g.lane)g.input(lane>g.lane?'right':'left')
       if(n&&n.s!==last&&(n.s-g.s)/g.speed<.46&&n.kind!=='chimney'&&n.kind!=='cart'&&n.kind!=='load'){
         last=n.s;g.input(n.kind==='linen'||n.kind==='portcullis'?'down':'up')
       }
     }
     const coins=g.coins
     g.update(1/fps)
     if(g.onWire){
       assert.ok(Math.abs(g.y+level(g.s)+2.4-cableY(g.s))<1e-6)
       assert.equal(g.grip,1)
       airCoins+=g.coins-coins
     }
     if(g.yaw>5.9&&g.flying)rotated=true
     assert.ok(g.y>=0)
   }
   assert.equal(g.deliveries,0)
   assert.ok(g.distance>=600&&g.distance<601)
   assert.equal(g.hearts,3)
   assert.equal(g.seals,3)
   assert.equal(g.branch,0)
   assert.equal(airCoins,skyFlorins.length)
   assert.ok(rotated)
   assert.equal(g.bonus,250)
   assert.equal(g.score,4750+10*g.coins)
 })
}

test('Both edges of the grab window work from any lane, with a safe automatic release',()=>{
 for(const s of [wire.offer,wire.launch,wire.close])for(const lane of [-1,0,1]){
   const g=new Dispatch()
   g.s=s;g.lane=lane;g.x=lane*1.95
   g.input('up')
   while(g.s<wire.catch)g.update(1/60)
   assert.ok(g.onWire&&Math.abs(g.x)<.03)
   g.input('up');g.input('down');g.input('right')
   assert.equal(g.lane,0)
   while(g.s<wire.land)g.update(1/60)
   assert.equal(g.hearts,3)
   assert.equal(g.bonus,0)
   assert.equal(g.y,0)
   g.input('up');g.update(.1)
   assert.ok(g.y>0)
 }
})

test('Empty trolley stays parked for the ground route and resets after a run',()=>{
 const scene=new T.Scene(),update=hoist(scene)
 const cart=scene.children[1]
 const g=new Dispatch()
 g.s=wire.close+.01;g.input('up');g.update(1)
 update(g)
 assert.equal(g.tookWire,false)
 assert.equal(cart.position.z,-wire.catch)
 const rider=new Dispatch()
 rider.s=153;rider.input('up');rider.update(2)
 update(rider)
 assert.equal(cart.position.z,-rider.s)
 update(g)
 assert.equal(cart.position.z,-wire.catch)
})
