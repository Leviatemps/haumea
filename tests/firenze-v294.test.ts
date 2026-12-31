import test from 'node:test'
import assert from 'node:assert/strict'
import {center,Dispatch} from '../src/firenze/course'
import {merchants} from '../src/firenze/quarter'
import {transaction} from '../src/firenze/encounters'
import {passer,counterReaction,dogRun,flightLine,horseLook} from '../src/firenze/reactions'
import {wildlife} from '../src/firenze/wildlife'

test('Nearby walkers can ignore, look, startle or step back, without per-frame randomness',()=>{
 const ways=new Set<string>()
 for(let id=0;id<200;id++){
   const p=passer(id,.1,1)
   ways.add(p.step?'step':p.startle?'startle':p.look?'watch':'none')
   assert.deepEqual(p,passer(id,.1,-1))
   for(const [t,x] of [[.1,4],[1,1],[-1,1]])assert.deepEqual(passer(id,t,x),{look:0,step:0,startle:0})
 }
 assert.equal(ways.size,4)
})

test('Merchant and buyer keep hold of their goods before reacting together',()=>{
 const [seller,buyer]=merchants(1)
 const scene=seller.part!.scene
 assert.equal(scene,buyer.part!.scene)
 const id=Math.round(scene.phase*65536)
 const response=(s:number,lane:number)=>counterReaction(id,(seller.s-s)/13,seller.x-center(s)-lane*1.95)
 assert.ok(response(1003,1).guard>.7)
 assert.equal(response(1003,-1).attention,0)
 for(let s=980;s<1015;s+=.1){
   const {coin,goods,sold}=transaction(seller.part!,s)
   if(response(s,1).guard>0)assert.ok(sold&&coin===0&&goods===0)
 }
})

test('A dog runs a few metres along the edge, with a limited bark window on the near side',()=>{
 const dog=wildlife(8).find(w=>w.at===1100&&w.kind==='dog')!
 const speed=14
 for(const fps of [20,30,60,120]){
   let previous=0,barks=0
   for(let frame=0;frame<fps*3;frame++){
     const d=speed*(1-frame/fps)
     const pose=dogRun(dog,d,speed,1.8)
     assert.ok(pose.run>=previous&&pose.run<=5.4)
     assert.equal(dogRun(dog,d,speed,5).bark,false)
     assert.equal(dogRun({...dog,manner:.88},d,speed,1.8).run,0)
     if(pose.bark)barks++
     previous=pose.run
   }
   assert.ok(previous>4&&barks/fps>.22&&barks/fps<.36)
 }
})

test('Individual pigeons can peel off in either direction and horses relax after the encounter',()=>{
 const flights=wildlife(8).filter(w=>w.kind==='pigeon').flatMap(w=>w.members.map(p=>flightLine(p,w.direction)))
 assert.ok(flights.some(l=>l.forward<0)&&flights.some(l=>l.forward>3))
 assert.ok(flights.every(l=>l.across>0))
 for(let i=0;i<30;i++){
   for(const [t,x] of [[2,0],[.3,9],[-.4,1]])assert.deepEqual(horseLook(i,t,x),{turn:0,lift:0,ear:0})
   const horse=horseLook(i,.3,1)
   assert.ok(horse.lift>0&&horse.ear>0&&horse.turn<=.5)
 }
})

test('The market walk reaches the dog with three hearts via left, right, left, right',()=>{
 for(const fps of [20,30,60,120]){
   const g=new Dispatch(1)
   g.s=977
   while(g.s<1115&&!g.ended){
     const aim=g.s<994||g.s>=1027&&g.s<1052?-1:1
     if(g.lane!==aim)g.input(aim>g.lane?'right':'left')
     g.update(1/fps)
   }
   assert.equal(g.hearts,3)
 }
})
