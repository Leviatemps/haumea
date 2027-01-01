import test from 'node:test'
import assert from 'node:assert/strict'
import {Run,approach,entry,lane,partySize,reversing,route,safeLane,touches,walker} from '../src/shanghai/course'
import {residents,location} from '../src/shanghai/residents'

test('Shanghai · les acteurs de rue et les points de contact avancent ensemble',()=>{
 for(let seed=0;seed<8;seed++){
   const events=route(seed)
   const actors=residents(seed,events).filter(a=>a.encounter)
   for(const o of events.filter(o=>o.kind==='group'||o.kind==='crowd')){
     const people=actors.filter(a=>a.encounter?.hazard===o)
     assert.equal(people.length,partySize(o,seed))
     for(const [i,p] of people.entries()){
       for(let s=o.s-12;s<o.s+3;s+=.2){
         const q=location(p,s,seed),w=walker(o,s,i)
         assert.equal(q.station,w.z)
         assert.equal(q.side,w.x)
       }
     }
   }
 }
})

test('Shanghai · freinage continu, aucune collision à distance ou sur les deux voies libres',()=>{
 for(let seed=0;seed<8;seed++){
   for(const o of route(seed).filter(o=>o.kind==='car'||o.kind==='group')){
     for(const dir of [-1,0,1]){
       const g=new Run(seed,o.s-15)
       if(dir)g.move(dir===1?'right':'left')
       g.update(.45)
       assert.equal(g.guidance!=='',dir===o.lane)
       assert.ok(!touches(o,g.distance,g.x,seed))
       while(g.distance<o.s+4)g.update(1/30)
       assert.equal(g.hearts,dir===o.lane?2:3)
     }
     if(o.kind==='car'&&o.scene!=='door'){
       let last=Infinity
       for(let s=o.s-50;s<=o.s+4;s+=.25){
         const car=reversing(o,s,seed)
         assert.ok(car.z<=last)
         last=car.z
         if(s>=o.s-11)assert.equal(car.z,0)
         if(s<=o.s-approach(o))assert.ok(!touches(o,s,o.lane*lane,seed))
       }
       // Moving into the car just behind the front of the collision
       // volume must still count, moving in after it clears must not.
       for(const late of [false,true]){
         const g=new Run(seed,o.s-10)
         g.move(o.lane>=0?'left':'right')
         while(g.distance<o.s+(late?3:-1))g.update(1/60)
         for(let j=0;j<=Math.abs(o.lane);j++)g.move(o.lane>=0?'right':'left')
         g.update(.52)
         assert.equal(g.hearts,late?3:2)
       }
     }
   }
 }
})

test('Shanghai · un saut simple franchit chaque chantier sur les trois voies',()=>{
 for(let seed=0;seed<8;seed++){
   for(const o of route(seed).filter(o=>o.kind==='trench')){
     for(const dir of [-1,0,1])for(const delay of [-1,.03,.18,.31]){
       const g=new Run(seed,o.s-13)
       if(dir)g.move(dir>0?'right':'left')
       while(!g.promptNow&&g.distance<o.s)g.update(1/30)
       assert.equal(g.guidance,'↑  Saute !')
       if(delay>=0){g.update(delay);g.move('up')}
       while(g.distance<o.s+2)g.update(1/30)
       assert.equal(g.hearts,delay<0?2:3)
     }
   }
 }
})

test('Shanghai · suivre les indications visibles suffit sur les huit variantes de rue',()=>{
 const layouts=new Set()
 for(let seed=0;seed<8;seed++)for(const fps of [15,30,60,120]){
   const g=new Run(seed)
   layouts.add(JSON.stringify(g.obstacles.filter(o=>o.s<entry)))
   let cue='',delay=0
   for(let frame=0;frame<fps*98&&!g.elevator&&!g.done;frame++){
     if(cue!==g.guidance){cue=g.guidance;delay=0}
     if(delay>=.20){
       if(cue==='↑  Saute !')g.move('up')
       if(cue==='↓  Glisse !')g.move('down')
       if(g.cue==='↔  Esquive'){
         const target=safeLane(g.next!,seed)
         assert.ok(cue.startsWith(target>g.lane?'→':'←'))
         g.move(cue.startsWith('→')?'right':'left')
         delay=0
       }
     }
     delay+=1/fps
     g.update(1/fps)
     assert.equal(g.hearts,3,seed+' / '+fps+' Hz · '+g.hit+' à '+g.distance)
   }
   assert.ok(g.elevator)
 }
 assert.equal(layouts.size,8)
})

test('Shanghai · deux slaloms, une seule voie praticable indiquée par les pièces',()=>{
 for(let seed=0;seed<8;seed++){
   const run=new Run(seed)
   const waves=run.obstacles.filter(o=>o.kind==='crowd')
   assert.deepEqual(waves.map(o=>o.s),[223,247,388,410,431])
   assert.deepEqual(waves.map(o=>partySize(o,seed)),[2,3,3,4,3])
   const gaps=waves.map(o=>safeLane(o,seed))
   assert.equal(Math.abs(gaps[1]-gaps[0]),1)
   assert.equal(Math.abs(gaps[3]),0)
   assert.equal(Math.abs(gaps[2]-gaps[4]),2)
   for(const o of waves){
     const gap=safeLane(o,seed)
     const trail=run.tokens.filter(t=>t.s>=o.s-16&&t.s<o.s)
     assert.equal(trail.length,5)
     assert.ok(trail.every(t=>t.x===gap*lane))
     for(const side of [-1,0,1]){
       for(const fps of [15,60]){
         const g=new Run(seed,o.s-13)
         if(side)g.move(side===1?'right':'left')
         while(g.distance<o.s+2)g.update(1/fps)
         assert.equal(g.hearts,side===gap?3:2,seed+' / '+o.s+' / '+side)
       }
     }
     for(let s=o.s-2;s<o.s+2;s+=.02){
       for(const dx of [-.47,0,.47])assert.ok(!touches(o,s,gap*lane+dx,seed))
     }
   }
 }
})
