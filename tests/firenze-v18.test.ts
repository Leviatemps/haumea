import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Dispatch,makeRoute,laneWidth,type Item} from '../src/firenze/course'
import {festival,festivalCue} from '../src/firenze/festivals'
import {pageant} from '../src/firenze/pageant'
import {steer} from './firenze-pilot'

function artisans(seed=43){
 return makeRoute(0,seed).filter(o=>festival(o.kind)&&o.s>=580&&o.s<904)
}
function approach(items:Item[],lane:number){
 const g=new Dispatch(0)
 g.s=items[0].s-g.speed*.42
 g.items=items;g.lane=lane;g.x=laneWidth*lane
 return g
}

test('Dyers offer two valid actions at the same station, and the cloth keeps its half-heart cost',()=>{
 for(const lane of [-1,0,1])for(const clear of [false,true]){
   const vat=artisans()[0]
   assert.equal(vat.kind,'dyes')
   const g=approach([vat],lane)
   const low=lane===vat.lane
   assert.equal(festivalCue(vat,lane,.5).startsWith('↑'),low)
   if(clear)g.input(low?'up':'down')
   g.update(.58)
   assert.ok(vat.done)
   assert.equal(g.hearts,clear?3:low?2:2.5)
   assert.equal(vat.impactLane,!clear&&!low?lane:undefined)
 }
})

test('The lily requires ground contact in the correct lane and the door only charges one hit',()=>{
 for(const choice of ['walk','miss','jump']){
   const items=artisans().filter(o=>o.kind==='lily'||o.kind==='portal')
   const [plate,door]=items
   assert.equal(door.plate,plate)
   const g=approach(items,choice==='miss'?0:plate.lane)
   if(choice==='jump')g.input('up')
   g.update(.6)
   assert.equal(g.hearts,3)
   assert.equal(!!plate.activated,choice==='walk')
   g.update(1)
   assert.ok(door.done)
   assert.equal(g.hearts,choice==='walk'?3:2)
 }
})

test('A clean jump releases the next cable, even if the courier lands before it',()=>{
 for(const twice of [false,true]){
   const pair=artisans().filter(o=>o.kind==='winch')
   const g=approach(pair,0)
   g.input('up');g.update(.7)
   assert.ok(pair[0].done&&pair[1].done&&g.y>0)
   assert.ok(pair[1].releasedAt!==undefined)
   assert.equal(g.next,undefined)
   if(twice)g.input('up')
   g.update(.8)
   assert.equal(g.hearts,3)
   assert.equal(pair[1].impact,undefined)
 }
})

test('All winches allow a single jump on every lane at low and high speed',()=>{
 for(const lap of [0,2]){
   const items=makeRoute(lap,53)
   for(const first of items.filter(o=>o.kind==='winch'&&!o.second)){
     const second=first.follower!
     assert.ok(items.includes(second)&&second.second)
     for(const lane of [-1,0,1])for(const lead of [0,.12,.43,.68]){
       const tail={...second},head={...first,follower:tail}
       const run=new Dispatch(53)
       run.items=[head,tail]
       run.deliveries=lap;run.s=first.s
       run.s-=run.speed*(lead||.2)
       run.lane=lane;run.x=laneWidth*lane
       if(lead)run.input('up')
       for(let j=0;j<25;j++)run.update(1/15)
       assert.ok(run.s>tail.s&&tail.done)
       assert.equal(run.hearts,lead?3:2,'at '+first.s)
       assert.equal(tail.releasedAt!==undefined,!!lead)
     }
   }
 }
})

test('Following both ranks of the procession requires steering between them',()=>{
 for(const dodge of [false,true]){
   const ranks=artisans().filter(o=>o.kind==='parade')
   const g=approach(ranks,ranks[0].lane)
   g.update(.68)
   assert.ok(ranks[0].done&&!ranks[1].done)
   if(dodge)g.input(ranks[1].lane>g.lane?'right':'left')
   g.update(1)
   assert.equal(g.hearts,dodge?3:2)
 }
})

test('Changing the seed changes encounter spacing and density without moving stonework or the tutorial',()=>{
 const plans=new Set<string>(),counts=new Set<number>(),ranks=new Set<number>()
 const masonry=(items:Item[])=>items.filter(o=>['gap','cart','seal'].includes(o.kind)).map(o=>[o.s,o.branch])
 const fixed=masonry(makeRoute())
 for(let i=0;i<48;i++){
   const seed=Math.imul(i,8581)
   const route=makeRoute(0,seed)
   assert.deepEqual(masonry(route),fixed)
   const tour=artisans(seed)
   assert.deepEqual(tour.map(o=>o.kind),['dyes','winch','winch','lily','portal','parade','parade'])
   const events=route.filter(o=>o.kind!=='florin'&&o.kind!=='seal'&&o.branch!==1)
   counts.add(events.length)
   plans.add(events.map(o=>o.s).join(','))
   let group=0
   for(const [j,o] of events.entries()){
     if(!j)continue
     const prev=events[j-1]
     if(o.second){
       assert.equal(o.kind,prev.kind)
       if(o.kind==='parade'){
         assert.equal(Math.abs(prev.lane-o.lane),1)
         group++
       }
     }else if(o.kind==='parade')group=1
     else if(group){ranks.add(group);group=0}
     if(festival(o.kind)&&!o.second&&o.kind!=='portal')assert.ok(o.s-prev.s>=19,'reaction distance at '+o.s)
   }
 }
 assert.equal(plans.size,48)
 assert.ok(counts.size>=6)
 assert.deepEqual(ranks,new Set([2,3]))
 assert.deepEqual(makeRoute(1,386),makeRoute(1,386))
})

test('Street models are bounded on both branches, clear on departure and repeat on pause',()=>{
 const scene=new T.Scene(),draw=pageant(scene),g=new Dispatch(0)
 for(let lap=0;lap<5;lap++){
   g.items=makeRoute(lap,lap*877)
   for(const o of g.items.filter(o=>festival(o.kind))){
     g.s=o.s-.35;g.branch=o.branch
     draw(g)
     const active=(scene.children as T.InstancedMesh[]).filter(b=>b.visible)
     assert.ok(active.length>0)
     for(const b of active){
       assert.ok(b.count<=b.instanceMatrix.count)
       assert.ok(b.instanceMatrix.array.every(Number.isFinite))
     }
     if(lap)continue
     const data=active.map(b=>b.instanceMatrix.array.slice())
     draw(g)
     for(const [j,b] of active.entries())assert.deepEqual(data[j],b.instanceMatrix.array)
   }
 }
 g.s=4999;draw(g)
 assert.ok(scene.children.every(b=>!b.visible))
})

test('Different seeded courses stay playable with ordinary controls at 15 fps through the speed cap',()=>{
 for(const seed of [477,16484,1934535,22283]){
   const g=new Dispatch(seed)
   let last=0
   while(g.deliveries<2&&!g.ended&&g.time<850){
     if(g.choosing){if(!g.branch)g.input((seed+g.deliveries)%2?'right':'left')}
     else if(g.offered||g.canTrick)g.input('up')
     else if(!g.flying)last=steer(g,last)
     g.update(1/15)
     assert.equal(g.hearts,3,'Impact at '+g.distance+' for seed '+seed)
   }
   assert.equal(g.deliveries,2)
   assert.equal(g.flawless,6)
 }
})
