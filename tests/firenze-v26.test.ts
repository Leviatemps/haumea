import test from 'node:test'
import assert from 'node:assert/strict'
import {underLinen} from '../src/firenze/chase'
import {Dispatch,center,clearCrossing,finish,junction,level,split} from '../src/firenze/course'
import {exposure} from '../src/firenze/daylight'
import {foliage,nursery} from '../src/firenze/foliage'
import {enclosure,frontage,opening,passages,plazas,portalFrame,sunGaps} from '../src/firenze/urban'

test('Firenze V26 – stonework clears all lanes, crossings and the uphill camera',()=>{
 assert.ok(passages.length>=9)
 for(const p of passages){
   const {x,spring}=portalFrame(p)
   assert.ok(clearCrossing(p.at,p.depth/2+12))
   assert.equal(enclosure(p.at),1)
   for(let at=p.at-p.depth/2;at<=p.at+p.depth/2;at+=.05){
     assert.ok(!junction(at))
     assert.ok(p.half-Math.abs(center(at)-x)>3.45)
     assert.ok(spring-level(at)>4.4)
   }
 }
})
test('Adjoining lots preserve clearances through the bends and avoid periodic frontages',()=>{
 const widths=new Set<number>()
 for(const side of [-1,1]){
   for(let s=605;s<finish;s+=10){
     const lot=frontage(s,side),next=frontage(s+10,side)
     assert.deepEqual(lot,frontage(s,side))
     assert.ok(lot.d>6.5&&lot.d<13.4)
     assert.ok(Math.abs((next.at-next.d/2)-(lot.at+lot.d/2)-.064)<1e-8)
     widths.add(Math.round(lot.d*10))
     for(let t=lot.at-lot.d/2;t<lot.at+lot.d/2;t+=.25){
       const gap=side*(lot.front-center(t))-5*split(t)
       assert.ok(gap>=4.65)
     }
   }
 }
 assert.ok(widths.size>45)
 for(const at of plazas)assert.equal(opening(at),1)
 for(const s of [3555,4455]){
   const gap=(at:number)=>frontage(at,1).front-frontage(at,-1).front
   assert.ok(gap(s)<gap(1025)*.6)
 }
})

test('All five kilometres remain in daylight and exposure crosses the lap seam continuously',()=>{
 assert.ok(sunGaps.some(s=>s>4800))
 for(const b of [-1,0,1]){
   let previous=exposure(0,b)
   for(let j=1;j<=finish*10;j++){
     const now=exposure(j/10,b)
     assert.ok(now.sun>=3.3&&now.sun<5&&now.warmth>=0&&now.warmth<=1)
     for(const key of ['sun','sky','bounce','warmth'] as const)assert.ok(Math.abs(now[key]-previous[key])<.02)
     previous=now
   }
   assert.deepEqual(previous,exposure(0,b))
 }
})
test('Wind geometry is finite, planted crowns reproduce exactly and mobile uses fewer faces',()=>{
 const compact=foliage(true),full=foliage(false)
 assert.ok(compact.geo.index!.count<full.geo.index!.count)
 for(const {geo} of [compact,full]){
   for(const a of Object.values(geo.attributes))assert.ok(a.array.every(Number.isFinite))
   assert.ok(Math.max(...geo.index!.array)<geo.attributes.position.count)
 }
 function sample(){
   const data:number[][]=[]
   const record=(...a:(number|undefined)[])=>{data.push(a.map(n=>n??0))}
   const plants=nursery(record,record,record)
   plants.tree(6,1,16,4,true)
   plants.vine(5,3,101,6,1,true)
   return data
 }
 assert.deepEqual(sample(),sample())
 assert.ok(sample().every(([x,y,s,w,h,d])=>x>4&&y>0&&s>0&&w>0&&h>0&&d>0))
})

test('The camera slips under the lowered canvas without affecting the opposite route',()=>{
 const g=new Dispatch(1)
 g.items=[{kind:'portcullis',s:4444,done:true,lane:0,branch:0}]
 g.s=4445
 assert.equal(underLinen(g),1)
 g.s=4453
 assert.equal(underLinen(g),0)
 g.s=4445
 g.items[0].branch=1
 g.branch=-1
 assert.equal(underLinen(g),0)
})
