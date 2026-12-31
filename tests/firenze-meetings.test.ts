import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {meetings,meetingPose,stroll,scenes} from '../src/firenze/meetings'
import {Dispatch,makeRoute,center,clearCrossing,split,laneWidth} from '../src/firenze/course'
import {artists} from '../src/firenze/artists'
import {streetLife} from '../src/firenze/life'
import {neighbourhood} from '../src/firenze/neighbours'
import {merchants} from '../src/firenze/quarter'
import {wildlife} from '../src/firenze/wildlife'

test('Pairs vary between deliveries, leaving playable lanes and existing gatherings clear',()=>{
 const sites=new Set<number>()
 for(let i=0;i<60;i++){
   const route=makeRoute(i%4,i),animals=wildlife(i),staff=merchants(i)
   const {reserved}=neighbourhood(i,route)
   artists(i,route,reserved,animals)
   const pairs=()=>meetings(i,route,reserved.slice(),animals,staff)
   const actors=pairs()
   assert.deepEqual(actors,pairs())
   assert.equal(actors.length,6)
   for(let j=0;j<actors.length;j+=2){
     const a=actors[j],b=actors[j+1],m=a.meeting!
     assert.equal(m,b.meeting)
     assert.equal(m.kind,scenes[j/2])
     sites.add(m.at)
     assert.ok(!split(m.at)&&clearCrossing(m.at,12))
     assert.ok([a,b].every(v=>Math.abs(center(v.s)-v.x)>laneWidth+1))
     assert.ok(!route.some(o=>o.kind!=='florin'&&o.kind!=='seal'&&Math.abs(o.s-m.at)<7))
     assert.ok(!reserved.some(v=>a.side===v.side&&Math.abs(v.s-m.at)<v.radius+7))
     assert.ok(!animals.some(v=>v.kind!=='swift'&&Math.abs(v.at-m.at)<14))
     assert.ok(!staff.some(v=>v.side===a.side&&Math.abs(v.s-m.at)<3.2))
   }
 }
 assert.ok(sites.size>48)
})

test('Paired gestures share a continuous clock, with a supported handoff and alternating moves',()=>{
 const actors=meetings(31,[],[],[],[],true)
 for(const a of actors){
   const m=a.meeting!
   let previous=meetingPose(m,m.at-16,1,true,true)
   for(let j=-160;j<60;j++){
     const giver=meetingPose(m,m.at+j/10,1,true,true)
     const partner=meetingPose(m,m.at+j/10,-1,true,true)
     if(m.kind!=='chess')assert.equal(giver.z,partner.z)
     assert.ok(Math.abs(giver.z-previous.z)<.012)
     if(m.kind==='map'&&j<-45)assert.ok(giver.follow<=partner.point)
     if(m.kind==='flowers')assert.equal(Math.max(giver.reach,partner.reach),1)
     if(m.kind==='chess'){
       assert.equal(giver.white.reach*giver.black.reach,0)
       assert.equal(giver.z,giver.white.z)
       assert.equal(partner.z,partner.black.z)
     }
     previous=giver
   }
 }
})

test('Local walk stays within mobile instance budgets, pauses and replays without changing the race',()=>{
 const scene=new T.Scene(),render=streetLife(scene)
 const g=new Dispatch(31,'locals');g.s=stroll.start;g.items=[]
 const frame=()=>{
   render(g.s,g.time,center(g.s),[],g.variant,g.speed,g.items,'locals')
   return (scene.children as T.InstancedMesh[]).map(b=>{
     assert.ok(b.count<=b.instanceMatrix.count)
     const matrices=b.instanceMatrix.array.slice(0,b.count*16)
     assert.ok(matrices.every(Number.isFinite))
     return matrices
   })
 }
 while(g.s<stroll.end){
   const before=frame()
   if(Math.abs(g.s-4855)<.2)assert.deepEqual(frame(),before)
   g.update(.1)
 }
 assert.ok(g.time>33.3&&g.time<33.45)
 assert.equal(g.hearts,3)
 assert.equal(g.coins,0)
 assert.ok(new Dispatch(31).speed>10)
})
