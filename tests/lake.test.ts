import test from 'node:test'
import assert from 'node:assert/strict'
import {Sim, RULES} from '../src/sim'
import {pace,Course} from '../src/sim/course'

function drive(s:Sim,to:number) {
  while(s.s<to){
    for(const o of s.items)if(o.kind==='boost'||o.kind==='shield'||o.kind==='star')o.kind='gem'
    s.autoplay()
    s.update(1/30)
    assert.ok(!s.dead,`pilot failed at ${s.s}`)
  }
}

test('pace increases continuously, with a limit for human reaction time',()=>{
  assert.equal(pace(0),9)
  for(let m=1;m<=2400;m++){
    const change=pace(m)-pace(m-1)
    assert.ok(change>0&&change<.015)
  }
  assert.equal(pace(2400),RULES.maxSpeed)
  assert.equal(pace(50000),RULES.maxSpeed)
})

test('the first ridge and lake repeat at altitude and return to flat ground',()=>{
  for (let seed=0;seed<30;seed++){
    const c=new Course();c.reset(seed)
    assert.equal(c.biome(240),'ridge')
    assert.equal(c.biome(288),'lake')
    let lakes=0
    for(let i=0;i<5000;i+=48){
      if(c.biome(i)!=='lake')continue
      lakes++
      const shore=c.height(i+48)
      assert.ok(Math.abs(c.height(i)-shore-4.8)<1e-10)
      assert.ok(Math.abs(c.height(i+12)-shore-2.4)<1e-10)
      assert.equal(c.height(i+24),shore)
    }
    assert.ok(lakes>=6)
  }
})

test('leaving the ledge costs a shield or causes a fall',()=>{
  for(const shield of [0,5]){
    const s=new Sim()
    s.hearts=1
    drive(s,251)
    s.buffs.shield=shield
    s.input('left')
    s.update(.3)
    assert.equal(s.dead,!shield)
    assert.equal(s.reason,shield?null:'gap')
    assert.equal(s.buffs.shield,0)
    if(shield)assert.equal(s.lane,0)
  }
})

test('on the lake sliding is automatic, steering is required, and jumping resumes on shore',()=>{
  for(const seed of [1403,983,0,43]){
    const s=new Sim(seed)
    drive(s,287.9)
    s.update(.05)
    assert.ok(s.gliding)
    s.input('up')
    s.input('down')
    s.update(.1)
    assert.equal(s.pose,'slide')
    assert.equal(s.y,0)
    const gem=s.items.find(o=>o.kind==='gem'&&o.s===300)!
    s.input(gem.x>0?'right':'left')
    while(s.s<304&&!s.dead)s.update(1/30)
    assert.ok(gem.taken&&!s.dead)
    assert.equal(s.pose,'slide')
    s.input(gem.x>0?'left':'right')
    while(s.s<336&&!s.dead){
      assert.equal(s.pose,'slide')
      if(s.s>309&&s.s<314)assert.ok(s.speed>pace(s.s)*1.12)
      s.update(1/30)
    }
    assert.equal(s.pose,'run')
    assert.ok(!s.gliding)
    s.input('up')
    s.update(.15)
    assert.ok(s.y>.2)
    s.reset()
    drive(s,282)
    s.hearts=1
    s.update(2)
    assert.equal(s.reason,'hit')
  }
})
