import test from 'node:test'
import assert from 'node:assert/strict'
import {Run,district,entry,finish,floor,lane,route} from '../src/shanghai/course'
import {boarding,leaving,doors,station,stationEnd,depth,metroX,carCenter} from '../src/shanghai/metroPath'
import {residents} from '../src/shanghai/residents'

test('Shanghai · 400 m de métro entre skate et ascenseur, allée de 144 m',()=>{
 assert.equal(stationEnd-station,400)
 assert.equal(entry-stationEnd,16)
 assert.equal(finish,3000)
 assert.equal(leaving-boarding,144)
 assert.equal(floor(station),0)
 assert.equal(floor(stationEnd),0)
 for(let s=station+.25;s<stationEnd;s+=.25){
   assert.ok(floor(s)<0&&floor(s)>=-depth)
   assert.ok(Math.abs(floor(s)-floor(s-.25))<.106)
   if(s>=boarding&&s<leaving)assert.match(district(s),/rame/)
 }
})

test('Shanghai · les voies franchissent chaque porte sans couper la paroi ni les sièges',()=>{
 for(const x of [-lane,0,lane]){
   for(let s=station;s<stationEnd;s+=.05){
     const u=metroX(s,x)
     assert.ok(Math.abs(u-metroX(s+.05,x))<.023)
     if(Math.abs(u-(carCenter-2.125))<.43)assert.ok(doors.some(d=>Math.abs(s-d)<5.9))
     if(s>boarding+10&&s<leaving-10)assert.ok(Math.abs(u-carCenter)<1)
   }
 }
 for(let seed=0;seed<8;seed++){
   const hazards=route(seed).filter(o=>o.rail)
   assert.equal(hazards.length,11)
   assert.ok(hazards.every(o=>floor(o.s)===-depth&&doors.every(d=>Math.abs(o.s-d)>=20)))
   const riders=residents(seed,route(seed)).filter(p=>p.seat&&p.s>boarding&&p.s<leaving)
   assert.ok(riders.length>=6&&riders.every(p=>Math.abs(p.x-carCenter)>1.65))
 }
})

test('Shanghai · accès direct au quai, pièces dans les passages et double saut sous le plafond',()=>{
 const game=new Run(0,station-6)
 assert.equal(game.next?.rail,'gate')
 for(const d of doors)assert.ok(game.tokens.some(t=>t.s===d&&t.x===0))
 assert.ok(game.tokens.every((t,i,a)=>i===0||t.s>a[i-1].s))
 const jump=new Run(0,boarding+10)
 jump.move('up')
 for(let i=0;i<55;i++){
   if(i===17)jump.move('up')
   jump.update(1/60)
   assert.ok(jump.y<=1.47)
 }
 assert.equal(jump.y,0)
})
