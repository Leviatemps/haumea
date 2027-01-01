import {cruise} from '../src/shanghai/avenue'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Run,forks,branchX,lane,routeCount,route,touches,cycleTravel} from '../src/shanghai/course'
import {Dialogue,takes} from '../src/shanghai/voices'
import {location,residents} from '../src/shanghai/residents'
import {garage} from '../src/shanghai/shops'

test('Shanghai · six itinéraires et bonus sans choc sur les 32 variantes',()=>{
 for(let seed=0;seed<routeCount;seed++)for(const [i,f] of forks.entries())for(const dir of [-1,1]){
   const g=new Run(seed,f.start)
   assert.ok(g.choiceHint.includes(f.left)&&g.choiceHint.includes(f.right))
   g.move(dir===-1?'left':'right')
   assert.equal(g.branchName,dir<0?f.left:f.right)
   assert.equal(g.next?.alternate===true,dir!==f.side)
   let cue='',delay=0,acted=false
   for(let j=0;j<800&&g.distance<f.merge;j++){
     const dt=[1/30,.05,.024,1/15,1/55][j%5]
     if(g.guidance!==cue){cue=g.guidance;delay=0;acted=false}
     if(delay>=.235&&!acted){
       acted=true
       if(cue==='↓  Glisse !')g.move('down')
       if(cue==='↑  Saute !')g.move('up')
       if(g.cue==='↔  Esquive')g.move(cue.startsWith('→')?'right':'left')
     }
     delay+=dt;g.update(dt)
     assert.equal(g.hearts,3,[seed,i,dir,g.hit,g.distance].join(' · '))
     assert.equal(g.choices[i],dir)
   }
   assert.equal(g.routeBonus,f.reward[dir<0?0:1])
   assert.ok(g.coins>1)
   for(const x of [-lane,0,lane]){
     assert.equal(branchX(f.merge,x,false),branchX(f.merge,x,true))
     assert.ok(Math.abs(branchX(f.merge-.01,x,false)-branchX(f.merge,x,false))<.001)
   }
 }
})
test('Shanghai · sortie du garage, freinage et hayon',()=>{
 const o=route(10).find(a=>a.scene==='garage')!
 assert.equal(o.s,garage.s)
 for(const x of [-lane,0,lane])assert.equal(touches(o,o.s,x,10),x===lane)
 assert.ok(cycleTravel(-20)-cycleTravel(-21)>cycleTravel(-4)-cycleTravel(-5))
 for(const slide of [true,false]){
   const g=new Run(10,640)
   assert.equal(g.next?.scene,'tailgate')
   if(slide)g.move('down')
   g.update(.5)
   assert.equal(g.hearts,slide?3:2)
   assert.equal(g.bump,undefined)
 }
})
test('Shanghai · choc sur une personne, voix unique et priorité sur la conversation',()=>{
 for(let seed=0;seed<8;seed++){
   const g=new Run(seed,25),d=new Dialogue()
   const people=residents(seed,g.obstacles)
   const pair=people.find(a=>a.voicePair)!
   assert.ok(pair)
   g.conversation={s:25,x:-2,meeting:pair.meeting}
   const chat=d.sample(g,0)!
   assert.equal(chat.length,2)
   assert.equal(chat[1].take-chat[0].take,6)
   assert.ok(chat[1].delay>1.6)
   assert.equal(d.sample(g,.2),undefined)
   while(!g.bump&&g.distance<47)g.update(.04)
   assert.ok(g.bump)
   const b=g.bump
   const actor=people.find(a=>a.encounter?.hazard===b.hazard&&a.encounter.index===b.index)!
   b.female=actor.female
   const voice=d.sample(g,1)!
   assert.equal(voice.length,1)
   assert.equal(voice[0].take>=6,b.female)
   assert.match(takes[voice[0].take],/瞎|混蛋|看着|有病|笨蛋|小心/)
   assert.equal(d.sample(g,1.1),undefined)
   const clear=new Run(seed,25)
   clear.move('left');clear.update(1.7)
   assert.equal(clear.hearts,3)
   assert.equal(clear.bump,undefined)
 }
})
test('Shanghai · couples synchronisés et silence pendant les annonces',()=>{
 const people=residents(0,route(0))
 const i=people.findIndex(a=>a.activity==='couple')
 assert.ok(i>=0)
 for(const delta of [-32,-8,0,6]){
   const t=people[i].s+delta,a=location(people[i],t),b=location(people[i+1],t)
   assert.equal(a.station,b.station)
   assert.ok(Math.abs(Math.abs(a.side-b.side)-.79)<.001)
 }
 const g=new Run(0,719)
 g.conversation={s:g.distance,x:1,meeting:742}
 assert.equal(new Dialogue().sample(g,1),undefined)
})

test('Shanghai · annonce anticipée et vitesse de croisière sur les trois embranchements',()=>{
 for(const f of forks){
   const g=new Run(0,f.end-2.49*cruise(f.end))
   assert.ok(g.forkPreview.includes(f.left)&&g.forkPreview.includes(f.right))
   for(let s=f.start-3;s<=f.end+10;s+=.25){
     g.distance=s
     assert.equal(g.speed,cruise(s))
   }
 }
})
test('Shanghai · le choix anticipé après une esquive reste indépendant du taxi',()=>{
 for(const seed of [0,1]){
   const g=new Run(seed,352),side=-g.next!.lane
   g.move(side===1?'right':'left')
   g.update(.31)
   assert.equal(g.choices[0],0)
   assert.equal(g.deciding,forks[0])
   g.move(side===1?'left':'right')
   assert.equal(g.lane,side)
   while(g.distance<375)g.update(.032)
   assert.equal(g.hearts,3)
   assert.equal(g.choices[0],-side)
 }
})
