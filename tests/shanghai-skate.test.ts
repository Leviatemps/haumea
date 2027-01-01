import test from 'node:test'
import assert from 'node:assert/strict'
import {Run,lane,skateJump,skateLength} from '../src/shanghai/course'
import {pace} from '../src/shanghai/avenue'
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

function mounted(s=575){
 const g=new Run(0,s)
 g.boardStart=508
 return g
}

test('Shanghai · inertie latérale, contre-braquage et retour sans dépassement',()=>{
 for(const fps of [15,30,60,120]){
   const g=mounted()
   g.move('right');g.update(.09)
   assert.ok(g.x>0&&g.x<lane*.6&&g.boardLateral>0&&ride(g).cameraLag<0)
   const x=g.x
   g.move('left');g.update(.008)
   assert.ok(g.x>x)
   for(let i=0;i<fps;i++){
     g.update(1/fps)
     assert.ok(g.x>=0&&g.x<lane)
   }
   assert.ok(g.x<.001)
   assert.ok(ride(g).brake>0)
 }
})

test('Shanghai · ollie immédiat, grand saut maintenu et absorption de la réception',()=>{
 for(const fps of [15,30,60,120]){
   const short=mounted(),high=mounted()
   for(const g of [short,high]){
     g.move('up',true)
     g.update(.09)
     assert.ok(ride(g).pop>.9&&ride(g).pitch>.4)
   }
   short.releaseJump()
   let peak=0,large=0
   for(let i=0;i<fps*.6;i++){
     short.update(1/fps);high.update(1/fps)
     peak=Math.max(peak,short.y);large=Math.max(large,high.y)
   }
   assert.ok(large>peak+.29)
   assert.ok(high.boardBoost>.99)
   high.releaseJump()
   while(high.jumps&&high.distance<600)high.update(1/120)
   high.update(.09)
   assert.ok(ride(high).flex>.8)
   assert.equal(ride(high).flip,0)
 }
})

test('Shanghai · kickflip complet, pieds dégagés et rattrapage avant le sol',()=>{
 for(const drop of [false,true])for(const fps of [15,30,60,120]){
   const g=mounted()
   g.move('up');g.update(.21);g.move('up')
   let angle=0,peak=0
   for(let i=0;i<fps&&g.jumps;i++){
     if(drop&&i/fps>=.18&&g.vy>0)g.move('down')
     g.update(1/fps)
     const r=ride(g)
     assert.ok(r.y>=0)
     if(!g.jumps)break
     assert.ok(r.flip>=angle&&r.flip<=Math.PI*2)
     if(r.flip>2&&r.flip<4.2)assert.ok(r.clearance>.95&&r.y<g.y)
     peak=Math.max(peak,r.clearance)
     angle=r.flip
   }
   assert.equal(angle,Math.PI*2)
   assert.equal(peak,1)
   assert.equal(g.jumps,0)
   assert.equal(ride(g).flip,0)
 }
})

test('Shanghai · caméra et roulage limités à la glisse, courbe puis retour progressif',()=>{
 const g=mounted(584)
 g.update(1.17)
 assert.ok(ride(g).curve>.16)
 assert.ok(g.speed<.82*pace(g.distance)&&ride(g).camera===1)
 const end=mounted(656)
 end.update(.18)
 assert.ok(ride(end).camera>0&&ride(end).camera<1)
 end.update(.5)
 assert.equal(ride(end).camera,0)
 assert.ok(Math.abs(ride(end).cameraLag)<1e-8)
 assert.equal(ride(new Run(0,600)).camera,0)
})

test('Shanghai · le skate franchit les plaques sans saut de hauteur',()=>{
 for(const centre of [560,634]){
   const g=mounted(centre-2)
   let last=ride(g).deckLift
   for(let i=0;i<32;i++){
     g.distance+=.125
     const {deckLift,vibration}=ride(g)
     assert.ok(Math.abs(deckLift-last)<.006)
     assert.ok(Math.abs(vibration)<=.003)
     last=deckLift
   }
 }
})
