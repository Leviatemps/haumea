import test from 'node:test'
import assert from 'node:assert/strict'
import {Sim} from '../src/sim'
import {atmosphere,cameraBank,ground,loopCorrection,viewGrade} from '../src/render/motion'
import {loopFrame,loopLength} from '../src/render/loop'
import {banks} from '../src/sim/relief'

test('loop framing remains continuous across the full rotation and both straights',()=>{
  let last=0
  for(let i=-50;i<=10*loopLength+50;i++){
    const d=i/10
    const a=loopFrame(d).pitch+loopCorrection(d)
    assert.ok(a>=last-1e-8&&a-last<.012)
    assert.ok(Math.abs(loopCorrection(d))<.1)
    last=a
  }
  assert.equal(last,2*Math.PI)
})

test('camera anticipates both directions of all bank angles without exceeding the apex',()=>{
  for(const degrees of banks)for(const dir of [-1,1] as const){
    const turns=[{s:0,dir,degrees,accepted:false}]
    let previous=0
    for(let i=-250;i<=250;i++){
      const a=cameraBank({s:i/10,turns,loopStart:Infinity,height:()=>0})
      assert.ok(Math.abs(a-previous)<.012)
      assert.ok(Math.abs(a)<=degrees*Math.PI/180+1e-8)
      if(i===0)assert.ok(Math.abs(a+dir*degrees*Math.PI/180)<1e-8)
      previous=a
    }
    assert.equal(previous,0)
  }
})

test('foot height follows the actual paving and camera grade remains bounded',()=>{
  const game=new Sim(1402)
  for(let i=0;i<20000;i++){
    game.s=i/10
    const a=Math.floor(game.s/3)*3
    const surface=ground(game)
    const expected=game.height(a)+(game.height(a+3)-game.height(a))*(game.s-a)/3
    assert.ok(Math.abs(game.height(game.s)+surface.offset-expected)<1e-7)
    assert.ok(Math.abs(viewGrade(game))<=.6)
  }
})

test('cave and volcano light changes blend on both sides of the boundary',()=>{
  for(const sector of ['cave','volcano','mine','rapids'] as const){
    let previous=1
    for(let i=350;i<=580;i++){
      const scene=atmosphere({s:i/10,loopStart:Infinity,biome:s=>s<48?'jungle':sector})
      assert.ok(scene.daylight<=previous&&previous-scene.daylight<.008)
      previous=scene.daylight
    }
    assert.equal(previous,0)
  }
})

test('only a second jump arms the longer recovery and restart clears it',()=>{
  const sim=new Sim()
  sim.input('up');sim.update(.9)
  assert.equal(sim.lastDoubleLanding,-Infinity)
  sim.input('up');sim.update(.35);sim.input('up');sim.update(.9)
  assert.ok(sim.time-sim.lastDoubleLanding<.05)
  sim.reset()
  assert.equal(sim.lastDoubleLanding,-Infinity)
})

test('the first cavern keeps its roof above the approach and the downhill road',async()=>{
  const {populate}=await import('../src/render/layout')
  const {Track}=await import('../src/render/track')
  const game=new Sim(1402)
  let roofs=0
  populate(48,game,new Track(game),{
    begin(){},end(){},slope(){},
    put(id,s,x=0,y=0,yaw=0,w=1,h=w){
      if(id!=='rock'||x!==0||game.biome(s)!=='cave')return
      roofs++
      for(let d=-18;d<=18;d+=3){
        assert.ok(game.height(s)+y-h*1.15>game.height(s+d)+6)
      }
    }
  },1,[])
  assert.ok(roofs>=5)
})
