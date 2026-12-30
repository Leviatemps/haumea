import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {figure} from '../src/firenze/encounters'
import {population,merchants} from '../src/firenze/quarter'
import {center,level,laneWidth,makeRoute,Dispatch} from '../src/firenze/course'
import {fall,ridge,roofWeight} from '../src/firenze/roofs'
import {freight,cargoShapes,inventory} from '../src/firenze/freight'
import {garment,weave} from '../src/firenze/atelier'
import {machinery} from '../src/firenze/machinery'

test('Generations mix across dress styles and children stay with an older companion',()=>{
 const groups=new Map<string,Set<string>>()
 for(let seed=0;seed<24;seed++){
   const vendors=merchants(seed)
   const people=population(seed,vendors).concat(vendors)
   const styles=new Set<string>()
   for(const a of people){
     const p=figure(a.i,a.role,a.part,a.s)
     const age=p.child?'child':p.young?'youth':p.older?'elder':'adult'
     styles.add(p.status)
     if(!groups.has(age))groups.set(age,new Set())
     groups.get(age)!.add(p.status)
     if(p.child){
       assert.equal(a.role,'walker')
       assert.equal(a.activity,'talk')
       assert.ok(p.scale<.74&&a.part?.scene.kind==='chat'&&a.part.seat>0)
       const companion=people.find(b=>b.part?.scene===a.part?.scene&&b.part?.seat===0)!
       assert.ok(companion&&!figure(companion.i,companion.role,companion.part,companion.s).child)
     }
     if(p.cane)assert.ok(p.older&&a.role==='walker'&&!a.part)
   }
   assert.deepEqual(styles,new Set(['plain','patched','silk','merchant','uniform']))
 }
 for(const age of ['child','youth','adult','elder']){
   for(const style of ['plain','patched','merchant','silk'])assert.ok(groups.get(age)?.has(style),age+' '+style)
 }
})

test('All cargo models align with their playable lanes across both forks and laps',()=>{
 for(const lap of [0,1]){
   const seen=new Set<string>()
   for(const o of makeRoute(lap)){
     const tall=o.kind==='chimney'
     if(o.kind!=='crate'&&!(tall&&roofWeight(o.s)===0))continue
     const stock=inventory(o.s),origin=center(o.s,o.branch)
     if(!tall)seen.add(stock)
     const lanes=tall?[o.lane]:[-1,0,1],covered=new Set<number>()
     freight(o.s,o.branch,o.lane,tall,(_,x,y,s,w,h,d,c,tex,rx,ry,rz)=>{
       assert.ok([x,y,s,w,h,d,c,tex,rx,ry,rz].every(Number.isFinite))
       assert.ok(w>0&&h>0&&d>0)
       if(tall)assert.ok(Math.abs(x-origin-o.lane*laneWidth)<laneWidth*.5)
       const height=y-level(s,o.branch)-ridge(s)+fall(s,x-origin)
       for(const lane of lanes){
         if(Math.abs(x-origin-lane*laneWidth)<.8&&height>(tall?1.12:.59))covered.add(lane)
       }
     })
     assert.deepEqual(covered,new Set(lanes),stock+' at '+o.s)
   }
   assert.deepEqual(seen,new Set(['stone','bales','fruit','timber','tiles']))
 }
})

test('Textile and cargo geometry is finite and wool and silk use distinct weaves',()=>{
 const cuts=(['mantle','hood','smock','overgown'] as const).map(garment)
 for(const g of cuts.concat(Object.values(cargoShapes()))){
   for(const key of ['normal','position','uv'])assert.ok(g.getAttribute(key).array.every(Number.isFinite))
   g.dispose()
 }
 const wool=weave(false),silk=weave(true)
 assert.notDeepEqual(wool.image.data,silk.image.data)
 wool.dispose();silk.dispose()
})

test('Contact shades stay bounded and clear on leaving a moving obstacle',()=>{
 const scene=new T.Scene(),render=machinery(scene),g=new Dispatch()
 const batch=scene.children.find(m=>m instanceof T.InstancedMesh) as T.InstancedMesh
 for(const o of g.items.filter(o=>o.kind==='barrels'||o.kind==='load')){
   g.s=o.s-6;render(g)
   assert.ok(batch.visible&&batch.count>0&&batch.count<=batch.instanceMatrix.count)
   assert.ok(batch.instanceMatrix.array.every(Number.isFinite))
 }
 g.s=0;render(g)
 assert.equal(batch.count,0)
 assert.equal(batch.visible,false)
})
