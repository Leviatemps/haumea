import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Sim} from '../src/sim'
function run(g:Sim,until:number,auto=false){
  while(g.s<until&&!g.dead){
    if(auto)g.autoplay()
    g.update(1/60)
  }
  assert.ok(!g.dead)
}
test('only a high jump through the breach unlocks the secret hall',()=>{
  for(const perfect of [true,false]){
    const s=new Sim(1403)
    run(s,96,true)
    run(s,perfect?102:104.5)
    s.input('up')
    run(s,112)
    assert.equal(s.secret,perfect)
    assert.equal(s.biome(165),perfect?'vault':'junction')
    assert.equal(s.items.find(o=>o.s===150)?.kind,perfect?'gem':'coin')
    s.reset()
    assert.equal(s.secret,false)
  }
})
test('clean bridge crossing earns a shield on departure',()=>{
  const s=new Sim(0,true)
  run(s,45);s.input('left');run(s,91);s.input('up');run(s,135)
  assert.ok(s.buffs.shield>7)
})
test('warnings still precede both hazards in clear weather',()=>{
  const s=new Sim(1403)
  const warnings=new Set<string>()
  while(!s.dead&&s.s<165){
    if(s.warning)warnings.add(s.warning.kind)
    s.autoplay();s.update(1/60)
  }
  assert.ok(!s.dead&&warnings.has('rock')&&warnings.has('log'))
})
test('temple escape is aligned with the hall after the rapids',()=>{
  const s=new Sim()
  run(s,1874,true)
  assert.ok(s.escapeTemple)
  assert.equal(s.zone,null)
  run(s,1921,true)
  assert.ok(!s.escapeTemple)
})
