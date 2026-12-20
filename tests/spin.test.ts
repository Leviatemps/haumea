import test from 'node:test'
import assert from 'node:assert/strict'
import {Sim} from '../src/sim'

test('spin makes one full turn in either key order and keeps lane input',()=>{
  for(const key of ['left','right'] as const)for(const first of [true,false]){
    const s=new Sim(),dir=key==='left'?-1:1
    s.input(first?key:'up')
    s.update(.12)
    s.input(first?'up':key)
    assert.equal(s.lane,dir)
    s.update(.3)
    assert.ok(Math.abs(s.spinYaw+dir*Math.PI)<.1)
    s.input(key==='left'?'right':'left')
    s.update(.28)
    assert.ok(-dir*s.spinYaw>6.2)
    s.update(.06)
    assert.equal(s.spinYaw,0)
    assert.equal(s.lane,0)
    assert.ok(s.y>0)
  }
})
test('late dodge stays plain, double jump allows a spin and reset clears it',()=>{
  const s=new Sim()
  s.input('up');s.update(.35);s.input('right');s.update(.22)
  assert.equal(s.spinYaw,0)
  s.input('up');s.input('left');s.update(.25)
  assert.ok(s.spinYaw>0)
  s.reset();s.input('up');s.update(.25)
  assert.equal(s.spinYaw,0)
})
