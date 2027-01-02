import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Dispatch,makeRoute} from '../src/firenze/course'
import {bridleway,equestrian,gallop,jumps,relay} from '../src/firenze/ride'
import {steed} from '../src/firenze/steed'
import {relayProps} from '../src/firenze/relayProps'
import {steer} from './firenze-pilot'

test('Either edge of the mounting window leads to a 300 m ride and one exit award',()=>{
 for(const seed of [0,1,2,3])for(const branch of [-1,1])for(const start of [relay.offer,relay.last]){
   const g=new Dispatch(seed)
   g.s=start
   g.input('up')
   assert.ok(g.mountAt)
   let last=-1,air=0
   const obstacles=g.items.filter(o=>o.s>=2600&&o.s<2900&&(equestrian(o.kind)||o.kind==='gap')&&(!o.branch||o.branch===branch))
   assert.equal(obstacles.length,branch===1?7:6)
   while(!g.ended&&g.s<2929){
     assert.equal(g.riding,g.s>=2600&&g.s<2900)
     if(g.choosing)g.input(branch===1?'right':'left')
     else if(g.riding&&g.s>2882)g.input('up')
     else if(!g.vault&&!g.leaving){
       const n=g.next
       if(n&&equestrian(n.kind)){
         const action=jumps[n.kind][1]
         const seal=g.items.find(o=>o.kind==='seal'&&!o.done&&o.s>=g.s&&o.s-g.s<10&&(!o.branch||o.branch===g.branch))
         const target=seal?.lane??(action==='dodge'&&n.s-g.s<19?n.lane:0)
         if(target!==g.lane)g.input(target>g.lane?'right':'left')
         if(action!=='dodge'&&n.s!==last&&(n.s-g.s)/g.speed<.48){
           g.input(action==='duck'?'down':'up')
           last=n.s
         }
       }else last=steer(g,last)
     }
     if(g.riding&&g.jumpTime>0&&g.jumpTime<.1){
       const initial=g.jumpTime
       g.input('up')
       assert.equal(g.jumpTime,initial)
       assert.equal(g.doubleJump,false)
       air++
     }
     g.update(1/(start===relay.offer?15:60))
     assert.equal(g.hearts,3,'impact at '+g.s+', seed '+seed)
   }
   assert.ok(air>0)
   assert.equal(g.seals,2)
   assert.equal(g.rides,1)
   assert.equal(g.routeFlorins,branch===1?40:10)
 }
})

test('A missed horse leaves the original pedestrian course and the following lap intact',()=>{
 const g=new Dispatch(53),foot=g.items
 g.s=relay.last+.1
 g.input('up')
 assert.ok(!g.mountAt&&g.jumpTime>0)
 assert.equal(g.items,foot)
 assert.ok(g.next?.kind==='gap')
 g.s=4999;g.mountAt=2585;g.dismount=true;g.update(.2)
 assert.equal(g.mountAt,0)
 assert.equal(g.dismount,false)
 assert.ok(!g.items.some(o=>equestrian(o.kind)))
})

test('Horse, hoof placements and fence batches stay finite and bounded on either path',()=>{
 const scene=new T.Scene(),render=steed(scene),obstacles=relayProps(scene)
 const g=new Dispatch(9);g.mountAt=2587
 for(const seed of [11,14]){
   g.items=bridleway(makeRoute(0,seed),seed)
   for(let at=2560;at<2918;at+=1.3){
     g.s=at;g.branch=at>2690&&at<2822?1:0
     render(g,0,0);obstacles(g)
     scene.traverse(m=>{
       if(m instanceof T.InstancedMesh&&m.visible){
         assert.ok(m.count<=m.instanceMatrix.count,m.geometry.type+" "+m.count+" of "+m.instanceMatrix.count)
         assert.ok(m.instanceMatrix.array.slice(0,16*m.count).every(Number.isFinite))
       }
     })
     for(let id=0;id<4;id++)assert.ok(gallop(at,id,0).height>=0)
   }
 }
})

test('Keep the landing clear of late gates, even on deliveries with a second winch',()=>{
 let late=0
 for(let seed=0;seed<32;seed++){
   const g=new Dispatch(seed)
   if(g.items.some(o=>o.kind!=='florin'&&o.s>relay.end&&o.s<relay.land))late++
   g.s=2586;g.input('up')
   assert.ok(!g.items.some(o=>o.s>=relay.end&&o.s<relay.land&&o.kind!=='florin'))
   g.s=2898;g.update((2914-g.s)/g.speed)
   assert.ok(g.rolling)
   assert.equal(g.rides,0)
   assert.equal(g.hearts,3)
   assert.equal(g.next?.s,2921)
   g.input('up');g.update(.6)
   assert.equal(g.hearts,3)
 }
 assert.ok(late)
})

test('Mounted collisions cost one heart and do not unseat the courier',()=>{
 const g=new Dispatch(8)
 g.s=2582;g.input('up')
 g.update((2628-2582)/g.speed)
 assert.equal(g.hearts,2)
 assert.equal(g.riding,true)
 g.update(.24)
 assert.equal(g.hearts,2)
})
