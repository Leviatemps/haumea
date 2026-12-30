import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {barrelTravel,hasBarrel,center,Dispatch,forks,gateHeight,laneWidth,loadX,makeRoute,moving,trials,trialPrize} from '../src/firenze/course'
import {machinery} from '../src/firenze/machinery'

test('Every crossing has readable cues and the two fork entrances ask for different actions',()=>{
 const layouts=new Set<string>()
 for(let variant=0;variant<40;variant++){
   const items=makeRoute(variant%4,variant*991)
   const hazards=items.filter(o=>moving(o.kind))
   layouts.add(hazards.map(o=>o.kind+o.lane).join(','))
   for(const f of forks.slice(1)){
     const pair=hazards.filter(o=>o.s===f.at+f.first)
     assert.equal(pair.length,2)
     assert.notEqual(pair[0].kind,pair[1].kind)
   }
   for(const o of hazards){
     if(o.kind==='load'){
       const path=items.filter(c=>c.kind==='florin'&&c.branch===o.branch&&c.s<o.s&&c.s>=o.s-13)
       assert.ok(path.length>=2&&path.every(c=>c.lane===o.lane),'Missing guide at '+o.s)
     }
     assert.ok(!items.some(c=>c.kind==='florin'&&c.branch===o.branch&&Math.abs(c.s-o.s)<2.9))
   }
 }
 assert.equal(layouts.size,40)
})

test('All three machines cost one heart on impact and allow an escape at top speed',()=>{
 for(const at of [1525,1570,1594])for(const lap of [0,2])for(const dodge of [true,false]){
   const g=new Dispatch(938)
   g.deliveries=lap;g.items=makeRoute(lap,938)
   const item=g.items.find(o=>o.s===at&&moving(o.kind))!
   g.s=at-g.speed*.46
   if(dodge)g.input(item.kind==='load'?item.lane<0?'left':'right':item.kind==='barrels'?'up':'down')
   g.update(.48)
   if(item.kind==='load'&&dodge)g.input(item.lane<0?'right':'left')
   g.update(.26)
   assert.equal(g.hearts,dodge?3:2,at+' on lap '+lap)
   assert.equal(item.done,true)
 }
})

test('A complete clean sector earns its reward once, independent of the starting hearts',()=>{
 for(const v of trials)for(const clean of [true,false]){
   const g=new Dispatch(57)
   g.s=v.start-.01;g.hearts=2;g.update(.02)
   assert.equal(g.trialHearts,2)
   if(!clean)g.hearts--
   g.s=v.end-.05
   g.update(.02)
   assert.equal(g.flawless,clean?1:0)
   assert.equal(g.score-Math.floor(g.distance)*5-g.coins*10,clean?trialPrize:0)
   g.update(.1)
   assert.equal(g.flawless,clean?1:0)
 }
})

test('Pooled machinery follows the gameplay positions, including both branches, with fixed rope anchors',()=>{
 const scene=new T.Scene(),render=machinery(scene)
 const g=new Dispatch(432)
 for(const o of g.items.filter(o=>moving(o.kind))){
   for(const d of [64,19,8,1,0,-1]){
     g.s=o.s-d
     g.update(.00001)
     render(g)
     const distance=o.s-g.s
     const at=o.s
     const rig=scene.children.find(m=>m.visible&&Math.abs(m.position.z+at)<.0001&&Math.abs(m.position.x-center(at,o.branch))<.0001)!
     assert.ok(rig,'Station '+o.s)
     const [frame,gate,load,cables,...barrels]=rig.children
     if(o.kind==='barrels'){
       assert.ok(!frame.visible&&barrels[1].visible)
       for(const [j,barrel] of barrels.entries()){
           assert.equal(barrel.visible,hasBarrel(at,j-1,g.variant+g.deliveries))
           if(!barrel.visible)continue
           const travel=barrelTravel(distance,at,o.branch,j-1,g.speed)
           assert.equal(barrel.position.z,-travel)
           assert.ok(Math.abs(rig.position.x+barrel.position.x-center(at+travel,o.branch)-(j-1)*laneWidth)<1e-6)
         }
     }else{
       assert.ok(frame.visible&&cables.visible)
       assert.equal(load.visible,o.kind==='load')
       const top=new T.Vector3(.93,0,0).applyMatrix4(cables.matrix)
       const end=new T.Vector3(.93,-1,0).applyMatrix4(cables.matrix)
       assert.equal(top.x,.93);assert.equal(top.y,4.84)
       if(load.visible){
         assert.equal(load.position.x,loadX(o.lane,distance,at,g.speed))
         assert.equal(end.x,.93+load.position.x)
         assert.ok(Math.abs(end.y-load.position.y+3)<1e-5)
       }else{
         assert.equal(gate.position.y,gateHeight(distance))
         assert.ok(Math.abs(end.y-gate.position.y-.44)<1e-5)
       }
     }
   }
 }
})
