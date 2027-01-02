import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Dispatch,finish,kmh,makeRoute,roadSpeed,type Item} from '../src/firenze/course'
import {isHazard,hazards,hazardCue} from '../src/firenze/hazards'
import {worksites} from '../src/firenze/worksites'
import {steer} from './firenze-pilot'

test('Firenze V24 – pace follows the shared distance curve and wraps at the speed limit',()=>{
 assert.ok(roadSpeed(180)===kmh(180))
 assert.ok(roadSpeed(420)===kmh(420))
 for(let i=0;i<finish*2;i++){
   assert.ok(roadSpeed(i)>=48&&roadSpeed(i)<=96)
   assert.ok(Math.abs(roadSpeed(i+1)-roadSpeed(i))<.32)
 }
 assert.equal(roadSpeed(finish),96)
})

test('All eight street hazards keep a clear approach and consistent guidance',()=>{
 const layouts=new Set<string>()
 for(let i=0;i<40;i++){
   const route=makeRoute(i%3,i*8467)
   const newer=route.filter(o=>isHazard(o.kind))
   assert.deepEqual(new Set(newer.map(o=>o.kind)),new Set(Object.keys(hazards)))
   layouts.add(newer.map(o=>o.kind+o.s+o.lane).join())
   for(const o of newer){
     if(!isHazard(o.kind))continue
     assert.ok(hazardCue(o.kind,o.lane,true))
     assert.ok(!newer.some(n=>n!==o&&n.kind===o.kind&&Math.abs(n.s-o.s)<125))
     for(const other of route){
       if(o===other||other.branch)continue
       const separation=Math.abs(o.s-other.s)
       if(other.kind==='florin'){
         assert.ok(separation>=2.9)
         if(o.s>other.s&&separation<=13)assert.equal(other.lane,o.lane)
       }else assert.ok(separation>=(other.kind==='seal'?15:19),'Crowding at '+o.s+' and '+other.s)
     }
   }
 }
 assert.equal(layouts.size,40)
})

test('Each family has a working counter at 15 fps, penalizes a miss once and supports both approaches',()=>{
 for(const kind of Object.keys(hazards) as (keyof typeof hazards)[]){
   const action=hazards[kind][1]
   for(const lane of [-1,1])for(const lap of [0,1])for(const lead of [.31,.56]){
     for(const method of ['miss','pass','alternate']){
       if(method==='alternate'&&action!=='either')continue
       const g=new Dispatch(53)
       const o:Item={s:26,branch:0,lane,kind,done:false}
       g.items=[o];g.deliveries=lap;g.s=26
       g.s-=g.speed*lead
       g.hearts=3;g.invulnerable=0;g.lane=g.x=0
       if(method!=='miss'){
         if(action==='slide')g.input('down')
         else if(action==='jump'||method==='alternate')g.input('up')
         else g.input(lane<0?'left':'right')
       }
       for(let n=0;n<19;n++)g.update(1/15)
       assert.equal(g.hearts,method==='miss'?2:3,kind+' '+method)
       assert.ok(o.done)
       assert.equal(!!o.impact,method==='miss')
     }
   }
 }
})

test('Worksite rendering freezes on pause and the next roof appears across the lap boundary',()=>{
 const scene=new T.Scene(),render=worksites(scene)
 const g=new Dispatch(734)
 for(const o of g.items.filter(o=>isHazard(o.kind))){
   g.s=o.s-6;render(g)
   const root=scene.children.find(c=>c.visible&&c.position.z===-o.s)!
   assert.ok(root)
   const mesh=root.children[0] as T.Mesh
   assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
   root.updateMatrixWorld()
   const frame=mesh.matrixWorld.clone()
   render(g);root.updateMatrixWorld()
   assert.deepEqual(frame,mesh.matrixWorld)
 }
 g.s=finish-2;render(g)
 assert.ok(scene.children.some(c=>c.visible&&c.position.z===-finish-26))
})

test('Mixed risky and quiet branches can be completed using swipes at uneven intervals',()=>{
 for(const seed of [0,2431,18298,8421]){
   const g=new Dispatch(seed)
   let last=0,i=0
   while(g.deliveries<2&&!g.ended&&g.time<850){
     if(g.choice){
       if(!g.branch)g.input((seed+g.deliveries)%2?g.choice.gapSide===1?'right':'left':g.choice.gapSide===1?'left':'right')
     }else last=steer(g,last)
     g.update([1/30,1/24,1/15,1/60][i++%4])
     assert.equal(g.hearts,3,'Impact at '+g.distance+' for seed '+seed)
   }
   assert.equal(g.deliveries,2)
 }
})
