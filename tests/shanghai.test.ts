import {pace} from '../src/shanghai/avenue'
import {aircraft,bund,duration,river} from '../src/shanghai/transfer'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Run,along,entry,exit,finish,floor,height,liftDuration,safeLane,ramps,spans} from '../src/shanghai/course'

test('Shanghai · arrêt dans la cabine, 64 m verticaux et ouverture avant le départ',()=>{
 const g=new Run(0,entry-10)
 while(!g.elevator)g.update(.03)
 assert.equal(g.distance,entry)
 assert.equal(g.speed,0)
 g.move('up');g.move('left');g.move('down')
 assert.equal(g.jumps+g.lane+g.slide,0)
 g.update(liftDuration/2)
 assert.ok(Math.abs(floor(g.distance)-height/2)<.5)
 assert.equal(along(g.distance),entry)
 assert.equal(g.door,0)
 g.update(liftDuration/2-.2)
 assert.equal(g.door,1)
 g.update(.21)
 assert.ok(g.distance>=exit&&g.distance<exit+.3)
 assert.equal(floor(g.distance),height)
 assert.equal(along(bund)+height,bund)
})

test('Shanghai · deux sauts maximum et glissade au sol',()=>{
 const g=new Run()
 g.move('up');g.move('up')
 assert.equal(g.jumps,1)
 g.update(.31);g.move('up');g.update(.23)
 const v=g.vy
 g.move('up')
 assert.equal(g.vy,v)
 assert.ok(g.y>1.8)
 g.move('down');g.update(.25);g.move('down')
 assert.equal(g.y,0)
 assert.ok(g.slide>0)
})

test('Shanghai · esquive murale sur les deux côtés puis retour au sol',()=>{
 for(const a of ramps){
   const g=new Run(0,a.start-4)
   g.move(a.side===1?'right':'left')
   while(g.distance<a.start)g.update(.02)
   g.move('up');g.update(.3)
   assert.equal(g.wall,a.side)
   while(g.distance<a.end+5)g.update(.03)
   assert.equal(g.wall,0)
   assert.equal(g.y,0)
   assert.equal(g.hearts,3)
 }
})

test('Shanghai · lâcher précis, tardif, prématuré, assisté et absence de filin',()=>{
 for(const span of spans)for(const when of [0,.28,.59,.78,.92,.99,1]){
   const g=new Run(0,span.start-15)
   if(when)g.grip(true)
   while(g.distance<span.end){
     if(g.holding&&g.window>=when)g.grip(false)
     g.update(.016)
     assert.ok(Number.isFinite(g.y)&&g.y>=-8)
   }
   assert.equal(g.hearts,when>=.48?3:2)
   assert.equal(g.bonus,when>=.55&&when<.94?250:0)
   assert.equal(g.attached,false)
   assert.ok(g.next!.s>span.end)
   assert.ok(g.y>=0)
   g.update(.68)
   assert.equal(g.y,0)
 }
})

test('Shanghai · une chute dans un intervalle ne coûte qu’un seul cœur',()=>{
 const g=new Run(0,exit+304)
 g.update(.9)
 assert.equal(g.hearts,2)
 assert.equal(g.hit,'Vide')
 assert.ok(g.next!.s>exit+314)
})

test('Shanghai · la course s’arrête au troisième choc, jamais après',()=>{
 // On layout zero the idle runner hits the scaffold, group and trench.
 const g=new Run(0)
 for(const [s,hearts] of [[25,2],[46,1],[100,0]]){
   while(!g.done&&g.distance<s)g.update(.05)
   assert.equal(g.hearts,hearts)
 }
 const s=g.distance
 assert.ok(g.done&&Math.abs(s-92)<1)
 g.update(2);g.move('up');g.grip(true)
 assert.equal(g.distance,s)
 assert.equal(g.holding,false)
})

test('Shanghai · 4,5 km et trois cœurs en suivant les signaux sur les deux tracés à 15, 30, 60 et 120 Hz',()=>{
 for(const seed of [0,1])for(const fps of [15,30,60,120]){
   const g=new Run(seed)
   let cue='',delay=0
   for(let frame=0;!g.done&&frame<fps*310;frame++){
     const n=g.next
     if(cue!==g.cue){cue=g.cue;delay=0}
     if(delay>=.15){
       if(cue==='Accroche')g.grip(true)
       if(cue==='Relâche')g.grip(false)
       if(cue==='↑  Saute !'||cue==='↑  Encore !')g.move('up')
       if(cue==='↓  Glisse !')g.move('down')
       if(n&&cue==='↔  Esquive'&&g.lane!==safeLane(n,seed)){
         g.move(g.lane>safeLane(n,seed)?'left':'right'); delay=0
       }
     }
     delay+=1/fps
     g.update(1/fps)
     assert.equal(g.hearts,3,seed+' / '+fps+' Hz · '+g.hit+' à '+g.distance)
   }
   assert.equal(g.distance,finish)
   assert.equal(g.bonus,1000)
   assert.equal(g.cursor,g.obstacles.length)
   assert.ok(g.coins>10)
 }
})

test('Shanghai · allure progressive de 48 à 96 km/h, freinage dans les quatre virages',()=>{
 for(const [s,kmh] of [[0,48],[250,54],[500,61],[700,68],[entry,68],[exit,68],[1500,74],[2000,82],[3000,90],[3200,91],[3450,92],[4000,94],[finish,96]]){
   assert.ok(Math.abs(pace(s)*3.6-kmh)<1e-8)
 }
 for(let s=1;s<=finish;s++){
   assert.ok(pace(s)>=pace(s-1)&&pace(s)-pace(s-1)<.01)
 }
 for(const s of [128,322,456,600]){
   assert.ok(Math.abs(new Run(0,s).speed/pace(s)-.77)<1e-8)
 }
})

test('Shanghai · la cabine ne bouge que portes fermées, les épaules dégagent le seuil avant les écarts',()=>{
 for(const fps of [15,30,60,120]){
   const g=new Run(0,entry-19)
   g.move('right')
   while(!g.elevator)g.update(1/fps)
   assert.equal(g.x,0)
   while(g.elevator){
     if(g.speed>0)assert.equal(g.door+g.rearDoor,0)
     g.update(1/fps)
   }
   assert.equal(g.door,1)
   while(g.distance<exit+3.8){
     g.move('right');g.move('up')
     assert.equal(g.lane,0);assert.equal(g.jumps,0)
     g.update(1/fps)
   }
   g.move('left');g.move('up')
   assert.equal(g.lane,-1);assert.equal(g.jumps,1)
 }
})

test('Shanghai · vol au Bund, portes fermées en altitude et reprise sur la même piste après saut de la scène',()=>{
 for(const skip of [false,true]){
   const g=new Run(0,bund-10)
   g.hearts=2;g.coins=12;g.bonus=250
   g.update(1.6)
   assert.ok(g.airborne&&!g.done)
   const score=g.score
   g.move('up');g.move('left');g.grip(true)
   assert.equal(g.lane+g.jumps+Number(g.holding),0)
   if(skip)g.skipFlight()
   else while(g.airborne){
     const f=aircraft(g.transfer)
     if(f.altitude>0)assert.equal(f.door,0)
     assert.equal(g.distance,bund)
     assert.equal(g.score,score)
     g.update(.01)
   }
   assert.equal(g.transfer,duration)
   assert.ok(Math.abs(g.trackZ-(along(bund)+river))<.1)
   g.update(.5)
   assert.ok(g.distance>bund&&!g.done)
   assert.deepEqual([g.hearts,g.coins,g.bonus],[2,12,250])
 }
})
