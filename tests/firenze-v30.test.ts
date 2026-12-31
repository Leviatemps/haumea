import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {artists,promenade,performance,palmPath,actorHand,ballPath} from '../src/firenze/artists'
import {Dispatch,makeRoute,center,clearCrossing,split,laneWidth} from '../src/firenze/course'
import {streetLife} from '../src/firenze/life'
import {wildlife} from '../src/firenze/wildlife'
import {neighbourhood} from '../src/firenze/neighbours'

test('Street artists vary by delivery, respect reserved pavement and leave obstacles and wildlife clear',()=>{
 const sites=new Set<number>()
 for(let seed=0;seed<100;seed++){
   const route=makeRoute(seed%3,seed),animals=wildlife(seed)
   const {reserved}=neighbourhood(seed,route)
   const plan=()=>artists(seed,route,reserved.slice(),animals)
   const cast=plan()
   assert.deepEqual(cast,plan())
   const leads=cast.filter(a=>a.act?.craft!=='audience')
   assert.deepEqual(leads.map(a=>a.act?.craft).sort(),['flag','juggler','painter'])
   for(const a of leads){
     sites.add(a.s)
     assert.ok(Math.abs(center(a.s)-a.x)>laneWidth+1)
     assert.ok(clearCrossing(a.s,12)&&!split(a.s))
     assert.ok(!reserved.some(v=>a.side===v.side&&Math.abs(v.s-a.s)<v.radius+6))
     assert.ok(!route.some(o=>o.kind!=='florin'&&o.kind!=='seal'&&Math.abs(o.s-a.s)<7))
     assert.ok(!animals.some(o=>o.kind!=='swift'&&Math.abs(o.at-a.s)<15))
     assert.ok(leads.every(b=>b===a||Math.abs(b.s-a.s)>=165))
   }
 }
 assert.ok(sites.size>20)
})

test('Three balls switch hands continuously and accelerate under gravity on each flight',()=>{
 for(let n=0;n<12;n++){
   const i=n%3,k=n%2?-1:1
   for(const [beat,hand] of [[n,k],[n+2.45,-k],[n+2.78,-k]]){
     const a=ballPath(i,beat-.000001,1),b=ballPath(i,beat+.000001,1),p=palmPath(hand,beat)
     assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<.00001)
     assert.ok(Math.hypot(a.x-p.x,a.y-p.y-.103)<.00001)
   }
   for(const tempo of [.93,1.08]){
     const y=(s:number)=>ballPath(i,n+1+s*tempo/.379,tempo).y
     assert.ok(Math.abs((y(-.1)-2*y(0)+y(.1))/.01+9.81)<1e-8)
   }
 }
})

test('Both hands grip the moving staff, and applause stops away from the act',()=>{
 const actor=artists(30,[],[],[],true).find(a=>a.act?.craft==='flag')!
 for(const k of [-1,1])for(let f=0;f<250;f++){
   const p=performance(actor.act!,f/60,4,0)
   const hand=actorHand('flag',k,actor.side,p)
   assert.ok(Math.abs(hand.x-actor.side*(.041+Math.tan(p.angle)*(hand.y-1.226)))<1e-8)
   assert.equal(p.clapping,0)
 }
})

test('A complete promenade replays with finite, bounded geometry and leaves the normal run unchanged',()=>{
 const g=new Dispatch(promenade.seed,true),normal=new Dispatch(promenade.seed)
 g.s=promenade.start
 g.items=[]
 const scene=new T.Scene(),render=streetLife(scene)
 function frame(s:number,t:number,tour:boolean){
   render(s,t,center(s),[],g.variant,g.speed,tour?g.items:normal.items,tour)
   return (scene.children as T.InstancedMesh[]).map(b=>{
     assert.ok(b.count<=b.instanceMatrix.count)
     const matrices=b.instanceMatrix.array.slice(0,b.count*16)
     assert.ok(matrices.every(Number.isFinite))
     return matrices
   })
 }
 const start=frame(g.s,0,true)
 while(g.s<promenade.end){
   frame(g.s,g.time,true)
   g.update(.1)
 }
 assert.equal(g.hearts,3)
 assert.ok(g.time>12&&g.time<14)
 assert.notDeepEqual(frame(promenade.start,0,false),start)
 assert.deepEqual(frame(promenade.start,0,true),start)
 assert.ok(normal.speed>10&&normal.items.length>100)
})
