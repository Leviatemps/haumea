import test from 'node:test'
import assert from 'node:assert/strict'
import {Sim} from '../src/sim'
import {refuges,tidalRise} from '../src/sim/tides'

function run(seed:number){
  const game=new Sim(seed)
  game.spiralPractice='marees'
  game.reset()
  return game
}
test('three distinct tidal refuges stay playable at mobile frame rates and on retry',()=>{
  const variants=new Set<string>()
  for(let seed=0;seed<12;seed++){
    const g=run(seed),start=g.tideStart
    const route=()=>g.items.filter(i=>i.passage!==undefined&&i.s>=start&&i.s<start+450)
    assert.deepEqual(route().map(i=>i.s-start),refuges)
    const lanes=route().map(i=>i.passage)
    assert.equal(new Set(lanes).size,3)
    variants.add(lanes.join())
    for(const d of refuges){
      for(const x of [0,6,9,18,21,27]){
        assert.ok(Math.abs(g.height(start+d+x)-g.height(start)-tidalRise(d+x))<1e-6)
      }
    }
    while(g.s<start+455&&!g.dead){g.autoplay();g.update(1/15)}
    assert.equal(g.hearts,3)
    assert.ok(Math.abs(g.time-467/g.speed)<1)
    g.reset()
    assert.equal(g.s,start-12)
    assert.deepEqual(route().map(i=>i.passage),lanes)
  }
  assert.ok(variants.size>2)
})
test('missing a tidal refuge costs one heart or a shield and rescues the runner',()=>{
  for(const shield of [0,5]){
    const g=run(1370)
    g.buffs.shield=shield*3
    while(!g.dead&&g.s<g.tideStart+88)g.update(1/30)
    assert.equal(g.hearts,shield?3:2)
    assert.equal(g.buffs.shield,0)
    assert.equal(g.lane,-1)
  }
})
