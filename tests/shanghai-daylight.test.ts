import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4} from 'three'
import {at} from '../src/shanghai/avenue'
import {along,entry,exit,finish,height} from '../src/shanghai/course'
import {bund} from '../src/shanghai/transfer'
import {streetZ,receivers,shadowOutline,sunSlope} from '../src/shanghai/daylight'

test('Shanghai · une ombre garde sa direction aux deux virages',()=>{
 for(const s of [12,128,155,322,350]){
   const q=at(s)
   const m=new Matrix4().makeRotationY(-q.a).setPosition(q.x,1,-q.z)
   const pts=shadowOutline(m,0)
   assert.equal(pts.length,6)
   for(const axis of ['x','z'] as const){
     const center=(Math.min(...pts.map(p=>p[axis]))+Math.max(...pts.map(p=>p[axis])))/2
     assert.ok(Math.abs(center-q[axis]+sunSlope[axis])<1e-8)
   }
 }
})

test('Shanghai · le soubassement ne projette aucune ombre sur le toit',()=>{
 const below=new Matrix4().makeScale(5,30,3).setPosition(0,20,-481)
 assert.deepEqual(shadowOutline(below,height),[])
 const tower=new Matrix4().makeScale(6,80,8).setPosition(0,40,-481)
 const visible=new Matrix4().makeScale(6,16,8).setPosition(0,height+8,-481)
 assert.deepEqual(shadowOutline(tower,height),shadowOutline(visible,height))
})

test('Shanghai · le sol des voies de jour reste dans sa zone de projection',()=>{
 // The nocturnal deck has a dedicated material outside the daylight atlas.
 for(let s=0;s<=Math.min(3000,finish);s++){
   if(s>=entry&&s<exit)continue
   const zone=s<entry?receivers.street:s<=bund?receivers.roof:receivers.bridge
   for(const side of [-5,0,5]){
     const q=at(along(s),side)
     assert.ok(q.x>=zone.x&&q.x<zone.x+zone.width/zone.scale,String(s))
     if(s<entry)q.z=streetZ(q.z)
     assert.ok(q.z>=zone.z&&q.z<zone.z+zone.depth/zone.scale,String(s))
   }
 }
})
