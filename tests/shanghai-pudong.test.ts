import test from 'node:test'
import assert from 'node:assert/strict'
import {Run,along,finish,gaps,robot,route,routeCount,cradle,cleaning,exit,lane,touches,safeLane} from '../src/shanghai/course'
import {bund} from '../src/shanghai/transfer'
import {at,bankAt,bowStart,bowEnd,eastStart} from '../src/shanghai/avenue'
import {location,residents} from '../src/shanghai/residents'
import {stride} from '../src/shanghai/stride'
import {acoustics} from '../src/shanghai/acoustics'

test('Shanghai · les agents restent derrière leur chariot et s’arrêtent avant le passage',()=>{
 for(let seed=0;seed<8;seed++){
   const actors=residents(seed,route(seed)).filter(p=>p.job==='cleaner')
   assert.equal(actors.length,2)
   for(const a of actors){
     const o=a.encounter!.hazard
     for(let d=-52;d<3;d+=.25){
       const s=o.s+d,f=cleaning(o,s),v=location(a,s,seed)
       assert.equal(v.station,f.worker)
       assert.ok(Math.abs(v.station-f.z-.86)<1e-6)
       assert.ok(!touches(o,s,safeLane(o,seed)*lane,seed))
       if(d>=-11)assert.equal(v.walk,0)
     }
     assert.ok(touches(o,o.s+.86,a.x,seed))
   }
 }
})

test('Shanghai · nacelles et panneaux laissent exactement une voie aux positions annoncées',()=>{
 for(let seed=0;seed<routeCount;seed++){
   const g=new Run(seed,exit)
   for(const o of g.obstacles.filter(o=>o.kind==='platform'||o.kind==='solar')){
     const x=lane*o.lane
     if(o.kind==='platform'){
       assert.ok(Math.abs(cradle(o,o.s-50).x-cradle(o,o.s-16).x)>2)
       assert.equal(cradle(o,o.s-16).x,cradle(o,o.s).x)
     }
     for(const side of [-1,0,1])for(const offset of [-.25,0,.25]){
       assert.equal(touches(o,o.s,lane*side+offset,seed),side!==o.lane)
     }
     const trail=g.tokens.filter(t=>t.s>o.s-12&&t.s<o.s)
     assert.ok(trail.length&&trail.every(t=>t.x===x))
   }
 }
})

test('Shanghai · 32 parcours complets avec gestes séparés, sans perdre de cœur',()=>{
 const layouts=new Set()
 for(let seed=0;seed<routeCount;seed++){
   const g=new Run(seed)
   layouts.add(JSON.stringify(g.obstacles.map(o=>[o.s,o.kind,o.lane])))
   let signal='',delay=0,acted=false
   for(let i=0;i<8300&&!g.done;i++){
     const dt=[1/30,.05,.024,1/15,1/55][i%5]
     const text=g.guidance
     if(text!==signal){acted=false;signal=text;delay=0}
     if(delay>=.235&&!acted){
       acted=true
       if(text==='Accroche')g.grip(true)
       if(text==='Relâche')g.grip(false)
       if(text==='↑  Saute !'||text==='↑  Encore !')g.move('up')
       if(text==='↓  Glisse !')g.move('down')
       if(g.cue==='↔  Esquive')g.move(text.startsWith('→')?'right':'left')
     }
     delay+=dt;g.update(dt)
     assert.equal(g.hearts,3,seed+' · '+g.hit+' à '+g.distance)
   }
   assert.equal(g.distance,bund+3300)
 }
 assert.equal(layouts.size,32)
})

test('Shanghai · transfert de poids, changement d’appui et réception sans dérive',()=>{
 const g=new Run(0,exit+7)
 g.move('right');g.update(.09)
 assert.ok(stride(g,0).tilt>0)
 g.move('left');g.update(.11)
 assert.ok(stride(g,0).tilt<0)
 g.move('up');g.update(.67)
 assert.ok(g.recovery>0)
 g.update(.08)
 const pose=stride(g,0)
 assert.ok(pose.settle>.5)
 g.update(0)
 assert.deepEqual(stride(g,0),pose)
 g.update(.35)
 assert.equal(stride(g,0).settle,0)
})

test('Shanghai · ville spatialisée, cabine isolée et ralentissement du treuil',()=>{
 const mix=(s:number,seed=0)=>acoustics(new Run(seed,s))
 assert.ok(mix(64).ambient>mix(10).ambient)
 assert.equal(mix(64).pan,-mix(64,1).pan)
 assert.ok(mix(875).square<mix(748).square)
 assert.equal(mix(912).ambient,0)
 assert.ok(mix(exit+9).mechanism>0)
 assert.equal(mix(exit+31).mechanism,0)
})

test('Shanghai · le pont du Dragon rejoint les toits sans décaler les voies',()=>{
 assert.equal(bowStart,along(2400))
 assert.equal(bowEnd,along(2560))
 for(const x of [-lane,0,lane]){
   for(const z of [bowStart,bowEnd]){
     const centre=at(z)
     assert.equal(bankAt(z),0)
     assert.deepEqual(at(z,x),{x:centre.x+x,z:centre.z,a:0})
     assert.ok(Math.abs(centre.x-at(bowStart).x)<1e-6)
     assert.ok(Math.abs(at(z-.01,x).a-at(z+.01,x).a)<.00001)
   }
   for(let z=bowStart;z<bowEnd;z+=.5){
     const q=at(z),p=at(z,x)
     assert.ok(Math.abs(Math.hypot(p.x-q.x,p.z-q.z)-Math.abs(x))<1e-6)
     assert.ok(at(z+.5,x).z>p.z)
   }
 }
 assert.ok(Math.abs(at(along(2480)).x-at(bowStart).x-26)<.001)
 assert.equal(new Run(0,finish).speed*3.6,96)
})

test('Shanghai · robots arrêtés à temps et pièces accessibles sur chaque toit de Pudong',()=>{
 for(let seed=0;seed<routeCount;seed++){
   const g=new Run(seed,2000)
   const robots=g.obstacles.filter(o=>o.scene==='robot')
   assert.equal(robots.length,3)
   for(const o of robots){
     assert.ok(robot(o,o.s-28).rolling)
     assert.deepEqual(robot(o,o.s-16),robot(o,o.s))
     assert.ok(touches(o,o.s,o.lane*lane,seed))
     assert.ok(!touches(o,o.s,safeLane(o,seed)*lane,seed))
   }
   for(const t of g.tokens)if(t.s>=2000)
     assert.ok(!gaps.some(gap=>t.s>=gap.start&&t.s<gap.end))
 }
})

test('Shanghai · au chantier, le second saut permet de franchir les 16 mètres',()=>{
 for(const twice of [false,true]){
   const g=new Run(0,2652)
   g.move('up')
   while(g.distance<2662)g.update(1/60)
   if(twice)g.move('up')
   while(g.distance<2676)g.update(1/60)
   assert.equal(g.hearts,twice?3:2)
 }
})

test('Shanghai · Pudong conserve le métrage dans les courbes et trois quarts de tour',()=>{
 assert.deepEqual(at(eastStart),{x:0,z:eastStart,a:0})
 for(const [a,b,sign] of [[1782,1818,-1],[2578,2608,1],[2608,2638,-1]]){
   assert.ok(Math.abs(at(along(b)).a-at(along(a)).a-sign*Math.PI/2)<1e-7)
 }
 for(let z=eastStart;z<along(finish);z+=.25){
   const q=at(z),r=at(z+.25)
   assert.ok(Math.abs(Math.hypot(q.x-r.x,q.z-r.z)-.25)<.00001)
   assert.ok(Math.abs(r.a-q.a)<.02)
   for(const side of [-7,7])assert.ok(at(z+.25,side).z>at(z,side).z)
 }
 assert.ok(bankAt(along(2430))<0&&bankAt(along(2480))>0&&bankAt(along(2530))<0)
 for(const [a,b] of [[2180,2232],[2728,2784]]){
   const p=at(along(a)),q=at(along(b))
   assert.ok(Math.abs(Math.hypot(p.x-q.x,p.z-q.z)-(b-a))<1e-6)
 }
})
