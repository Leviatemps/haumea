import test from 'node:test'
import assert from 'node:assert/strict'
import {Run,route,safeLane,touches,lane,entry,skateLength,doorPose,walker,partySize,ladder,cartX,finish,approach} from '../src/shanghai/course'
import {pace} from '../src/shanghai/avenue'
import {location,residents} from '../src/shanghai/residents'
import {acting} from '../src/shanghai/acting'
import {riding} from '../src/shanghai/mobility'

test('Shanghai · obstacles annoncés, camion, portière et roue libre sur les deux côtés',()=>{
 const seen=new Set()
 for(let seed=0;seed<8;seed++){
   const events=route(seed)
   const scenes=events.map(o=>o.scene)
   for(const name of ['door','lorry','shutter','cycle','bus','metro','split','jog','trolley'])assert.ok(scenes.includes(name as typeof scenes[number]))
   for(const o of events){
     if(!o.scene)continue
     seen.add(o.scene)
     if(o.scene==='door'){
       assert.equal(doorPose(o,o.s-28).angle,0)
       assert.ok(doorPose(o,o.s-16).angle>.38)
       assert.equal(doorPose(o,o.s-9).angle,doorPose(o,o.s).angle)
       const mid=doorPose(o,o.s)
       assert.ok(touches(o,o.s+mid.z,mid.x,seed))
       assert.ok(!touches(o,o.s+.65,mid.x,seed))
     }
     if(o.kind==='cycle'){
       const far=riding(o,o.s-18),near=riding(o,o.s-5)
       assert.ok(near.z>far.z&&near.z-(o.s-5)<far.z-(o.s-18))
       assert.equal(riding(o,o.s).z,o.s)
     }
     if(o.scene==='trolley'){
       assert.ok(Math.abs(cartX(o,o.s-29,seed))>3)
       assert.ok(Math.abs(cartX(o,o.s,seed))<.2)
     }
     if(!['door','lorry','cycle','trolley','crossing'].includes(o.scene))continue
     for(const side of [-1,0,1]){
       let hit=false
       for(let s=o.s-approach(o);s<o.s+approach(o);s+=.01)hit ||= touches(o,s,side*lane,seed)
       assert.equal(hit,o.lane===side,o.scene+' '+seed+' '+side)
     }
   }
 }
 for(const name of ['robot','awning','produce','irrigation','louvre'])assert.ok(seen.has(name))
 assert.equal(seen.size,20)
})

test('Shanghai · positions des mains, dépassement du joggeur et réaction aux frôlements',()=>{
 for(let seed=0;seed<8;seed++){
   const people=residents(seed,route(seed))
   const runner=people.find(a=>a.role==='jogger')!
   assert.ok(runner&&runner.speed>3)
   const at=runner.meeting
   assert.ok(location(runner,at-8,seed).station<location(runner,at,seed).station)
   const v=location(runner,at,seed)
   const near=acting(runner,v,v.station-at,1,v.side+.7),far=acting(runner,v,v.station-at,1,v.side+3)
   assert.ok(near.startle>.9&&far.startle===0)
   const photo=people.find(a=>a.activity==='photo')!
   assert.equal(location(photo,photo.s-pace(photo.s),seed).walk,0)
   assert.ok(location(photo,photo.s-pace(photo.s)*3,seed).walk>.6)
   for(const a of people.filter(a=>a.role==='porter')){
     for(const delta of [-32,-8,0,3]){
       const f=ladder(a.meeting+delta,a.meeting)
       assert.ok(Math.abs(location(a,a.meeting+delta,seed).station-.255-f.z)<1e-8)
     }
   }
   for(const o of route(seed).filter(o=>o.kind==='crowd')){
     for(let i=0;i<partySize(o,seed);i++){
       const w=walker(o,o.s,i)
       assert.ok(Math.abs(w.x-lane*safeLane(o,seed))>1.16)
     }
   }
 }
})

test('Shanghai · 4 000 m sans choc, une seule action par geste, cadence mobile irrégulière',()=>{
 for(let seed=0;seed<8;seed++){
   const g=new Run(seed)
   let signal='',delay=0,acted=false,mounted=false
   for(let frame=0;frame<8600&&!g.done;frame++){
     const dt=[1/30,1/60,.048,.033,.055,1/60][frame%6]
     const cue=g.guidance
     if(cue!==signal){acted=false;signal=cue;delay=0}
     if(delay>=.238&&!acted){
       acted=true
       if(cue==='Accroche')g.grip(true)
       if(cue==='Relâche')g.grip(false)
       if(cue==='↑  Saute !'||cue==='↑  Encore !')g.move('up')
       if(cue==='↓  Glisse !')g.move('down')
       if(g.cue==='↔  Esquive'){
         g.move(cue.startsWith('→')?'right':'left')
         if(g.next!.kind==='crowd'&&g.cue==='↔  Esquive'){delay=0;acted=false}
       }
     }
     delay+=dt;g.update(dt)
     mounted ||= g.skating
     assert.equal(g.hearts,3,seed+' · '+g.hit+' à '+g.distance)
   }
   assert.ok(mounted&&g.boardRelease&&g.boardStart!+skateLength<entry)
   assert.equal(g.distance,finish)
 }
})
