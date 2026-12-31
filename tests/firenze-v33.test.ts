import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {character,neighbourhood} from '../src/firenze/neighbours'
import {center,clearCrossing,makeRoute,split} from '../src/firenze/course'
import {merchants} from '../src/firenze/quarter'
import {artists} from '../src/firenze/artists'
import {wildlife} from '../src/firenze/wildlife'
import {streetLife} from '../src/firenze/life'
import {walkPose} from '../src/firenze/stride'
import {approach,dogRun} from '../src/firenze/reactions'
import {circle,exchange,transaction} from '../src/firenze/encounters'
import {joinWalk,meetings,reunion} from '../src/firenze/meetings'

test('Weight transfer is periodic, counter-rotates the torso and softens with fatigue',()=>{
 for(let i=0;i<60;i++){
   const p=character({i,role:'walker',s:1400,x:3,side:1})
   const a=walkPose(p,0,1,0),b=walkPose(p,1,1,0)
   for(const k of Object.keys(a) as (keyof typeof a)[])assert.ok(Math.abs(a[k]-b[k])<1e-10)
   assert.ok(a.pelvis*a.shoulders<0)
   const tired=walkPose({...p,fatigue:1},0,1,0)
   assert.ok(tired.lean>a.lean&&Math.abs(tired.arm)<Math.abs(a.arm))
   const idle=walkPose(p,.6,0,1)
   assert.ok(!idle.arm&&!idle.bob&&!idle.pelvis&&idle.lean>0)
 }
})

test('Horse gives earlier warning, bystanders differ and guards keep their ground',()=>{
 let moving=0
 for(let i=0;i<100;i++){
   const early=approach(i,1.14,1.5,20,true)
   assert.equal(approach(i,1.14,1.5,20,false).look,0)
   assert.equal(approach(i,.15,5,20,true).step,0)
   assert.equal(approach(i,.15,1,2.4,false).look,0)
   assert.equal(approach(i,-.8,1,20,true).look,0)
   if(early.look)moving++
   const guard=approach(i,.35,1,20,true,true)
   assert.ok(guard.straighten>0&&!guard.step)
 }
 assert.ok(moving>65&&moving<100)
 const dog=wildlife(8).find(w=>w.at===1100&&w.kind==='dog')!
 assert.ok(dogRun(dog,0,14,1).run>0)
 assert.equal(dogRun(dog,0,14,5).run,0)
})

test('Conversational turns change order, with interjections, laughter, pauses and a greeting',()=>{
 const cast=circle([{x:3,s:0},{x:4,s:0},{x:3.5,s:1}],'chat',()=>.32)
 const turns:number[]=[]
 let laughs=0,overlap=0,rest=0,longest=0
 for(let i=0;i<1800;i++){
   const t=i/30,poses=cast.map(a=>exchange(a,t))
   const lead=poses.findIndex(v=>v.emphasis>0)
   assert.ok(poses.filter(v=>v.emphasis>0).length<=1)
   if(lead!==-1&&turns.at(-1)!==lead)turns.push(lead)
   if(poses.some(v=>v.laugh>0))laughs++
   if(lead>=0&&poses.some(v=>v.interject>0))overlap++
   rest=lead<0?rest+1:0;longest=Math.max(rest,longest)
   assert.deepEqual(exchange(cast[2],t),poses[2])
   assert.equal(exchange(cast[2],t,0).emphasis,0)
 }
 assert.equal(new Set(turns).size,3)
 assert.ok(turns.some((v,i)=>i>=3&&v!==turns[i-3]))
 assert.ok(overlap&&laughs&&longest>8)
 assert.equal(exchange(cast[1],0,.5).greeting,1)
 const [a,b]=merchants(1)
 for(const speed of [10,13,20]){
   const mid=(a.s+b.s)/2
   const frame=transaction(a.part!,mid-speed,speed)
   assert.deepEqual(frame,transaction(b.part!,mid-13,13))
 }
})

test('Late arrival slows to a halt on free pavement across route variants',()=>{
 const locations=new Set<number>()
 for(let i=0;i<48;i++){
   const route=makeRoute(i%4,i),animals=wildlife(i),{reserved}=neighbourhood(i,route)
   artists(i,route,reserved,animals)
   meetings(i,route,reserved,animals,merchants(i))
   const cast=reunion(i,reserved.slice(),route,animals,false)
   assert.equal(cast.length,3)
   const {arrival:at,side}=cast[0]
   assert.ok(at&&clearCrossing(at,11)&&!split(at))
   assert.ok(!reserved.some(v=>v.side===side&&Math.abs(at-v.s)<v.radius+8))
   assert.ok(!route.some(v=>v.kind!=='florin'&&Math.abs(at-v.s)<8))
   for(const actor of cast)assert.ok(Math.abs(actor.x-center(actor.s))>2.8)
   locations.add(at)
 }
 assert.ok(locations.size>12)
 for(let dt=.65;dt<4;dt+=.01){
   const rate=(joinWalk(dt+.0001).travel-joinWalk(dt-.0001).travel)/.0002
   assert.ok(Math.abs(rate-1.19*joinWalk(dt).motion)<.001)
 }
 assert.deepEqual(joinWalk(0),{motion:0,arrival:1,travel:0})
})

test('Horse reactions change real street poses without moving obstacles or drifting on pause',()=>{
 const scene=new T.Scene(),render=streetLife(scene)
 const route=makeRoute(0,31),original=structuredClone(route)
 const snapshot=(s:number,horse:boolean)=>{
   render(s,12,center(s)+1.85,[],31,19,route,false,horse)
   return (scene.children as T.InstancedMesh[]).map(b=>{
     assert.ok(b.count<=b.instanceMatrix.count)
     const data=b.instanceMatrix.array.slice(0,b.count*16)
     assert.ok(data.every(Number.isFinite))
     return data
   })
 }
 let changed=0
 for(let at=2610;at<2870;at+=10){
   const a=snapshot(at,true)
   assert.deepEqual(a,snapshot(at,true))
   const b=snapshot(at,false)
   if(a.some((mesh,i)=>mesh.some((v,j)=>v!==b[i][j])))changed++
 }
 assert.ok(changed>5)
 assert.deepEqual(route,original)
})

test('Arcade visits cover the real gap by the reunion with a flush, initially hidden panel',async()=>{
 const {arcadePaving}=await import('../src/firenze/city')
 const scene=new T.Scene(),route=makeRoute()
 const panels=arcadePaving(scene,route,new T.BoxGeometry(),new T.MeshBasicMaterial())
 assert.equal(panels.visible,false)
 const m=new T.Matrix4()
 let floor=false
 for(let i=0;i<panels.count;i++){
   panels.getMatrixAt(i,m)
   const s=-m.elements[14]
   assert.ok(route.some(o=>o.s===s&&o.kind==='gap'&&!o.branch))
   if(s===4819)floor=true
   for(const side of [-1,1]){
     const p=new T.Vector3(0,.5,-side*.5).applyMatrix4(m)
     assert.ok(Math.abs(p.x-center(s+side))<.00001&&Math.abs(p.y)<.00001)
   }
 }
 assert.ok(floor)
})
