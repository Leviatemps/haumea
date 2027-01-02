import test from 'node:test'
import assert from 'node:assert/strict'
import {Run,spans} from '../src/shanghai/course'
import {swingMotion} from '../src/shanghai/swing'

test('Shanghai · impulsion, tension du filin, lâcher et amorti sur les quatre grues',()=>{
 for(const a of spans){
   const g=new Run(0,a.start-6)
   const to=(u:number)=>{while(g.distance<a.start+u*(a.end-a.start))g.update(1/240)}
   g.grip(true)
   to(.02)
   assert.ok(g.vy>5)
   assert.ok(swingMotion(g)!.cast>0&&swingMotion(g)!.cast<1)
   to(.11)
   assert.ok(g.y>1.17)
   assert.equal(swingMotion(g)!.side,a.side)
   to(.51)
   assert.ok(g.y< -3.6)
   assert.equal(swingMotion(g)!.tension,1)
   to(.58)
   g.grip(false)
   const atRelease=g.y
   g.update(.08)
   assert.ok(g.y>atRelease&&swingMotion(g)!.retract>0)
   g.update(.16)
   assert.ok(swingMotion(g)!.gather>.9)
   to(.9)
   assert.ok(g.y>1.4)
   to(1)
   assert.ok(g.vy<0&&g.y>=1)
   while(g.y>0)g.update(.005)
   g.update(.078)
   assert.ok(swingMotion(g)!.flex>.9)
   g.update(.45)
   assert.equal(swingMotion(g)?.weight??0,0)
   assert.equal(g.hearts,3)
 }
})

test('Shanghai · continuité du saut manuel et des lâchers tardifs, même à faible cadence',()=>{
 for(const a of spans)for(const when of [.49,.62,.85,.995,1]){
   const g=new Run(0,a.start-3)
   g.move('up')
   g.grip(true)
   while(g.distance<a.end+8){
     if(g.holding&&g.window>=when)g.grip(false)
     const before=g.y
     const step=when===.995?1/120:1/25
     g.update(step)
     assert.ok(Math.abs(g.y-before)<step*21)
     assert.ok(g.y>=0||g.flying)
   }
   assert.equal(g.hearts,3)
   assert.equal(g.y,0)
 }
})
