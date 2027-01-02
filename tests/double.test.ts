import test from 'node:test'
import assert from 'node:assert/strict'
import {Sim} from '../src/sim'
test('a second jump preserves altitude and requires landing before another jump',()=>{
 for(const t of [.1,.43,.72]){
  const g=new Sim()
  g.input('up');g.update(t)
  const y=g.y
  g.input('up');assert.equal(g.y,y)
  g.update(.24);assert.ok(g.y>y)
  g.input('up');g.update(.56);g.input('up');g.update(.12)
  assert.equal(g.y,0)
  assert.equal(g.drain().filter(e=>e.type==='jump').length,2)
  g.input('up');g.update(.2);g.input('up')
  assert.equal(g.drain().filter(e=>e.type==='jump').length,2)
 }
})
test('double jump clears a rock without passing through a pillar',()=>{
 for(const kind of ['rock','pillar'] as const){
  const g=new Sim()
  g.items.splice(0,g.items.length,{id:5,kind,s:g.speed*.775,x:0,y:0,taken:false})
  g.input('up');g.update(.4);g.input('up');g.update(1)
  assert.equal(g.hearts,kind==='rock'?3:2)
 }
})
test('collecting a key opens the hall without a second sound event',()=>{
 const g=new Sim()
 g.items.splice(0,g.items.length,{id:3,kind:'gem',key:true,s:2,x:0,y:1,taken:false})
 g.update(.25)
 assert.equal(g.vault,5)
 assert.deepEqual(g.drain().map(e=>e.type),['pickup'])
})
