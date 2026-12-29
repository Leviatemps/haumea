import test from 'node:test'
import assert from 'node:assert/strict'
import {Sim} from '../src/sim'
import {loopLength} from '../src/render/loop'
import {exitView,turnPreview} from '../src/render/motion'

test('late tap after a double jump launches only after touching down',()=>{
 const g=new Sim()
 g.input('up');g.update(.2);g.input('up');g.update(.83);g.drain()
 g.input('up')
 assert.equal(g.drain().length,0)
 g.update(.08)
 assert.deepEqual(g.drain().filter(e=>e.type!=='pickup').map(e=>e.type),['land','jump'])
 assert.ok(g.y>0)
})
test('jump at the start of a slide survives until the pose unlocks',()=>{
 const g=new Sim()
 g.input('down');g.input('up');g.update(.12)
 assert.equal(g.y,0)
 g.update(.1)
 assert.ok(g.y>0)
})
test('exit framing eases back to neutral and turn preview is symmetric',()=>{
 assert.equal(exitView(-Infinity),0)
 assert.equal(exitView(loopLength),1)
 assert.equal(exitView(loopLength+20),0)
 for(let s=-18;s<22;s+=.1){
   const d=s+loopLength
   assert.ok(Math.abs(exitView(d)-exitView(d+.1))<.012)
 }
 assert.ok(turnPreview(0,.3)>0)
 assert.equal(turnPreview(.1,.3),-turnPreview(-.1,-.3))
 assert.ok(turnPreview(1,2)<=.54)
})
test('a jump requested by the shore waits for dry ground',()=>{
 const g=new Sim(1403)
 g.s=911
 g.update(.01)
 assert.ok(g.gliding)
 g.input('up')
 g.update(.01)
 assert.equal(g.y,0)
 g.update(.13)
 assert.ok(!g.gliding&&g.y>0)
})
test('stride follows a diagonal step without accelerating the course',()=>{
 const g=new Sim(),straight=new Sim()
 g.input('right')
 g.update(.05);straight.update(.05)
 assert.ok(g.strideSpeed>g.speed&&g.strideSpeed<=g.speed+4)
 assert.equal(g.s,straight.s)
 g.update(.5)
 assert.ok(g.strideSpeed-g.speed<.001)
})
