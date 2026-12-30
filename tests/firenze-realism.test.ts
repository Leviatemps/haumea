import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {barrelTravel,center,Dispatch,forks,hasBarrel,kmh,laneWidth,level,makeRoute,split} from '../src/firenze/course'
import {population} from '../src/firenze/quarter'
import {flotilla} from '../src/firenze/boats'

test('All barrel lanes follow gravity, including the descent at 4052 m',()=>{
 const seen=new Set<string>()
 for(let seed=0;seed<32;seed++){
   for(const {kind,s,branch} of makeRoute(0,seed*839)){
     if(kind!=='barrels'||seen.has(s+':'+branch))continue
     seen.add(s+':'+branch)
     for(const lane of [-1,0,1])for(const speed of [kmh(s)/3.6,68/3.6]){
       let last=Infinity
       for(let d=62;d>=-2;d-=.25){
         const at=s+barrelTravel(d,s,branch,lane,speed)
         const y=level(at,branch)
         assert.ok(y<=last+.00001,'Rolling uphill at '+s+' in lane '+lane)
         last=y
       }
     }
   }
 }
 assert.ok(seen.has('4052:0'))
})

test('Empty outside lanes never cost a heart in a partial barrel group',()=>{
 const counts=new Set<number>()
 for(let seed=0;seed<12;seed++){
   let count=0

   for(const lane of [-1,0,1]){
     const g=new Dispatch(seed)
     g.lane=lane;g.x=laneWidth*lane;g.s=4048
     g.update(.4)
     const blocked=hasBarrel(4052,lane,seed)
     if(blocked)count++
     assert.equal(g.hearts,blocked?2:3)
   }
   counts.add(count)
 }
 assert.equal(counts.size,3)
})

test('Branch floors support each route and slopes converge before merging',()=>{
 const routes=makeRoute(1,269)
 assert.equal(new Set(forks.map(f=>f.length)).size,forks.length)
 for(const f of forks.slice(1)){
   const end=f.at+f.length
   for(const lane of [-1,1] as const){
     assert.equal(level(end-28,lane),level(end-28))
     assert.equal(center(end,lane),center(end))
     for(const d of [f.first,f.seal,f.last]){
       assert.equal(split(f.at+d),1)
       const item=routes.find(o=>o.s===f.at+d&&o.branch===lane&&o.kind!=='florin')
       assert.ok(item)
       if(d===f.last)assert.equal(item.kind==='gap',f.gapSide===lane)
     }
   }
 }
})

test('Pedestrians are repeatable within a run, diverse on the quays and absent at junctions',()=>{
 assert.deepEqual(population(14),population(14))
 assert.notDeepEqual(population(14),population(15))
 const actions=new Set<string>()
 for(let seed=0;seed<40;seed++){
   const people=population(seed)
   const docks=people.filter(p=>p.s>=1500&&p.s<2000)
   assert.ok(new Set(docks.map(p=>p.role)).size>=2)
   for(const p of people){
     assert.equal(split(p.s),0)
     assert.ok(p.space>laneWidth+.8)
     actions.add(p.activity)
   }
 }
 assert.equal(actions.size,5)
})

test('The Arno reuses hulls and wakes at the second water level and restores the bridge fleet',()=>{
 const scene=new T.Scene(),render=flotilla(scene,true)
 const [hulls,wakes]=scene.children as T.InstancedMesh[]
 render(260,5)
 const size=hulls.count
 for(const time of [0,23,200,490,930]){
   render(1650,time)
   assert.ok(hulls.visible&&wakes.visible&&hulls.count===wakes.count)
   for(let i=0;i<hulls.count;i++){
     const m=new T.Matrix4(),w=new T.Matrix4()
     hulls.getMatrixAt(i,m);wakes.getMatrixAt(i,w)
     const [x,y,z]=m.elements.slice(12,15)
     assert.ok(x>22&&x<35&&Math.abs(y+12.7)<.04)
     assert.ok(z< -1500&&z> -2000)
     assert.equal(x,w.elements[12]);assert.equal(z,w.elements[14])
   }
 }
 render(260,5)
 assert.equal(hulls.count,size)
})
