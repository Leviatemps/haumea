import test from 'node:test'
import assert from 'node:assert/strict'
import {queue,riding,pedalFoot} from '../src/shanghai/mobility'
import {route,obstacleX,lane,touches} from '../src/shanghai/course'
import {crossingX,pedestrianGreen} from '../src/shanghai/avenue'

test('Shanghai · les files freinent en cascade sans se chevaucher',()=>{
 for(const side of [-1,1]){
   const brakes=new Set<number>()
   for(let j=0;j<3;j++){
     let previous=Infinity,braking=false
     for(let i=-810;i<140;i++){
       const t=i/10
       const v=queue(t,j,side)
       if(!braking&&v.braking)brakes.add(i)
       braking=v.braking
       assert.ok(side*v.x<=previous&&side*v.x>7.7)
       previous=side*v.x
       if(j>0)assert.ok((v.x-queue(t,j-1,side).x)*side>6)
       else if(t>=pedestrianGreen&&t<=5)assert.ok(v.travel===0)
     }
   }
   assert.equal(brakes.size,3)
   assert.ok(queue(8,0,side).travel>0)
   assert.ok(queue(8,1,side).braking)
 }
})

test('Shanghai · le guidon suit la trajectoire, les deux-roues gardent les mêmes voies sûres',()=>{
 for(let seed=0;seed<8;seed++){
   for(const o of route(seed).filter(o=>o.kind==='scooter'||o.kind==='bike')){
     for(let i=-450;i<=50;i++){
       const s=o.s+i/10,v=riding(o,s)
       assert.equal(v.x,obstacleX(o,s))
       const a=riding(o,s-.01),b=riding(o,s+.01)
       const cross=(b.x-a.x)*Math.cos(v.yaw)-(b.z-a.z)*Math.sin(v.yaw)
       assert.ok(Math.abs(cross)<.00001)
       if(Math.abs(i)<8)for(const k of [-1,0,1]){
         assert.equal(touches(o,s,lane*k,seed),k===(o.kind==='bike'?o.lane:0))
       }
     }
   }
 }
})

test('Shanghai · pédales opposées, pied au sol à l’arrêt et reprise après le passage',()=>{
 for(const seed of [0,1]){
   const o=route(seed).find(o=>o.kind==='bike')!
   for(let i=-300;i<=110;i++){
     const v=riding(o,o.s+i/10)
     const a=pedalFoot(v.pedal,-o.lane,v.stopped),b=pedalFoot(v.pedal,o.lane,0)
     assert.ok(Math.abs(a.y+b.y-.664)<1e-8&&Math.abs(a.z+b.z)<1e-8)
     assert.ok(a.ankleY>.09)
     if(Math.abs(i)<=40){
       assert.ok(Math.abs(a.ankleY-.091)<1e-6)
       assert.ok(v.travel===0)
     }
   }
   for(const kind of ['bike','taxi']){
     const x=(t:number)=>o.lane*crossingX(kind,o.lane,t)
     for(let i=-450;i<110;i++){
       const t=i/10
       assert.ok(x(t)>=x(t+.1))
       assert.ok(Math.abs(x(t+.1)+x(t-.1)-2*x(t))<.001)
     }
   }
 }
})
