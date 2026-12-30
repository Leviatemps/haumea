import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {LinenPanel} from '../src/firenze/linen'
import {silk} from '../src/firenze/silk'
import {underLinen} from '../src/firenze/chase'
import {Dispatch,makeRoute} from '../src/firenze/course'
import {boatLocation,flotilla} from '../src/firenze/boats'
import {waterHeight} from '../src/firenze/current'

const panel={x:0,w:1.55,h:1.82}
const hit={s:49,time:0,x:0,speed:8.9,lift:0}
test('Pinned linen wraps around the courier, then falls back with a damped rebound',()=>{
 for(const [w,h] of [[11,9],[15,12]]){
   const grid=new LinenPanel(w,h)
   const k=3*((h-1)*w+(w>>1))
   grid.reset(panel,hit)
   const fixed=grid.position.slice(0,3*w)
   grid.advance(.12)
   const initial=grid.position[k+2]
   assert.ok(initial<-.6)
   grid.advance(.42)
   assert.ok(grid.position[k+2]<initial-.22)
   const crest=grid.position.slice()
   grid.advance(.42)
   assert.deepEqual(grid.position,crest)
   grid.advance(1.48)
   assert.deepEqual(grid.position.slice(0,3*w),fixed)
   assert.ok(grid.position[k+1]<-1.6&&Math.abs(grid.position[k+2])<.52)
   grid.advance(.42)
   assert.deepEqual(grid.position,crest)
   grid.reset(panel,hit)
   for(let frame=1;frame<=25;frame++)grid.advance(frame/60)
   grid.advance(.42)
   assert.deepEqual(grid.position,crest)
   grid.reset(panel,{...hit,x:.83})
   grid.advance(.42)
   assert.ok(grid.position[k+2]>crest[k+2]+.3)
 }
})

test('Fast jumps cannot carry the hem over the line and leave it there',()=>{
 for(const [w,h] of [[11,9],[15,12]]){
   const grid=new LinenPanel(w,h)
   grid.reset(panel,{...hit,lift:1.3,speed:68/3.6})
   for(let frame=1;frame<=45;frame++){
     grid.advance(frame/30)
     const k=3*((h-1)*w+(w>>1))
     assert.ok(grid.position[k+1]<.65)
     assert.ok(grid.position.every(Number.isFinite))
   }
   assert.ok(grid.position[3*((h-1)*w+(w>>1))+1]<-1.55)
 }
})

test('Linen remains opaque past the camera and the follow shot recovers on each route',()=>{
 const scene=new T.Scene()
 const draw=silk(scene,[{...panel,y:3,s:49,pattern:8,gate:true}],true,new T.Texture())
 const mesh=scene.children[0] as T.InstancedMesh<T.BufferGeometry,T.MeshLambertMaterial>
 draw(55,.7,0,hit)
 assert.ok(mesh.visible&&mesh.count===1)
 assert.equal(mesh.material.transparent,false)
 assert.equal(mesh.material.opacity,1)
 const g=new Dispatch(8)
 for(const lap of [0,1,2]){
   g.deliveries=lap
   g.items=makeRoute(lap,8)
   for(const [i,gate] of g.items.entries()){
     if(gate.kind!=='linen')continue
     gate.done=true
     g.branch=gate.branch
     g.s=gate.s+5.9
     assert.equal(underLinen(g),1,'gate '+i)
     g.s=gate.s+14.1
     const next=g.items.slice(i+1).find(o=>o.kind==='linen'&&(!o.branch||o.branch===g.branch))
     if(next&&next.s-g.s<9){
       const after=underLinen(g)
       g.s-=.2
       assert.ok(Math.abs(underLinen(g)-after)<.035)
     }else assert.equal(underLinen(g),0)
     if(gate.branch!==0){
       g.branch=gate.branch===1?-1:1
       g.s=gate.s+5.9
       if(!g.items.some(o=>o.kind==='linen'&&o.s===gate.s&&o.branch===g.branch))assert.equal(underLinen(g),0)
     }
   }
 }
})

test('Flotation uses the height of the Arno, including after 55 seconds and at the second quay',()=>{
 const a=boatLocation(0,55,new T.Vector3()),b=boatLocation(0,67,new T.Vector3())
 assert.ok(b.z>a.z+.5)
 const scene=new T.Scene(),draw=flotilla(scene,true)
 const [hulls,wakes]=scene.children as T.InstancedMesh[]
 const rigs=hulls.children as T.InstancedMesh[]
 assert.equal(rigs.length,3)
 for(const [s,t,base] of [[260,0,-16.74],[260,67,-16.74],[1700,159,-12.7],[1700,420,-12.7]]){
   draw(s,t)
   assert.ok(rigs.every(r=>r.count>0))
   assert.equal(rigs.reduce((n,r)=>n+r.count,0),hulls.count)
   const poses=new Set<string>()
   const m=new T.Matrix4(),w=new T.Matrix4()
   for(let i=0;i<hulls.count;i++){
     hulls.getMatrixAt(i,m);wakes.getMatrixAt(i,w)
     const [x,y,z]=m.elements.slice(12)
     assert.ok(Math.abs(y-base-waterHeight(x,z,t))<.00001)
     assert.equal(w.elements[12],x);assert.equal(w.elements[14],z)
     assert.ok(Math.abs(m.elements[1])+Math.abs(m.elements[9])>.00001)
     poses.add(m.toArray().join(','))
   }
   for(const rig of rigs)for(let i=0;i<rig.count;i++){
     rig.getMatrixAt(i,m)
     assert.ok(poses.delete(m.toArray().join(',')))
   }
   assert.equal(poses.size,0)
 }
})
