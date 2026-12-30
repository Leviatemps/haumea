import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Euler} from 'three'
import {foliage,nursery} from '../src/firenze/foliage'
import {limb} from '../src/firenze/sprays'

test('All species keep textured leaves at distance with a smaller mobile budget',()=>{
 const full=foliage(false),touch=foliage(true)
 for(const kind of ['geo','olive','cypress'] as const){
   assert.ok(full[kind].index!.count>touch[kind].index!.count)
   for(const set of [full,touch]){
     const near=set[kind],far=set.distant.get(near)!
     assert.ok(far.index!.count<near.index!.count)
     for(const g of [near,far]){
       for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
       assert.ok(g.attributes.uv.array.every(v=>v>0&&v<1))
       assert.ok(Math.max(...g.index!.array)<g.attributes.position.count)
       assert.equal(g.attributes.normal.count,g.attributes.position.count)
     }
   }
 }
 const geo=limb()
 assert.ok(geo.attributes.position.array.every(Number.isFinite))
})

test('Each limb starts at the root or at a previous fork, and leaves follow the tips',()=>{
 for(const lemon of [false,true])for(let i=0;i<80;i++){
   const trunk=[new Vector3(6,1,-i)]
   let crowns=0
   const crown=(x:number,y:number,s:number)=>{
     if(crowns++%2===0)assert.ok(trunk.some(t=>t.distanceTo(new Vector3(x,y,-s))<1e-6))
   }
   const wrong=()=>assert.fail('wrong foliage')
   nursery(lemon?crown:wrong,()=>{},(x,y,s,w,h,d,c,tex,rx,ry,rz)=>{
     const half=new Vector3(0,h/2/1.09,0).applyEuler(new Euler(rx,ry,rz,'YXZ'))
     const start=new Vector3(x,y,-s).sub(half)
     assert.ok(trunk.some(t=>t.distanceTo(start)<1e-6))
     trunk.push(new Vector3(x,y,-s).add(half))
   },lemon?wrong:crown).tree(6,1,i,4,lemon)
   assert.ok(crowns>=16)
 }
})
