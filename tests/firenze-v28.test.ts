import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {followDog,household,overShoulder,shutter,snap,workShift} from '../src/firenze/daily'
import {windowLinen} from '../src/firenze/windowLinen'
import {passBall,neighbourhood,chaseBall} from '../src/firenze/neighbours'
import {center,laneWidth,makeRoute} from '../src/firenze/course'
import {streetLife} from '../src/firenze/life'
import {wildlife} from '../src/firenze/wildlife'

test('Households vary between runs, remain stable at pause and open both leaves progressively',()=>{
 const day=household(315,777)
 assert.deepEqual(day,household(315,777))
 const plans=Array.from({length:200},(_,i)=>household(315,i))
 assert.equal(new Set(plans.map(d=>d.activity)).size,4)
 for(const h of plans){
   let last=0
   for(let i=0;i<200;i++){
     const seconds=2-i/60
     const {angle,reach}=shutter(h,seconds,h.first)
     assert.ok(angle>=last&&angle<=Math.PI&&reach>=0&&reach<=1)
     assert.ok(angle>=shutter(h,seconds,-h.first).angle)
     last=angle
   }
   assert.ok(last>2.6)
 }
})

test('Linen corners follow both hands with a delayed wave at the hem and reuse a single mesh',()=>{
 const scene=new T.Scene(),sheets=windowLinen(scene),day=household(17,21)
 const mesh=scene.children[0] as T.Mesh
 const pos=mesh.geometry.attributes.position
 const matrix=new T.Matrix4()
 const t=day.period*3-day.phase+.27
 const frame=(time:number)=>{
   sheets.hang(matrix,day,time);sheets.finish()
   for(const c of [0,12]){
     assert.ok(Math.abs(pos.getY(c)-(.158+.248*snap(day,time)))<1e-6)
     assert.ok(Math.abs(pos.getZ(c)-(.452+.085*snap(day,time)))<1e-6)
   }
   return pos.getZ(18*13)
 }
 const first=frame(t)
 assert.ok(frame(t+.31)>first)
 assert.equal(first,frame(t))
 assert.ok(mesh.geometry.attributes.normal.array.every(Number.isFinite))
 sheets.finish()
 assert.equal(mesh.visible,false)
 assert.equal(scene.children.length,1)
})

test('Dogs stay with selected walkers, hesitate then catch up outside the playable lanes',()=>{
 let owners=0,pairs=0
 for(let seed=0;seed<60;seed++){
   let prev=-200
   for(const a of neighbourhood(seed).people){
     if(a.companion?.seat===0)pairs++
     if(!a.dog)continue
     owners++
     assert.equal(a.companion?.seat,0)
     assert.ok(a.s-prev>=185&&a.space!-.09>laneWidth+.8)
     prev=a.s
     for(const time of [2.4,1.3,1,.6,.4,0,-1]){
       const f=followDog(time,a.pace!,a.i)
       assert.ok(f.pace>0&&f.lag>=1&&f.lag<1.6)
     }
   }
 }
 assert.ok(owners>pairs*.16&&owners<pairs*.5)
 assert.ok(followDog(1.2,1,0).pace<1&&followDog(.4,1,0).pace>1)
})

test('Children receive skew passes at the same contact point and keep the ball on the pavement',()=>{
 const g=neighbourhood(11).people.find(a=>a.game)!.game!
 for(let n=0;n<10;n++){
   const t=n*g.period-g.phase+.000001
   const ball=passBall(g,t)
   assert.ok(Math.abs(ball.across-passBall(g,t-.000002).across)<.00001)
   assert.ok(Math.abs(ball.across-chaseBall(g,ball.from,t).across)<.00001)
   assert.ok(g.space+ball.across>laneWidth+1&&ball.across<=.38)
 }
})

test('Work pauses and shoulder glances have individual timing and no frame state',()=>{
 const motions=Array.from({length:150},(_,i)=>workShift(43,i*.05))
 assert.ok(motions.some(a=>a.active===0)&&motions.some(a=>a.hammer>.96))
 assert.notDeepEqual(workShift(3,2),workShift(8,2))
 assert.equal(overShoulder(3,8),0)
 assert.equal(overShoulder(.2,8),1)
 assert.equal(overShoulder(-1,8),0)
})

test('Street, shutters, market and games share bounded render pools and return to the same pose',()=>{
 const scene=new T.Scene()
 const seats=Array.from({length:6},(_,i)=>({x:6,y:3,s:1005+13*i,nx:-1,id:315+i,width:1.2,height:2.1,hinged:true}))
 const render=streetLife(scene,undefined,seats)
 for(const seed of [0,11,27,83]){
   const animals=wildlife(seed),route=makeRoute(0,seed)
   const frame=(s:number)=>{
     render(s,12.8,center(s),animals,seed,14,route)
     for(const b of scene.children as T.InstancedMesh[]){
       assert.ok(b.count<=b.instanceMatrix.count,'capacity at '+s)
       assert.ok(b.instanceMatrix.array.subarray(0,b.count*16).every(Number.isFinite))
     }
   }
   frame(1007)
   const pose=()=> (scene.children as T.InstancedMesh[]).map(b=>b.instanceMatrix.array.slice(0,b.count*16))
   const before=pose()
   for(const s of [6,212,340,611,634,1000,1012,1030,1049,1097,1134,1235,1310,1390,2073,2121,4642,4987])frame(s)
   frame(1007)
   assert.deepEqual(pose(),before)
 }
})
