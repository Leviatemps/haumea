import test from 'node:test'
import assert from 'node:assert/strict'
import {aircraft,bund,doorLatch,doorTravel,duration,flightMix,passenger,river,takeoff,touchdown} from '../src/shanghai/transfer'
import {FlightAudio,contacts} from '../src/shanghai/flightAudio'
import {Run} from '../src/shanghai/course'

test('Shanghai · portes verrouillées en vol et approche tangentielle des deux héliports',()=>{
 assert.equal(aircraft(0).forward,4)
 assert.equal(aircraft(duration).forward,river-4)
 for(let i=0;i<=duration*120;i++){
   const t=i/120,v=aircraft(t),prev=aircraft(t-1/120)
   assert.ok(v.forward>=prev.forward-1e-8)
   assert.ok(Math.abs(v.altitude-prev.altitude)<.1)
   assert.ok(Math.abs(v.bank-prev.bank)<.01)
   assert.ok(Math.abs(v.yaw-prev.yaw)<.01)
   if(t<=takeoff||t>=touchdown){
     assert.ok(Math.abs(v.altitude)<1e-8)
     assert.equal(v.lateral,0)
     assert.ok(Math.abs(v.pitch)+Math.abs(v.bank)<1e-6)
   }else{
     assert.ok(v.altitude>0&&v.altitude<33)
     assert.equal(v.door,0)
     assert.ok(passenger(t).hidden)
     if(v.forward-prev.forward>.02)
       assert.ok(Math.abs(Math.atan2(v.lateral-prev.lateral,v.forward-prev.forward)-v.yaw)<.002)
   }
 }
})

test('Shanghai · la cabine est ouverte pendant chaque appui, le coureur rejoint les deux pistes',()=>{
 assert.equal(passenger(0).z,0)
 assert.equal(passenger(duration).z,river)
 for(let t=0;t<=doorLatch+doorTravel;t+=1/60){
   const a=passenger(t),b=passenger(duration-t)
   assert.ok(Math.abs(a.x-b.x)+Math.abs(a.step-b.step)+Math.abs(a.z+b.z-river)<1e-7)
   assert.ok(Math.abs(a.turn+b.turn)<1e-7)
   if(a.step>0&&a.step<.675){
     assert.equal(aircraft(t).door,1)
     assert.equal(aircraft(duration-t).door,1)
   }
   if(a.x>.48)assert.equal(a.crouch,1)
 }
})

test('Shanghai · un son par contact, aucun doublon après une pause ou un vol passé',()=>{
 for(const skip of [false,true]){
   let plays=0
   const node={connect(){return node},gain:{setTargetAtTime(){}},pan:{},start(){plays++},stop(){}}
   const ctx={createBuffer:(_:number,n:number)=>({getChannelData:()=>new Float32Array(n)}),
     createGain:()=>node,createBufferSource:()=>({...node}),createStereoPanner:()=>node}
   const sound=new FlightAudio(ctx as unknown as AudioContext,node as unknown as GainNode)
   const g=new Run(0,bund)
   const draw=()=>sound.update(g,flightMix(g.distance,g.transfer))
   draw()
   const before=plays
   if(skip)g.skipFlight()
   while(g.airborne){g.update(1/15);draw();draw()}
   draw()
   assert.equal(plays-before,skip?0:contacts.length)
 }
 assert.equal(flightMix(bund+60,duration).level,0)
 assert.equal(flightMix(bund-85,0).wind,0)
})
