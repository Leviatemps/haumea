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

test('the ridge and lake each span 96 m and meet the shore just once',()=>{
  for (let seed=0;seed<30;seed++){
    const c=new Course();c.reset(seed)
    assert.equal(c.biome(288),'ridge')
    const lake=[],ridge=[]
    for(let i=0;i<5000;i+=48){
      if(c.biome(i)==='lake')lake.push(i)
      if(c.biome(i)==='ridge')ridge.push(i)
    }
    assert.deepEqual(ridge,[288,336])
    assert.deepEqual(lake,[384,432])
    const shore=c.height(480)
    assert.equal(c.height(384)-shore,9.6)
    assert.equal(c.height(408)-shore,4.8)
    for(let i=432;i<480;i++)assert.equal(c.height(i),shore)
  }
})

test('leaving the ledge costs a shield or causes a fall',()=>{
  for(const shield of [0,5]){
    const s=new Sim()
    s.hearts=1
    drive(s,299)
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
    drive(s,383.9)
    s.update(.05)
    assert.ok(s.gliding)
    s.input('up')
    s.input('down')
    s.update(.1)
    assert.equal(s.pose,'slide')
    assert.equal(s.y,0)
    const gem=s.items.find(o=>o.kind==='gem'&&o.s===396)!
    s.input(gem.x>0?'right':'left')
    while(s.s<400&&!s.dead)s.update(1/30)
    assert.ok(gem.taken&&!s.dead)
    assert.equal(s.pose,'slide')
    s.input(gem.x>0?'left':'right')
    while(s.s<480&&!s.dead){
      assert.equal(s.pose,'slide')
      if(s.s>405&&s.s<410)assert.ok(s.speed>pace(s.s)*1.12)
      if(s.s>426&&s.s<472)s.autoplay()
      s.update(1/30)
    }
    assert.equal(s.hearts,3)
    assert.equal(s.pose,'run')
    assert.ok(!s.gliding)
    s.input('up')
    s.update(.15)
    assert.ok(s.y>.2)
    s.reset()
    drive(s,378)
    s.hearts=1
    s.update(2)
    assert.equal(s.reason,'hit')
  }
})
