import test from 'node:test'
import assert from 'node:assert/strict'
import {exposure} from '../src/shanghai/lightscape'
import {paneImage} from '../src/shanghai/mirrors'
import {front,units} from '../src/shanghai/shops'
import {entry,exit,finish,route} from '../src/shanghai/course'
import {crossings,cruise} from '../src/shanghai/avenue'

test('Shanghai · adaptation progressive au soleil, des galeries aux toits',()=>{
 for(const c of crossings)assert.ok(exposure(c.s).sun>exposure(c.s-24).sun)
 for(let s=0;s<exit+10;s+=.25){
   const a=exposure(s),b=exposure(s+.25)
   assert.ok(Math.abs(a.sun-b.sun)<.024)
   assert.ok(Math.abs(a.fill-b.fill)<.008)
   assert.ok(Math.abs(a.density-b.density)<.00004)
 }
 assert.ok(exposure(480).shade>exposure(60).shade)
 assert.equal(exposure(exit).roof,1)
})

test('Shanghai · les silhouettes projetées restent sur le verre et évitent les portes',()=>{
 for(const k of [-1,1]){
   const shop=units.find(u=>u.s>467&&u.side===k&&u.kind!==1)!
   const ratio=front/(front+2)
   const image=(s:number)=>paneImage(s+8*(1-ratio),k*(front-2),s-8*ratio,0)
   assert.equal(image(shop.s+shop.offset),undefined)
   const reflection=image(shop.s)
   assert.ok(reflection&&Math.abs(reflection.s-shop.s)<1e-6&&reflection.k===k)
   assert.equal(paneImage(shop.s,front*k,shop.s-8,0),undefined)
 }
})

test('Shanghai · enchaînements annoncés et un parvis dégagé avant la cabine',()=>{
 assert.equal(entry,1116)
 assert.equal(finish,4500)
 for(let seed=0;seed<8;seed++){
   const street=route(seed).filter(o=>o.s<entry)
   assert.equal(street.length,38)
   assert.ok(street.at(-1)!.s<=entry-25)
   for(let i=1;i<street.length;i++){
     const a=street[i-1],b=street[i]
     const sequence=a.scene==='terrace'||b.scene==='terrace'||a.scene==='freight'||b.scene==='freight'||[a,b].some(o=>o.kind==='gantry'&&o.s===559)
     const interval=(b.s-a.s)/cruise(b.s)
     if(sequence)assert.ok(interval>=(b.scene==='terrace'?.66:.84))
     else assert.ok(interval>(b.s<500?1.18:1.05))
   }
 }
})
