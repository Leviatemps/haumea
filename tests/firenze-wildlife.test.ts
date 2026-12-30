import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {center,finish,makeRoute,split} from '../src/firenze/course'
import {streetLife} from '../src/firenze/life'
import {wildlife,wildlifeForRun,maxSwifts,separation,type Wildlife} from '../src/firenze/wildlife'

test('Wildlife stays sparse, varied and clear of obstacles across 500 deliveries',()=>{
 const gates=makeRoute().filter(o=>o.kind!=='seal'&&o.kind!=='florin')
 const sizes=new Set<number>(),sky=new Set<number>(),modes=new Set<string>()
 let quiet=0,previous=0
 for(let i=0;i<500;i++){
   const groups=wildlife(Math.imul(i,2654435761))
   assert.ok(groups[0].at+finish-previous>=separation)
   previous=groups[groups.length-1].at
   if(groups[0].at>145)quiet++
   const cats=groups.filter(g=>g.kind==='cat')
   assert.ok(cats.length<=5)
   assert.ok(groups.filter(g=>g.kind==='pigeon').length<=12)
   for(const [j,g] of groups.entries()){
     if(j)assert.ok(g.at-groups[j-1].at>=separation)
     if(g.kind==='swift'){
       sky.add(g.members.length)
       assert.ok(g.members.length<=maxSwifts)
       continue
     }
     assert.ok(!split(g.at-10)&&!split(g.at+10))
     assert.ok(gates.every(o=>o.s<g.at-5||o.s>g.at+9))
     if(g.kind==='cat')modes.add(g.manner<.38?'watch':g.manner<.65?'walk':'run')
     if(g.kind==='pigeon')sizes.add(g.members.length)
   }
 }
 assert.ok(quiet>250&&quiet<500)
 assert.equal(modes.size,3)
 assert.deepEqual([...sizes].sort(),[1,2,3,4,5])
 assert.deepEqual([...sky].sort(),[1,2,3,4])
})

test('Pausing and drawing again reuse the layout, a restart or new delivery changes it',()=>{
 let calls=0
 const plan=wildlifeForRun(()=>++calls*.21)
 const game={deliveries:0}
 const first=plan(game)
 assert.equal(first,plan(game))
 game.deliveries++
 const second=plan(game)
 assert.notDeepEqual(first,second)
 assert.equal(second,plan(game))
 const restart=plan({deliveries:0})
 assert.notDeepEqual(first,restart)
 assert.equal(calls,3)
})

test('Resting cats watch, moving cats retreat and pigeons take off at different times',()=>{
 const scene=new T.Scene(),render=streetLife(scene)
 const batches=scene.children as T.InstancedMesh[]
 const frame=(s:number,groups:Wildlife,t=8)=>{
   render(s,t,center(s),groups)
   for(const b of batches)assert.ok(b.count<=b.instanceMatrix.count)
   const b=batches[0]
   const data=b.instanceMatrix.array.slice(0,b.count*16)
   assert.ok(data.every(Number.isFinite))
   return data
 }
 const groups=wildlife(1)
 const cat=groups.find(g=>g.kind==='cat')!
 const still=[{...cat,at:80,manner:.12}]
 const runner=[{...cat,at:80,manner:.94}]
 const origin=frame(60,[]).length
 const start=frame(60,still),end=frame(80,still)
 const last=frame(80,[]).length
 assert.equal(start[origin+12],end[last+12])
 assert.notDeepEqual(start.slice(origin),end.slice(last))
 assert.ok(Math.abs(frame(80,runner)[last+12]-frame(60,runner)[origin+12])>.6)
 const birds=groups.find(g=>g.kind==='pigeon'&&g.members.length>1)!
 const s=birds.at-birds.alert+.62
 const before=frame(s,[birds])
 const wings=batches[batches.length-1]
 assert.ok(wings.count>0&&wings.count<birds.members.length*2)
 frame(birds.at,[birds],10)
 assert.equal(wings.count,birds.members.length*2)
 assert.deepEqual(before,frame(s,[birds]))
 assert.deepEqual(end,frame(80,still))
})
