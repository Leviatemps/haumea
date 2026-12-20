import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Sim} from '../src/sim'
import {handHeight,rideHeight,vinePivot} from '../src/sim/crossing'

function run(s:Sim,distance:number,fps=30){
  while(!s.dead&&s.s<distance)s.update(1/fps)
  assert.ok(!s.dead,`fall at ${s.s}`)
}

test('the Cimes entrance branches into a cable and a wooden bridge, then rejoins the trail',()=>{
  for(const fps of [15,30,60,120]){
    for(const choice of ['left','right'] as const){
      const s=new Sim(0,true)
      run(s,44,fps)
      s.input(choice)
      if(choice==='right'){
        s.input('up')
        run(s,70,fps)
        assert.equal(s.onRope,'zip')
        assert.equal(s.pose,'zip')
        assert.ok(s.y>1)
        s.input('left')
        assert.equal(s.lane,1)
      }else{
        run(s,69,fps)
        s.input('up')
        run(s,74,fps)
        assert.ok(s.y>1)
      }
      run(s,92,fps)
      const gems=s.drain().filter(o=>o.item?.kind==='gem')
      assert.equal(gems.length,choice==='right'?3:0)
      assert.equal(s.pose,'run')
      run(s,104,fps)
      s.input('up')
      run(s,119,fps)
      assert.equal(s.onRope,'vine')
      assert.equal(s.pose,'vine')
      assert.ok(Math.abs(s.x)<.01)
      run(s,135,fps)
      assert.equal(s.pose,'run')
      assert.equal(s.y,0)
      s.reset()
      assert.equal(s.grabbed,false)
      assert.equal(s.path,null)
      assert.equal(s.s,0)
    }
  }
})

test('missed grabs and collapsed planks are falls, with a shield rescue available',()=>{
  for(const side of ['left','right'] as const){
    const s=new Sim(0,true)
    s.hearts=1
    run(s,45)
    s.input(side)
    s.update(5)
    assert.equal(s.reason,'gap')
    assert.ok(Math.abs(s.s-(side==='right'?63:72.2))<.2)
    s.reset()
    s.hearts=1
    run(s,45)
    s.input(side)
    s.buffs.shield=10
    run(s,100)
    assert.equal(s.buffs.shield,0)
    s.update(2)
    assert.equal(s.reason,'gap')
    assert.ok(Math.abs(s.s-111)<.2)
  }
})

test('vine follows a ten metre radius. Flight and landing heights are continuous',()=>{
  for(let d=18;d<=30;d+=.25){
    assert.ok(Math.abs(Math.hypot(d-24,vinePivot-handHeight-rideHeight('vine',d))-10)<1e-8)
  }
  for(const ride of ['zip','vine'] as const){
    for(let d=12;d<42;d+=.01)assert.ok(Math.abs(rideHeight(ride,d+.01)-rideHeight(ride,d))<.01)
    assert.equal(rideHeight(ride,42),0)
  }
})

test('late forks are playable at full speed without a shield or magnet',()=>{
  for(const side of ['left','right'] as const){
    const s=new Sim(1403)
    let forks=0,vines=0
    while(!s.dead&&s.s<6000){
      for(const o of s.items)if(o.kind!=='gem'&&o.kind!=='coin'&&o.kind in s.buffs)o.kind='gem'
      if(s.crossing&&s.progress<40){
        if(s.crossing==='fork'&&!s.path&&s.progress>=0){
          if(s.speed>=21)forks++
          s.input(side)
        }
        if(s.ride&&!s.grabbed&&s.progress>=7){
          if(s.speed>=21&&s.ride==='vine')vines++
          s.input('up')
        }
        if(s.path==='bridge'&&s.pose==='run'&&s.progress<25.5&&(25.5-s.progress)/s.speed<=.53)s.input('up')
      }else s.autoplay()
      s.update(1/15)
    }
    assert.ok(!s.dead,`${side} failed at ${s.s}m`)
    assert.ok(forks>=4&&vines>=4)
  }
})
