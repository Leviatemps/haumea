import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {center,Dispatch,laneWidth,level,makeRoute,type Item} from '../src/firenze/course'
import {workshopLinen,silk} from '../src/firenze/silk'
import {pageant} from '../src/firenze/pageant'
import {displace,freight,type Bundle} from '../src/firenze/freight'
import {jolts,tension} from '../src/firenze/responses'
import {flinch} from '../src/firenze/encounters'

test('Dyers stay in working districts, and the guild facade clears both adjacent shops',()=>{
 for(let seed=0;seed<64;seed++){
   const items=makeRoute(seed%4,seed*8903)
   assert.equal(items.find(o=>o.s===70&&o.kind!=='florin')?.kind,'chimney')
   const vats=items.filter(o=>o.kind==='dyes')
   for(const o of vats)assert.ok(o.s===255&&o.branch===-1||o.s>=600&&o.s<2000,'Dyer at '+o.s)
   const silk=workshopLinen(items)
   assert.equal(silk.length,2*vats.length)
   for(const o of vats){
     const x=center(o.s,o.branch)
     const rack=silk.filter(p=>p.s===o.s)
     assert.equal(rack.length,2)
     for(const p of rack){
       assert.ok(Math.abs(p.x-x-o.lane*laneWidth)>1.9)
       assert.ok(Math.abs(p.y-level(o.s,o.branch)-2.35)<1e-6)
     }
   }
   const door=items.find(o=>o.kind==='portal'&&o.s>=750&&o.s<800)
   assert.ok(door&&door.s>=765&&door.s<=781)
 }
})

function meet(kind:Item['kind'],lane:number,action?:'up'|'down'){
 const g=new Dispatch(53),o:Item={s:610,lane:0,done:false,kind,branch:0}
 g.items=[o];g.s=o.s-.41*g.speed
 g.x=laneWidth*lane;g.lane=lane
 if(action)g.input(action)
 g.update(.56)
 return {g,o}
}

test('A workshop sheet uses the pinned fabric simulation, stays in view and costs half a heart',()=>{
 for(const lane of [-1,1]){
   const {g,o}=meet('dyes',lane)
   assert.equal(g.hearts,2.5)
   assert.equal(g.linenContact?.s,610)
   assert.equal(o.impactLane,lane)
   assert.equal(o.impact,g.linenContact)
   const scene=new T.Scene(),render=silk(scene,[],true,new T.Texture())
   const cloth=scene.children[0] as T.InstancedMesh
   render(g.s,g.time,0,g.linenContact,g.time,g.items)
   assert.equal(cloth.count,2)
   assert.equal(cloth.geometry.attributes.bolt.getY(0),1)
   render(o.s+9.9,g.time,0,g.linenContact,g.time,g.items)
   assert.equal(cloth.count,2)
   render(o.s+10.1,g.time,0,undefined,g.time,g.items)
   assert.equal(cloth.count,0)
   render(o.s,g.time,0,undefined,g.time,[])
   assert.equal(cloth.count,0)
   const clear=meet('dyes',lane,'down')
   assert.equal(clear.g.hearts,3)
   assert.equal(clear.o.impact,undefined)
 }
})

test('Only splashing into the vat throws drops. Clean jumps, fabric hits and reduced motion stay dry',()=>{
 for(const motion of [true,false]){
   const scene=new T.Scene(),draw=pageant(scene,motion)
   const drops=scene.children.find(m=>m instanceof T.InstancedMesh&&m.geometry.type==='SphereGeometry') as T.InstancedMesh
   for(const [lane,action,count] of [[0,'up',false],[1,undefined,false],[0,undefined,true]] as const){
     const {g}=meet('dyes',lane,action)
     draw(g)
     assert.equal(drops.visible,motion&&count)
     assert.equal(drops.count>0,motion&&count)
     const before=drops.instanceMatrix.array.slice()
     draw(g)
     assert.deepEqual(drops.instanceMatrix.array,before)
     g.update(.55);draw(g)
     assert.equal(drops.count,0)
   }
 }
})

test('Each hit moves a single cargo bundle off its original position. Stone is stationary',()=>{
 for(const s of [26,129,1048,1185,1780,2760]){
   const bundles=new Set<Bundle>()
   freight(s,0,0,false,(...args)=>{if(args[12])bundles.add(args[12])})
   assert.ok(bundles.size>1)
   const out=new T.Matrix4()
   for(const lane of [-1,0,1]){
     const x=center(s)+lane*laneWidth
     const moving=[...bundles].filter(b=>displace(b,x,.131,out))
     assert.equal(moving.length,s===2760?0:1)
     if(!moving.length)continue
     const b=moving[0]
     const o=new T.Vector3(b.x,b.y,b.z).applyMatrix4(out)
     assert.ok(o.z<b.z&&o.y>=b.y)
     assert.ok(Math.abs(out.determinant()-1)<1e-6)
   }
 }
 assert.equal(meet('crate',0,'up').g.crateContact,undefined)
 const {o,g}=meet('crate',0)
 assert.equal(g.crateContact,o.impact)
 assert.ok(o.impact)
})

test('Contact drives the cable recoil, while a clean jump keeps the undisturbed line',()=>{
 const scene=new T.Scene(),draw=pageant(scene)
 for(const hit of [false,true]){
   const {g}=meet('winch',1,hit?undefined:'up')
   draw(g)
   const rope=scene.children.find(m=>m instanceof T.InstancedMesh&&m.visible&&m.geometry.hasAttribute('pulse')) as T.InstancedMesh
   const pulse=rope.geometry.getAttribute('pulse')
   assert.equal(pulse.getZ(0)<.4,hit)
   assert.equal(pulse.getW(0)>1.9,hit)
   assert.equal(g.hearts,hit?2:3)
 }
 assert.equal(tension(3),-.28)
 assert.ok(Math.abs(tension(0))<.00001)
})

test('Cart jolts settle and only close pedestrians brace as the runner goes by',()=>{
 const settled=jolts(.75,3,10)
 assert.deepEqual(settled,jolts(.75,3,10))
 assert.notDeepEqual(settled,jolts(.75,3,.061))
 assert.notDeepEqual(settled,jolts(.83,3,10))
 assert.ok(Math.abs(jolts(.75,3,1).kick-settled.kick)<.0001)
 for(const i of [1,11,45]){
   assert.ok(flinch(.1,.98,i)>.4)
   assert.equal(flinch(.1,2.8,i),0)
   assert.equal(flinch(-.5,.9,i),0)
   assert.equal(flinch(1.3,.9,i),0)
 }
})
