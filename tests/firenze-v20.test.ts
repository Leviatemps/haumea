import test from 'node:test'
import assert from 'node:assert/strict'
import {Dispatch,center,forks} from '../src/firenze/course'
import {Chase} from '../src/firenze/chase'

for(const fps of [15,60])test('Firenze — raccord des six fourches à '+fps+' images/s',()=>{
 for(const f of forks)for(const side of [-1,0,1]){
   const g=new Dispatch(53),chase=new Chase()
   g.s=f.at-12
   chase.update(g,0)
   if(side)g.input(side<0?'left':'right')
   while(g.s<f.at+29){
     const x=g.x+center(g.s,g.branch)-center(g.s),heading=chase.heading
     g.update(1/fps)
     chase.update(g,1/fps)
     const delta=g.x+center(g.s,g.branch)-center(g.s)-x
     assert.ok(Math.abs(delta)*fps<8)
     assert.ok(delta*(side||-1)>-.001)
     assert.ok(Math.abs(chase.heading-heading)*fps<5)
   }
   assert.equal(g.branch,side||-1)
   assert.ok(Math.abs(g.x)<.001)
   assert.ok(Math.abs(chase.road(g.s)-center(g.s,g.branch))<.001)
 }
})

test('Firenze — un changement de côté tardif conserve son élan après la séparation',()=>{
 for(const f of forks){
   const g=new Dispatch(53)
   g.s=f.at-14
   g.input('left')
   while(g.s<f.at-g.speed*.11)g.update(1/120)
   g.input('right')
   while(g.s<f.at)g.update(1/120)
   const x=g.x
   g.update(1/60)
   assert.ok(g.x>x&&g.x-x<.26)
   assert.equal(g.branch,1)
   while(g.s<f.at+29)g.update(1/30)
   assert.ok(Math.abs(g.x)<.001)
 }
})
