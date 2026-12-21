import test from 'node:test'
import assert from 'node:assert/strict'
import {sunlight,flight,splash} from '../src/render/seasons'

test('daylight is continuous through sunset, night, dawn and a second cycle',()=>{
  let last=sunlight(0)
  for(let m=1;m<=4300;m++){
    const next=sunlight(m)
    for(const k of ['night','warm','sunset','dawn'] as const){
      assert.ok(next[k]>=0&&next[k]<=1&&Math.abs(next[k]-last[k])<.009)
    }
    assert.deepEqual(next,sunlight(m+2100))
    last=next
  }
  assert.equal(sunlight(565).sunset,1)
  assert.equal(sunlight(850).night,1)
  assert.equal(sunlight(1400).dawn,1)
  assert.equal(sunlight(1700).night,0)
})

test('birds fly clear of the lanes and recycle only while invisible',()=>{
  for(let i=0;i<5;i++){
    let last=flight(0,i)
    for(let d=0;d<500;d+=.25){
      const bird=flight(d,i)
      assert.ok(Math.abs(bird.x)>3.4)
      if(Math.abs(bird.at-last.at)>2)assert.equal(last.size+bird.size,0)
      last=bird
    }
  }
})

test('spray stays outside the raft and falls back into the water',()=>{
  for(let i=0;i<48;i++){
    for(let t=0;t<1;t+=.01){
      const p=splash(t,i,21,true)
      assert.ok(Math.abs(p.x)>=.7&&p.y>0&&p.y<1&&p.z>=0&&p.z<6)
      assert.ok(p.size>=0&&p.size<.05)
    }
  }
})
