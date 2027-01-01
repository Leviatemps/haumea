import test from 'node:test'
import assert from 'node:assert/strict'
import {Run,lane,skateJump,skateLength} from '../src/shanghai/course'

test('Shanghai · le skate commence au premier contact au sol, même en double saut',()=>{
 for(const twice of [false,true])for(const side of [-1,0,1]){
   const g=new Run(0,skateJump-6)
   if(side)g.move(side<0?'left':'right')
   g.move('up')
   g.update(.42)
   assert.ok(g.boardPending&&!g.skating&&g.y>0)
   if(twice)g.move('up')
   for(let i=0;i<120&&g.y>0;i++){
     assert.equal(g.boardStart,null)
     g.update(1/120)
   }
   assert.ok(!g.boardPending&&g.skating)
   assert.equal(g.boardRemaining,150)
   assert.ok(g.boardStart!>skateJump+(twice?9:3))
   assert.ok(g.boardMetres>=0&&g.boardMetres<g.speed/120)
   assert.equal(g.hearts,3)
 }
})

test('Shanghai · les huit variantes donnent exactement 150 m, puis la course reprend',()=>{
 assert.equal(skateLength,150)
 for(let seed=0;seed<8;seed++)for(const fps of [15,30,60,120]){
   const g=new Run(seed,skateJump-20)
   let started=false,finished=false
   for(let i=0;i<fps*16&&g.distance<680&&!g.done;i++){
     if(g.promptNow)g.move(g.next!.kind==='beam'?'down':'up')
     if(g.cue==='↔  Esquive'&&Math.abs(g.x-g.lane*lane)<.1)g.move(g.guidance.startsWith('→')?'right':'left')
     g.update(1/fps)
     if(g.skating){
       assert.ok(!finished)
       started=true
       assert.ok(g.distance-g.boardStart!<150)
       assert.equal(g.boardRemaining,Math.ceil(150-(g.distance-g.boardStart!)))
     }else if(started&&!finished){
       assert.ok(g.boardMetres>=150&&g.boardMetres<150+g.speed/fps)
       assert.equal(g.boardRemaining,0)
       finished=true
     }
   }
   assert.ok(finished&&g.distance>=680&&!g.skating)
   assert.equal(g.hearts,3,seed+' / '+fps+' Hz · '+g.hit)
 }
})

test('Shanghai · un chantier manqué ou un autre chantier ne donne pas de planche',()=>{
 const g=new Run(0,skateJump-5)
 g.update(.5)
 assert.equal(g.hearts,2)
 g.move('up');g.update(.8)
 assert.equal(g.boardStart,null)
 assert.ok(!g.boardPending&&!g.skating)
 const other=new Run(0,647-6)
 other.move('up');other.update(.8)
 assert.equal(other.hearts,3)
 assert.equal(other.boardStart,null)
})
