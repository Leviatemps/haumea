import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {furnish,residentialHeight,windowState,type WindowSeat} from '../src/firenze/windows'
import type {Cloth} from '../src/firenze/silk'
import {streetLife} from '../src/firenze/life'
import {center,level,split} from '../src/firenze/course'

function house(s:number,side:number,finish:number,balcony=false){
 const h=17,w=8,d=9.45,y=residentialHeight(s,side,level(s)+8)
 const edge=center(s)+side*(6+5*split(s)),x=edge+side*w*.5
 const seats:WindowSeat[]=[],clothes:Cloth[]=[],blocks:number[][]=[]
 furnish({x,y,s,w,h,d,finish,side,balcony},(...args)=>blocks.push(args.map(a=>a??0)),clothes,seats)
 return {x,y,s,w,h,d,edge,blocks,seats,clothes}
}

test('Firenze – all finishes mix shutters, and residents sit in clear openings on either wall',()=>{
 let occupied=0,lines=0
 for(let k=0;k<4;k++){
   const states=new Set(Array.from({length:12},(_,i)=>windowState(k,Math.floor(i/3),i%3)))
   assert.deepEqual(states,new Set(['O','C','A']))
   for(const at of [22,42,52,122,202,252,282,312,376,835,1295,1525,1975,3125,4900]){
     for(const side of [-1,1]){
       const {seats,x,y,d,w,h,clothes,blocks}=house(at,side,k)
       for(const seat of seats){
         const row=Math.round(((y+.05-seat.y)*768/h-142)/192)
         const col=1+Math.round((seat.nx?(seat.s-at)*seat.nx/d:(seat.x-x)/w)*512/156)
         assert.equal(windowState(k,row,col),'O')
         assert.ok(seat.y>level(at))
         occupied++
       }
       for(const piece of clothes){
         assert.ok(!piece.gate&&piece.pattern>=8&&piece.pattern<=11)
         assert.ok(Math.abs(piece.x-center(piece.s))-5*split(piece.s)>3.6)
         for(const sign of [-1,1]){
           const t=sign*.43
           const X=piece.x+(piece.side?0:t*piece.w),Z=piece.s+(piece.side?t*piece.w:0)
           const Y=piece.y+t*piece.slope!*piece.h
           assert.ok(blocks.some(([x,y,z,w])=>w===.049&&Math.hypot(X-x,Y-y,Z-z)<1e-5))
         }
         lines++
       }
     }
   }
 }
 assert.ok(occupied>20&&lines>40)
})
test('Firenze – residents keep the same pose on replay and wrap together with their houses',()=>{
 const seats=[...house(22,-1,2).seats,...house(122,1,1).seats]
 assert.equal(seats.length,2)
 const scene=new T.Scene(),render=streetLife(scene,undefined,seats)
 const batches=scene.children as T.InstancedMesh[]
 function snapshot(s:number,t:number){
   render(s,t,0,[])
   return batches.flatMap(b=>{
     assert.ok(b.count<=b.instanceMatrix.count)
     return Array.from(b.instanceMatrix.array.subarray(0,b.count*16))
   })
 }
 const start=snapshot(0,1.3)
 assert.ok(start.every(Number.isFinite))
 assert.notDeepEqual(snapshot(0,2.4),start)
 assert.deepEqual(snapshot(0,1.3),start)
 const counts=batches.map(b=>b.count)
 snapshot(5000,1.3)
 assert.deepEqual(batches.map(b=>b.count),counts)
})
