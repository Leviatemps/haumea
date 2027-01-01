import test from 'node:test'
import assert from 'node:assert/strict'
import {bridge,bridgeY,eyeY,heading,pace,sweeps} from '../src/shanghai/avenue'
import {Run,alight,doorPose,lane,route,safeLane,touches,walker} from '../src/shanghai/course'
import {residents,location} from '../src/shanghai/residents'
import {front,inShop,units} from '../src/shanghai/shops'

test('Shanghai · les courbes reviennent dans l’axe et les façades se rejoignent',()=>{
 for(const b of sweeps){
   assert.ok(Math.abs((heading(b.peak)-heading(b.start))*180/Math.PI-b.degrees)<1e-8)
   assert.equal(heading(b.end),heading(b.start))
 }
 for(const u of units){
   const next=units.find(v=>v.id===u.id+2)
   if(!next)continue
   const a=inShop(u,u.s+u.width/2,u.side*front)
   const b=inShop(next,next.s-next.width/2,next.side*front)
   assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.001)
 }
})

test('Shanghai · tablier de la passerelle, marches et anticipation du regard',()=>{
 for(const edge of [bridge.start,bridge.end])assert.equal(bridgeY(edge),0)
 for(let s=68;s<=118;s+=.02){
   assert.ok(Math.abs(eyeY(s+.02)-eyeY(s))<.008)
   assert.ok(Math.abs(bridgeY(s)-eyeY(s))<.18)
 }
 for(let seed=0;seed<8;seed++){
   const o=route(seed).find(a=>a.kind==='trench')!
   assert.equal(bridgeY(o.s),bridge.height)
 }
})

test('Shanghai · passager et portière, sortie progressive du bus et couloir de terrasse',()=>{
 for(let seed=0;seed<8;seed++){
   const events=route(seed),people=residents(seed,events)
   const car=events.find(o=>o.scene==='door')!
   const actor=people.find(p=>p.encounter?.hazard===car)!
   assert.ok(!alight(car,car.s-22).visible)
   for(let d=-18;d<3;d+=.1){
     const s=car.s+d,f=alight(car,s),a=location(actor,s,seed)
     assert.ok(doorPose(car,s).angle>0)
     assert.equal(a.side,f.x)
     assert.equal(a.station,f.z)
     assert.ok(!touches(car,s,0,seed))
   }
   assert.ok(touches(car,car.s-1.42,lane*car.lane,seed))
   const bus=events.find(o=>o.scene==='bus')!
   const times=new Set<number>()
   for(let i=0;i<3;i++){
     const x=walker(bus,bus.s-49,i).x
     for(let d=-48;d<0;d++){
       if(Math.abs(walker(bus,bus.s+d,i).x-x)>.025){times.add(d);break}
     }
   }
   assert.ok(times.size>=2)
   const tables=events.find(o=>o.scene==='terrace')!
   for(const side of [-1,0,1])for(const offset of [-.47,0,.47]){
     assert.equal(touches(tables,tables.s,lane*side+offset,seed),side!==safeLane(tables,seed))
   }
 }
})

test('Shanghai · arrêt en famille, déplacement synchronisé puis reprise',()=>{
 const people=residents(0,route(0))
 const index=people.findIndex(a=>a.activity==='parent')
 assert.ok(index>=0)
 for(const p of people.slice(index,index+2)){
   const t=p.meeting,rate=pace(t)
   assert.equal(location(p,t-rate*1.6).walk,0)
   assert.equal(location(p,t-rate).station,location(p,t-rate*1.6).station)
   assert.ok(location(p,t).walk>.9)
 }
})

test('Shanghai · glissade sous le canapé puis saut des colis et esquive du camion',()=>{
 for(const seed of [0,1]){
   const g=new Run(seed,325)
   assert.equal(g.next!.scene,'sofa')
   while(!g.promptNow)g.update(.02)
   g.move('down');g.update(.77)
   assert.equal(g.hearts,3)
   const skate=new Run(seed,533)
   skate.boardStart=508
   const commands:string[]=[]
   while(skate.distance<579&&!skate.done){
     if(skate.promptNow){
       commands.push(skate.next!.scene!)
       skate.move(skate.next!.kind==='beam'?'down':'up')
     }else if(skate.cue==='↔  Esquive'&&!skate.lane){
       commands.push(skate.next!.scene!)
       skate.move(skate.guidance.startsWith('→')?'right':'left')
     }
     skate.update(1/30)
   }
   assert.deepEqual(commands,['shutter','freight','lorry'])
   assert.equal(skate.hearts,3)
 }
})
