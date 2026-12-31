import test from 'node:test'
import assert from 'node:assert/strict'
import {Dispatch,forks,forkLead,makeRoute} from '../src/firenze/course'
import {steer} from './firenze-pilot'

test('All twelve routes pay once at the merge, after a clean run with a seal',()=>{
 for(const f of forks)for(const side of [-1,1]){
   const g=new Dispatch(31)
   g.s=f.at-forkLead(f)
   assert.ok(g.choosing)
   g.input(side===1?'left':'right')
   g.update(.5)
   g.input(side===1?'right':'left')
   let last=-1,previous=0
   while(g.s<f.at+f.length&&!g.ended){
     assert.equal(g.routeFlorins,0)
     if(!g.choosing)last=steer(g,last)
     previous=g.coins
     g.update(1/30)
   }
   const name=side===1?f.right:f.left
   const reward=side===f.gapSide?40:10
   assert.equal(g.hearts,3,name)
   assert.equal(g.result?.name,name)
   assert.equal(g.result?.earned,reward,name)
   assert.equal(g.seals,1,name)
   // A regular florin can also enter pickup range on the merge frame.
   assert.ok([reward,reward+1].includes(g.coins-previous),name)
   assert.ok(!g.items.some(o=>o.branch===-side&&o.done))
   g.update(.2)
   assert.equal(g.routeFlorins,reward)
   assert.equal(g.passage,undefined)
 }
})

test('Missing the seal or taking a hit cancels only the premium',()=>{
 for(const miss of [true,false]){
   const g=new Dispatch(31),f=forks[1]
   g.s=f.at-4
   g.input('right')
   let last=-1
   while(g.s<f.at+f.length){
     if(!g.choosing&&(!miss||g.s<f.at+f.seal-11)&&(miss||g.s>f.at+f.first+2))last=steer(g,last)
     g.update(1/60)
   }
   assert.equal(g.result?.hit,!miss)
   assert.equal(g.result?.seal,!miss)
   assert.equal(g.result?.earned,0)
   assert.equal(g.routeFlorins,0)
   assert.equal(g.hearts,miss?3:2)
   assert.ok(g.coins>0)
 }
})

test('The gentler road has fewer obstacles and both lines of coins fit in the draw buffer',()=>{
 for(let lap=0;lap<8;lap++){
   const items=makeRoute(lap,lap*759)
   for(const f of forks){
     const path=items.filter(o=>o.s>=f.at&&o.s<f.at+f.length&&o.kind!=='florin'&&o.kind!=='seal')
     const hard=path.filter(o=>o.branch===f.gapSide),easy=path.filter(o=>o.branch===-f.gapSide)
     assert.ok(hard.some(o=>o.kind==='gap'))
     assert.ok(easy.some(o=>o.kind==='arch'))
     assert.ok(easy.filter(o=>o.kind!=='arch').length<hard.length)
   }
   const coins=items.filter(o=>o.kind==='florin')
   for(let i=64;i<coins.length;i++)assert.ok(coins[i].s-coins[i-64].s>75)
 }
})
