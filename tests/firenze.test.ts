import test from 'node:test'
import assert from 'node:assert/strict'
import {Dispatch,finish,center,level,fork} from '../src/firenze/course'

for(const branch of [-1,1] as const)for(const fps of [30,60]){
 test('Firenze completes with three seals and no damage via '+(branch===1?'Arno':'market')+' at '+fps+' fps',()=>{
   const g=new Dispatch()
   let last=0
   while(!g.ended&&!g.deliveries&&g.time<80){
     const n=g.next
     if(g.choosing){
       if(!g.branch)g.input(branch===1?'right':'left')
     }else{
       const seal=g.items.find(o=>o.kind==='seal'&&!o.done&&o.s>=g.s&&o.s-g.s<9&&(!o.branch||o.branch===g.branch))
       const lane=seal?.lane??(n?.kind==='chimney'&&n.s-g.s<8&&n.lane===0?1:0)
       if(lane!==g.lane)g.input(lane>g.lane?'right':'left')
       if(n&&n.s!==last&&(n.s-g.s)/g.speed<.46&&n.kind!=='chimney'){
         last=n.s
         g.input(n.kind==='linen'?'down':'up')
       }
     }
     g.update(1/fps)
     assert.equal(g.hearts,3,'Damage at '+g.s)
   }
   assert.equal(g.deliveries,1)
   assert.ok(g.distance>=finish&&g.distance<finish+1)
   assert.equal(g.branch,0)
   assert.equal(g.seals,3)
   assert.ok(g.coins>80)
   const score=g.score
   g.update(.5)
   assert.ok(g.score>score&&!g.ended)
 })
}
test('Firenze stops on the third impact and resets independently',()=>{
 const g=new Dispatch()
 g.update(60)
 assert.equal(g.hearts,0)
 assert.ok(g.s>69&&g.s<71)
 assert.ok(g.ended)
 const next=new Dispatch()
 assert.equal(next.hearts,3)
 assert.equal(next.coins,0)
 assert.equal(next.score,0)
})
test('Firenze permits one airborne jump and a spin, and never collects missed florins behind the runner',()=>{
 const g=new Dispatch()
 g.input('right');g.input('up');g.update(.4)
 assert.ok(g.yaw>1)
 g.input('up');g.update(.24)
 const height=g.y
 assert.ok(height>2)
 const t=g.jumpTime
 g.input('up')
 assert.equal(g.jumpTime,t)
 g.update(.81)
 assert.equal(g.y,0)
 g.input('left')
 g.update(.07)
 assert.equal(g.coins,0)
})
test('Both branches meet the main course with the same position and grade',()=>{
 for(const s of [fork,354]){
   for(const b of [-1,1] as const){
     assert.equal(Math.abs(center(s,b)),0)
     assert.equal(level(s,b),level(s))
     assert.ok(Math.abs(center(s+.001,b)-center(s-.001,b))<1e-6)
   }
 }
})

test('Ten deliveries without stopping, alternating quays, market, zipline and ground',()=>{
 const g=new Dispatch()
 let last=0,score=0,previous=0
 const patterns=new Set<string>()
 while(g.deliveries<10&&!g.ended&&g.time<500){
   const lap=g.deliveries,n=g.next
   if(g.choosing)g.input(lap%2?'left':'right')
   else if(lap%2&&(g.offered||g.canTrick))g.input('up')
   else if(!g.flying){
     const seal=g.items.find(o=>o.kind==='seal'&&!o.done&&o.s>=g.s&&o.s-g.s<9&&(!o.branch||o.branch===g.branch))
     const lane=seal?.lane??(n?.kind==='chimney'&&n.s-g.s<8&&n.lane===0?1:0)
     if(lane!==g.lane)g.input(lane>g.lane?'right':'left')
     if(n&&n.s!==last&&(n.s-g.s)/g.speed<.46&&n.kind!=='chimney'){
       last=n.s;g.input(n.kind==='linen'?'down':'up')
     }
   }
   const distance=g.distance
   g.update(1/30)
   assert.ok(g.distance>distance&&g.distance-distance<.53)
   assert.ok(g.speed>=previous&&g.speed<=15.61)
   previous=g.speed
   assert.ok(g.score>=score)
   score=g.score
   if(lap!==g.deliveries){
     assert.equal(g.seals,3*g.deliveries)
     assert.equal(g.branch,0)
     assert.equal(g.hearts,3)
     patterns.add(g.items.filter(o=>o.kind==='crate').map(o=>o.s).join(','))
   }
 }
 assert.equal(g.deliveries,10)
 assert.equal(g.spins,5)
 assert.ok(patterns.size>6)
 g.update(30)
 assert.ok(g.ended&&g.hearts===0)
})
