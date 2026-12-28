import test from 'node:test'
import assert from 'node:assert/strict'
import {mobileRate,MobileCadence,HdPacing} from '../src/render/pacing'
import {fluidPreset} from '../src/config'
test('mobile adaptation notices clusters of stalls despite a high average',()=>{
 assert.equal(mobileRate(85,1),85)
 assert.equal(mobileRate(85,2),48)
 assert.equal(mobileRate(85,4),35)
 assert.equal(mobileRate(24,10),24)
})
test('fluid preset leaves audio, controls and saved records untouched',()=>{
 const next={music:42,pad:true,best:555,...fluidPreset}
 assert.deepEqual([next.music,next.pad,next.best,next.auto,next.shadows],[42,true,555,true,false])
})

test('HD sheds effects before pixels and restores resolution first',()=>{
 const hd=new HdPacing()
 hd.sample(25)
 assert.equal(hd.level,1)
 assert.equal(hd.scale,1)
 for(let i=0;i<20;i++)hd.sample(32)
 assert.equal(hd.scale,.9)
 for(let i=0;i<24;i++)hd.sample(60)
 assert.equal(hd.scale,1)
 assert.equal(hd.level,1)
 for(let i=0;i<12;i++)hd.sample(60)
 assert.equal(hd.level,0)
})

test('mobile pacing leaves steady 60, 90 and 120 Hz alone, including after a single stall',()=>{
  for(const hz of [60,90,120]){
    const cadence=new MobileCadence()
    for(let i=0;i<240;i++)assert.equal(cadence.defer(i===14?.05:1/hz),false)
  }
})
test('an uneven 120 Hz run settles on pairs of refreshes without losing game time',()=>{
  const cadence=new MobileCadence()
  for(let i=0;i<30;i++)assert.equal(cadence.defer((1+i%2)/120),false)
  let elapsed=0,frames=0,dt=0
  for(let i=0;i<120;i++){
    dt+=1/120
    if(cadence.defer(dt))continue
    elapsed+=dt
    dt=0
    frames++
  }
  assert.equal(frames,60)
  assert.ok(Math.abs(elapsed-1)<1e-8)
  for(const hz of [60,90])assert.equal(cadence.defer(1/hz),false)
  cadence.reset()
  assert.equal(cadence.defer(1/120),false)
})
