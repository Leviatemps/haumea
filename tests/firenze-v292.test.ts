import test from 'node:test'
import assert from 'node:assert/strict'
import {Footfalls,Footing,type Surface} from '../src/firenze/footfalls'
import {Dispatch,wire} from '../src/firenze/course'

function setup(){
 const g=new Dispatch(0)
 g.items=[]
 const events:{offset:number,gain:number,side:number,stopped:boolean}[]=[]
 const feet=new Footfalls((gain,side,rate,offset,length)=>{
   assert.ok(offset>=0&&offset+length<=10.2)
   const cue={offset,gain,side,stopped:false}
   events.push(cue)
   return ()=>{cue.stopped=true}
 })
 function tick(dt:number,phase=-1,floor:Surface='tile'){
   g.update(dt)
   feet.update(g,phase,floor,g.time)
 }
 return {g,events,tick}
}

test('Both branches follow their own deck, common ramps, missing panels and deposits',()=>{
 const map=new Footing()
 map.panel(247,0,'stone')
 map.panel(249,-1,'stone')
 map.panel(249,1,'wood')
 map.deposit(249,-1,-5,{dx:0,ds:.3,w:.8,d:.8,kind:'mud'})
 assert.equal(map.at(247.9,1,1),'stone')
 assert.equal(map.at(248,-1,-5),'stone')
 assert.equal(map.at(249.4,-1,-5),'earth')
 assert.equal(map.at(249.4,-1,-3),'stone')
 assert.equal(map.at(249.4,1,5),'wood')
 assert.equal(map.at(250,1,5),undefined)
})

for(const fps of [20,30,60,120])test('Two boot contacts per sprint loop, no extra beat at wrap or idle at '+fps+' fps',()=>{
 const {tick,events}=setup()
 for(let i=0;i<fps*5;i++)tick(1/fps,(2*i/fps)%1)
 assert.equal(events.length,20)
 for(let i=1;i<events.length;i++){
   assert.notEqual(events[i-1].offset,events[i].offset)
   assert.equal(events[i-1].side,-events[i].side)
 }
 tick(.3);tick(.3);tick(.3,.4)
 assert.equal(events.length,20)
})

test('Double jump plays cloth twice, strikes only on takeoff and landing, and hits harder',()=>{
 function leap(double:boolean){
   const {g,tick,events}=setup()
   g.input('up')
   for(let i=0;i<20;i++)tick(.02)
   if(double){g.input('up');tick(.02);g.input('up')}
   while(g.jumpTime)tick(.02,-1,'wood')
   assert.deepEqual(events.filter(e=>e.offset>=4.8&&e.offset<5.8).map(e=>e.offset),double?[4.8,5.3]:[4.8])
   const boots=events.filter(e=>e.offset<4.8)
   assert.equal(boots.length,2)
   assert.ok(boots[0].offset<1.2&&boots[1].offset>=2.4&&boots[1].offset<3.6)
   return events.at(-1)!.gain
 }
 assert.ok(leap(false)<leap(true))
})

test('A slide switches textures mid-skid and fades on interruption',()=>{
 const {g,tick,events}=setup()
 g.input('down')
 tick(.02);tick(.1)
 assert.equal(events.length,1)
 tick(.02,-1,'stone')
 assert.ok(events[0].stopped&&events[1].offset>7.5)
 g.input('up')
 tick(.02)
 assert.ok(events[1].stopped)
 g.input('down')
 while(g.jumpTime)tick(.02,-1,'earth')
 assert.ok(events.at(-1)!.offset>=9.3)
})

test('No boot strikes while riding the cable',()=>{
 const {g,tick,events}=setup()
 g.s=wire.launch
 g.input('up')
 assert.ok(g.tookWire)
 while(g.s<wire.catch)tick(.02)
 const total=events.length
 while(g.onWire)tick(.02)
 assert.equal(events.length,total)
 while(g.flying)tick(.02)
 assert.equal(events.length,total+2)
})
