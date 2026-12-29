import test from 'node:test'
import assert from 'node:assert/strict'
import {Dispatch} from '../src/firenze/course'
import {Chase} from '../src/firenze/chase'

test('Firenze follows a dodge and absorbs a double jump once, including on slow frames',()=>{
 for(const fps of [20,30,60,120]){
   const g=new Dispatch(),camera=new Chase()
   camera.update(g,0)
   g.input('right');g.input('up')
   let peak=0,hits=0
   for(let i=0;i<fps*2;i++){
     if(i===fps*.4)g.input('up')
     g.update(1/fps);camera.update(g,1/fps)
     if(camera.age===0)hits++
     peak=Math.max(peak,camera.impact)
     assert.ok(Math.abs(camera.bank)<=1&&camera.lane<=g.x)
   }
   assert.equal(hits,1)
   assert.ok(peak>.8&&camera.impact===0&&camera.lift<.001)
   camera.update(new Dispatch(),0)
   assert.equal(camera.lane,0);assert.equal(camera.bank,0)
 }
})

test('A delivery preserves the current jump, camera smoothing and last heart',()=>{
 const g=new Dispatch(),camera=new Chase()
 g.s=4998;g.hearts=1
 camera.update(g,0)
 g.input('up')
 for(let i=0;i<12;i++){
   g.update(1/60)
   camera.update(g,1/60)
 }
 assert.equal(g.deliveries,1)
 assert.equal(g.hearts,1)
 assert.ok(g.y>1&&camera.lift>0&&camera.lift<g.y)
 assert.ok(g.distance>5000&&g.score>=30000)
})
