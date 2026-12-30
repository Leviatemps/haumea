import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {circle,exchange,figure,yieldStep} from '../src/firenze/encounters'
import {firstMarket,merchants,population,stallX,marketStall,pennants} from '../src/firenze/quarter'
import {center,clearCrossing,laneWidth,split} from '../src/firenze/course'
import {wildlife} from '../src/firenze/wildlife'
import {streetLife} from '../src/firenze/life'

test('Alternating speakers, replies and eye contact share the same paused clock',()=>{
 for(let n=2;n<=5;n++){
   const seats=circle(Array.from({length:n},(_,j)=>({x:Math.sin(j*2*Math.PI/n),s:Math.cos(j*2*Math.PI/n)})),'chat',()=>.32)
   const turns=new Set<number>()
   for(let f=0;f<720;f++){
     const poses=seats.map(a=>exchange(a,f/60))
     const talking=poses.filter(p=>p.emphasis>0)
     assert.ok(talking.length<=1)
     if(talking.length)turns.add(poses.indexOf(talking[0]))
     assert.ok(poses.every(p=>Math.abs(p.look)<Math.PI/2))
     assert.deepEqual(exchange(seats[0],f/60),poses[0])
   }
   assert.equal(turns.size,n)
 }
})

test('Street gatherings and trades stay on the pavement and outside stalls and cart crossings',()=>{
 const sizes=new Set<number>(),types=new Set<string>()
 for(let seed=0;seed<48;seed++){
   const vendors=merchants(seed)
   const people=population(seed,vendors)
   for(const p of [...vendors,...people]){
     if(!p.part)continue
     const {scene,seat}=p.part
     types.add(scene.kind);sizes.add(scene.members.length)
     assert.deepEqual(scene.members[seat],{x:p.x,s:p.s})
     assert.equal(split(p.s),0)
     assert.ok(clearCrossing(p.s,4))
     assert.ok(p.space>laneWidth+.8)
     if(p.s>=1500)continue
     const station=Math.floor(p.s/10)*10+5
     if(marketStall(station,p.side)&&Math.abs(station-p.s)<2.1)
       assert.ok(Math.abs(p.x-stallX(station,p.side))>1.24)
     for(const z of pennants)assert.ok(Math.hypot(p.x-center(z)-p.side*4.1,z-p.s)>.51)
   }
   const atMarket=people.filter(p=>p.s<1500)
   for(const p of atMarket)for(const v of vendors)
     assert.ok(Math.hypot(p.x-v.x,p.s-v.s)>.65)
 }
 assert.deepEqual(sizes,new Set([2,3,4,5]))
 assert.deepEqual(types,new Set(['greeting','chat','bargain']))
})

test('First fork trades face each other beside their own counter and stay outside both tracks',()=>{
 const roles=new Set()
 for(let seed=0;seed<48;seed++){
   for(const a of firstMarket(seed)){
     roles.add(a.role)
     for(const side of [-1,1] as const)assert.ok(Math.abs(a.x-center(a.s,side))>laneWidth+.76)
     if(a.part)assert.equal(a.part.scene.kind,'bargain')
     if(a.role==='sorter')assert.equal(a.fabric,false)
   }
 }
 assert.deepEqual(roles,new Set(['seller','sorter','buyer']))
})

test('Passers clear the lanes before the player arrives, even at top speed',()=>{
 for(const speed of [9,13,68/3.6]){
   for(const i of [1,6,9,47]){
     const before=yieldStep(2*speed,speed,18,i)
     assert.ok(before>.3&&before<.6)
     assert.ok(yieldStep(speed,speed,18,i)<before)
     assert.equal(yieldStep(.41*speed,speed,18,i),0)
     assert.equal(yieldStep(-2,speed,18,i),0)
   }
 }
 const crowd=population(7).map(p=>figure(p.i,p.role))
 assert.ok(crowd.some(p=>p.older)&&crowd.some(p=>p.young))
 assert.ok(Math.max(...crowd.map(p=>p.scale))-Math.min(...crowd.map(p=>p.scale))>.24)
})

test('Dense markets and gatherings fit the shared mesh pools across route variants',()=>{
 const scene=new T.Scene(),render=streetLife(scene)
 for(const seed of [0,1,7,23,65535,0xffffffff]){
   const animals=wildlife(seed)
   for(const base of [0,1000,2000,4500])for(let s=base;s<base+500;s+=5){
     render(s,s*.07,center(s)+laneWidth,animals,seed,68/3.6)
     for(const b of scene.children as T.InstancedMesh[]){
       assert.ok(b.count<=b.instanceMatrix.count,'seed '+seed+' at '+s+' m, '+b.count+'/'+b.instanceMatrix.count)
     }
   }
 }
})
