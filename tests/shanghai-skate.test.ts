import test from 'node:test'
import assert from 'node:assert/strict'
import {Run,lane,skateJump,skateLength} from '../src/shanghai/course'
import {ride} from '../src/shanghai/skateMotion'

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

test('Shanghai · impulsion, pied avant, compression et retour en équilibre',()=>{
 for(const fps of [15,30,60,120])for(const twice of [false,true]){
   const g=new Run(0,skateJump-6)
   assert.ok(ride(g).prepare>.8)
   g.move('up')
   g.update(.35)
   assert.ok(ride(g).weight>0&&ride(g).weight<1)
   g.update(.09)
   if(twice)g.move('up')
   while(!g.skating&&g.distance<523)g.update(1/fps)
   const landing=ride(g)
   assert.ok(landing.on&&landing.visible&&landing.rearLift>0)
   assert.equal(landing.s,g.distance)
   assert.equal(landing.x,g.x)
   g.update(.108)
   assert.equal(ride(g).rearLift,0)
   assert.ok(ride(g).flex>.8)
   g.update(.4)
   assert.equal(ride(g).flex,0)
   assert.deepEqual(ride(g),ride(g))
 }
})

test('Shanghai · reprise sur huit mètres et trajectoire libre de la planche',()=>{
 for(const key of ['up','down','right'] as const){
   const g=new Run(0,651)
   g.boardStart=508
   g.update(.34)
   assert.ok(ride(g).leave>0&&ride(g).step>0)
   if(key!=='right')g.move(key)
   while(!g.boardRelease&&g.distance<659)g.update(1/120)
   assert.equal(g.skating,false)
   assert.ok(ride(g).visible)
   if(key==='right')assert.ok(ride(g).step>.99)
   const exitX=g.boardRelease!.x
   g.move('left');g.update(.26)
   assert.equal(ride(g).weight,0)
   assert.ok(ride(g).x>exitX&&g.x<exitX)
   assert.ok(ride(g).s<g.distance&&ride(g).s>658)
   g.update(1.1)
   assert.equal(ride(g).visible,false)
   assert.equal(ride(g).weight,0)
 }
})

test('Shanghai · le skate manqué reste visible puis le redémarrage remet les appuis à zéro',()=>{
 const g=new Run(0,skateJump-5)
 g.update(.5)
 assert.ok(g.boardMissed&&ride(g).visible&&!g.skating)
 g.update(1)
 assert.equal(ride(g).visible,false)
 const restart=new Run(0,483)
 assert.ok(!restart.boardMissed&&ride(restart).visible)
 assert.equal(ride(restart).weight,0)
})
