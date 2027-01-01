import test from 'node:test'
import assert from 'node:assert/strict'
import {Run,lane,route} from '../src/shanghai/course'
import {doors,metroX,station,stationEnd} from '../src/shanghai/metroPath'
import {location,residents} from '../src/shanghai/residents'
import {doorTravel,trainShift,railSignal,stop,closing,departure,platformCues,platformCueIndex} from '../src/shanghai/lineTwo'

test('Shanghai · arrêt complet avant ouverture et départ après fermeture',()=>{
 const messages=new Set()
 for(let s=station;s<stationEnd;s+=.05){
   messages.add(railSignal(s))
   const shift=trainShift(s),u=doorTravel(s)
   assert.ok(u>=0&&u<=1)
   if(u>0)assert.equal(shift,0)
   assert.ok(shift>=trainShift(s+.05)&&shift-trainShift(s+.05)<.06)
   assert.ok(Math.abs(doorTravel(s+.05)-u)<.006)
   if(doors.some(d=>Math.abs(s-d)<12))assert.equal(u,1)
 }
 assert.equal(messages.size,5)
 assert.equal(doorTravel(stop),0)
 assert.equal(doorTravel(closing),1)
 assert.equal(doorTravel(departure),0)
})

test('Shanghai · accès des voyageurs, trois voies libres dans chaque vestibule',()=>{
 for(let seed=0;seed<8;seed++){
   const guests=residents(seed,route(seed)).filter(p=>p.exchange)
   assert.equal(guests.length,4)
   for(const p of guests){
     const {door,enter}=p.exchange!
     const a=location(p,door-48),b=location(p,door)
     assert.equal(a.x<3.225,enter)
     assert.equal(b.x>3.225,enter)
     for(let s=door-48;s<door+12;s+=.1){
       const v=location(p,s)
       if(Math.abs(v.x-3.225)<.33)assert.equal(doorTravel(s),1)
       for(const x of [-lane,0,lane]){
         assert.ok(Math.hypot(metroX(s,x)-v.x,s-v.station)>.66)
       }
     }
   }
 }
})

test('Shanghai · les annonces et signaux ne se répètent ni en pause ni à basse fréquence',()=>{
 for(const fps of [15,30,60,120]){
   const g=new Run(0,station-6),heard:number[]=[]
   while(g.distance<stationEnd){
     const before=g.distance
     g.hearts=3
     g.update(1/fps)
     const index=platformCueIndex(before,g.distance)
     if(index>=0)heard.push(index)
     assert.equal(platformCueIndex(g.distance,g.distance),-1)
   }
   assert.deepEqual(heard,platformCues.map((_,i)=>i))
   assert.equal(platformCueIndex(stationEnd,station),-1)
 }
})
