import {steer} from './firenze-pilot'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Dispatch,finish,forks,kmh,center,level,fork} from '../src/firenze/course'

for(const branch of [-1,1] as const)for(const fps of [30,60]){
 test('Firenze crosses the prologue with three seals and no damage via '+(branch===1?'Arno':'market')+' at '+fps+' fps',()=>{
   const g=new Dispatch()
   let last=0
   while(!g.ended&&g.s<600&&g.time<80){
     if(g.choosing){
       if(!g.branch)g.input(branch===1?'right':'left')
     }else{
       last=steer(g,last)
     }
     g.update(1/fps)
     assert.equal(g.hearts,3,'Damage at '+g.s)
   }
   assert.equal(g.deliveries,0)
   assert.ok(g.distance>=600&&g.distance<601)
   assert.equal(g.branch,0)
   assert.equal(g.seals,3)
   assert.ok(g.coins>80)
   const score=g.score
   g.update(.5)
   assert.ok(g.score>score&&!g.ended)
 })
}
test('After two hard hits and one sheet the last half heart is lost at the gap',()=>{
 const g=new Dispatch()
 while(g.s<80&&!g.ended)g.update(1/60)
 assert.equal(g.hearts,.5)
 assert.ok(!g.ended&&g.s>70&&g.s<90)
 g.update(60)
 assert.equal(g.hearts,0)
 assert.ok(g.s>=90&&g.s<91)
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
 g.items=g.items.filter(o=>o.s<g.s-1)
 assert.ok(g.items.length>0&&g.coins===0)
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

for(const fps of [20,60])test('Two full 5 km deliveries, all forks and speed cap at '+fps+' fps',()=>{
 const g=new Dispatch(1199+fps)
 let last=0,score=0,previous=0
 const patterns=new Set<string>()
 while(g.deliveries<2&&!g.ended&&g.time<840){
   const lap=g.deliveries
   if(g.choosing)g.input(lap%2?'left':'right')
   else if(lap%2&&(g.offered||g.canTrick))g.input('up')
   else if(!g.flying){
     last=steer(g,last)
   }
   const distance=g.distance
   g.update(1/fps)
   assert.ok(g.distance>distance&&g.distance-distance<=(96/3.6)/fps+1e-8)
   assert.ok(g.speed>=48/3.6&&g.speed<=96/3.6)
   assert.ok(!previous||Math.abs(g.speed-previous)<.18)
   previous=g.speed
   assert.ok(g.score>=score)
   score=g.score
   if(lap!==g.deliveries){
     assert.equal(g.seals,g.deliveries*g.items.filter(o=>o.kind==='seal'&&o.branch!==1).length)
     assert.equal(g.branch,0)
     assert.equal(g.hearts,3)
     patterns.add(g.items.filter(o=>o.kind==='crate').map(o=>o.s).join(','))
   }
 }
 assert.equal(g.deliveries,2,"Stopped at "+g.distance)
 assert.equal(g.spins,1)
 assert.equal(g.flawless,6)
 assert.ok(patterns.size===2)
 g.lane=0;g.update(30)
 assert.ok(g.ended&&g.hearts===0)
})

test('New pace targets and all six junctions reconnect at grade',()=>{
 assert.equal(finish,5000)
 assert.deepEqual([0,500,1000,2000,3000,4000,5000,10000].map(kmh),[48,61,68,82,90,94,96,96])
 assert.equal(forks.length,6)
 for(const f of forks)for(const at of [f.at,f.at+f.length]){
   assert.equal(center(at,-1),center(at,1))
   assert.equal(level(at,-1),level(at,1))
 }
 const g=new Dispatch()
 g.s=4999.95
 const score=g.score
 g.update(.01)
 assert.equal(g.score-score,5005)
 assert.equal(g.deliveries,1)
 assert.equal(g.hearts,3)
})
