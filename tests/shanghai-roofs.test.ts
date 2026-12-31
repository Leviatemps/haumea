import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Run,exit,garden,shortGaps,spans,route,lane,obstacleX,safeLane,liftDuration} from '../src/shanghai/course'
import {bund} from '../src/shanghai/transfer'

test('Shanghai · palier ouvert et terrasse entre les deux bords du toit',()=>{
 const g=new Run(0,exit)
 assert.equal(g.lift,liftDuration)
 assert.equal(g.door,1)
 assert.equal(garden(shortGaps[0].end-.01),false)
 assert.equal(garden(shortGaps[0].end),true)
 assert.equal(garden(spans[0].start),false)
})

test('Shanghai · rail du treuil, voie libre et trajectoire des pièces',()=>{
 for(let seed=0;seed<8;seed++){
   const o=route(seed).find(o=>o.kind==='hoist')!
   const x=lane*o.lane
   assert.equal(obstacleX(o,o.s-12),x)
   assert.ok(Math.abs(obstacleX(o,o.s-42)-x)>2)
   for(const side of [-1,0,1]){
     const g=new Run(seed,o.s-14)
     if(side)g.move(side>0?'right':'left')
     assert.ok(g.tokens.filter(t=>t.s>o.s-17&&t.s<o.s).every(t=>t.x===safeLane(o,seed)*lane))
     g.update(1)
     assert.equal(g.hearts,side===o.lane?2:3)
   }
 }
})

test('Shanghai · suivre les indications sur les toits jusqu’au vol avec les trois cœurs',()=>{
 const versions=new Set()
 for(let seed=0;seed<8;seed++)for(const fps of [15,30,60,120]){
   const g=new Run(seed,exit)
   versions.add(JSON.stringify(g.obstacles.filter(o=>o.s>=exit&&o.s<bund)))
   let cue='',delay=0,acted=false
   for(let frame=0;frame<fps*50&&!g.airborne;frame++){
     if(cue!==g.guidance){cue=g.guidance;delay=0;acted=false}
     if(delay>=.20&&!acted){
       acted=true
       if(cue==='Accroche')g.grip(true)
       if(cue==='Relâche')g.grip(false)
       if(cue==='↑  Saute !'||cue==='↑  Encore !')g.move('up')
       if(cue==='↓  Glisse !')g.move('down')
       if(cue.startsWith('←'))g.move('left')
       if(cue.startsWith('→'))g.move('right')
     }
     delay+=1/fps
     g.update(1/fps)
     assert.equal(g.hearts,3,seed+' / '+fps+' Hz · '+g.hit+' à '+g.distance)
   }
   assert.equal(g.distance,bund)
   assert.equal(g.bonus,500)
 }
 assert.equal(versions.size,8)
})
