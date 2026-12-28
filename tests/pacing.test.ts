import test from 'node:test'
import assert from 'node:assert/strict'
import {mobileRate} from '../src/render/pacing'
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
