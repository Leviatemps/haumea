import test from 'node:test'
import assert from 'node:assert/strict'
import {finish,makeRoute,districts as names} from '../src/firenze/course'
import {districts,quarter,impressions,rutEdges,roadUV,patchData,type Mark} from '../src/firenze/patina'
import {brokenCourse,smokeStain} from '../src/firenze/roofs'

test('Firenze V25 – stable street wear stays inside its own deck, including forks',()=>{
 assert.equal(quarter(281,-1),2)
 assert.equal(quarter(281,1),3)
 assert.equal(quarter(367,0),3)
 const seen=new Set<Mark>()
 for(let s=1;s<finish;s+=2){
   for(const b of [-1,0,1] as const)for(const timber of [true,false]){
     const w=b?6.65:7.1,marks=impressions(s,b,w,timber)
     if(s%31===1)assert.deepEqual(marks,impressions(s,b,w,timber))
     for(const m of marks){
       assert.ok(m.w>0&&Math.abs(m.dx)+m.w/2<=w/2)
       assert.ok(m.d>0&&Math.abs(m.ds)+m.d/2<=1)
       if(timber)assert.notEqual(m.kind,'pool')
       if(b||timber)assert.notEqual(m.kind,'rut')
       seen.add(m.kind)
     }
   }
 }
 assert.equal(seen.size,16)
 const cells=new Set<string>()
 for(const k of seen)for(let variant=0;variant<4;variant++){
   const [u,v,wet]=roadUV(k,variant)
   assert.ok(u>=0&&v>=0&&u+.125<=1&&v+.125<=1)
   assert.equal(wet,Number(k==='pool'))
   cells.add([u,v].join())
 }
 assert.equal(cells.size,seen.size*4)
})

test('Each district has its own wear profile and wheel tracks stay paired',()=>{
 assert.equal(districts.length,names.length)
 const counts=districts.map(()=>0)
 let pairs=0
 for(let s=1;s<finish;s+=2){
   const marks=impressions(s,0,7.1,false)
   counts[quarter(s,0)]+=marks.length
   const tracks=marks.filter(m=>m.kind==='rut')
   if(!tracks.length)continue
   pairs++
   assert.equal(tracks.length,2)
   assert.ok(Math.abs(tracks[1].dx-tracks[0].dx-1.64)<1e-6)
   if(s%22<21&&quarter(s,0)===quarter(s+2,0)){
     const next=impressions(s+2,0,7.1,false).filter(m=>m.kind==='rut')
     assert.deepEqual(next.map(m=>m.dx),tracks.map(m=>m.dx))
   }
 }
 assert.ok(pairs>100)
 assert.ok(counts[2]>counts[4]*2&&counts[3]>counts[9]*2)
})

test('Roof damage leaves ridges and jump edges intact, soot stays local',()=>{
 const holes=makeRoute().filter(o=>o.kind==='gap'&&o.s<600)
 assert.ok(brokenCourse(11.4,-1.62)&&brokenCourse(19.1,2.52)&&brokenCourse(535.4,2.5))
 for(let i=0;i<1800;i++){
   const s=(i+.5)/3
   assert.equal(brokenCourse(s,0),false)
   if(holes.some(o=>Math.abs(s-o.s)<2))
     for(let x=-4;x<4;x+=.25)assert.equal(brokenCourse(s,x),false)
 }
 const stack=[{s:12,x:3}]
 assert.equal(smokeStain(12,3,[]),1)
 assert.equal(smokeStain(12,-3,stack),1)
 assert.equal(smokeStain(15,3,stack),1)
 assert.ok(smokeStain(12,3,stack)<smokeStain(14,3,stack))
})

test('Wheel marks fade at discontinuities and meet across adjacent panels',()=>{
 const tracks=new Set([217,219,221,223,225,229])
 assert.deepEqual(rutEdges(219,tracks),[1,0])
 assert.deepEqual(rutEdges(221,tracks),[0,1])
 assert.deepEqual(rutEdges(223,tracks),[1,1])
 assert.deepEqual(rutEdges(225,tracks),[1,0])
 assert.deepEqual(rutEdges(229,tracks),[0,0])
})

test('Sparse deposits leave clear stretches, vary in appearance and stay off the centreline',()=>{
 for(const b of [-1,0,1] as const){
   let last=-10,count=0
   const cells=new Set<string>()
   for(let s=1;s<finish;s+=2){
     const marks=impressions(s,b,7,false).filter(m=>m.kind!=='rut')
     assert.ok(marks.length<=1)
     for(const m of marks){
       assert.ok(s-last>=6)
       assert.ok(Math.abs(m.dx)>m.w*.5)
       last=s;count++
       const [u,v,a,z]=patchData(m.kind,s+m.ds,m.dx,new Set())
       assert.ok(Math.abs(a)<=1&&a===z)
       assert.equal(a<0,m.kind==='pool')
       cells.add([u,v].join())
     }
   }
   assert.ok(count>100&&count<350)
   assert.ok(cells.size>45)
 }
})
