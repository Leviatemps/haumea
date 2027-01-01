import test from 'node:test'
import assert from 'node:assert/strict'
import {bicycles,fallenLeaves,frontage,skitter} from '../src/shanghai/patina'
import {front,units,table} from '../src/shanghai/shops'

test('Shanghai · stationnement hors du couloir, des portes et des terrasses',()=>{
 assert.ok(bicycles.length>=8)
 for(const [i,b] of bicycles.entries()){
   const u=units.find(u=>u.id===b.id)!
   assert.equal(table(u),undefined)
   assert.ok((b.s-u.s)*u.offset<0)
   assert.ok(Math.abs(b.s-u.s-u.offset)>2)
   assert.ok(Math.abs(b.s-u.s)+.9<u.width*.5)
   const span=.9*Math.abs(Math.sin(b.yaw))+.34
   assert.ok(Math.abs(b.x)-span>6.8&&Math.abs(b.x)+span<front)
   for(const a of bicycles.slice(0,i))assert.ok(Math.hypot(a.x-b.x,a.s-b.s)>1.8)
   for(const [j,z] of [21,102,181,238,350].entries())
     assert.ok(Math.hypot(b.x-(j%2?-1:1)*7.27,b.s-z)>2)
 }
})

test('Shanghai · usure stable par adresse et localisée, même après un redémarrage',()=>{
 const shops=units.filter(u=>u.s>0)
 const plans=shops.map(frontage)
 assert.deepEqual(plans,[...shops].reverse().map(frontage).reverse())
 const notices=plans.filter(p=>p.poster>=0)
 assert.equal(new Set(notices.map(p=>p.poster)).size,4)
 assert.ok(notices.length<plans.length/5)
 assert.ok(plans.filter(p=>p.crack>=0).length<plans.length/3)
 assert.ok(plans.some(p=>p.age>.8)&&plans.some(p=>p.age<.12))
})

test('Shanghai · rafales intermittentes, sans dérive au fil du temps ni mouvement en mode réduit',()=>{
 const leaves=units.flatMap(u=>fallenLeaves(u.s,u.side*4.5,u.id))
 assert.ok(leaves.some(l=>l.drift===0))
 assert.ok(leaves.some(l=>l.drift>0))
 for(const l of leaves.filter(l=>l.drift>0)){
   const samples=Array.from({length:160},(_,i)=>skitter(l,i/10,true))
   assert.equal(Math.min(...samples),0)
   assert.ok(Math.max(...samples)>.03&&Math.max(...samples)<=l.drift)
   assert.equal(skitter(l,103,false),0)
   assert.equal(skitter(l,3,true),samples[30])
 }
})
