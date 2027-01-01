import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {entry,along,height,spans} from '../src/shanghai/course'
import {bund,river} from '../src/shanghai/transfer'
import {patios,patioAt} from '../src/shanghai/terraces'
import {residents,location} from '../src/shanghai/residents'
import {Parts} from '../src/shanghai/geometry'

test('Shanghai · chaque terrasse rejoint sa tour hors des voies et des grues',()=>{
 assert.equal(patios.length,17)
 for(const a of patios){
   const start=a.s<bund?entry+22:along(bund)+river+4
   assert.equal((a.z-start)%(a.s<bund?22:24),0)
   assert.equal(patioAt(a.z,a.side),a)
   assert.ok(a.edge>5.3)
   assert.ok(Math.abs(a.y-height)<2)
   for(const c of spans)if(a.side===c.side)
     assert.ok(Math.abs(a.s-c.start-.51*(c.end-c.start))>10)
 }
})

test('Shanghai · dialogues synchronisés et promeneurs contenus sur leur balcon',()=>{
 for(let seed=0;seed<8;seed++){
   const guests=residents(seed,[],true)
   for(const deck of patios){
     const group=guests.filter(p=>p.patio===deck)
     assert.ok(group.length>=2)
     for(let step=-60;step<12;step+=.5){
       const positions=group.map(p=>location(p,deck.s+step,seed))
       assert.ok(positions.filter(p=>p.talking).length<=1)
       for(const [i,v] of positions.entries()){
         assert.ok(Math.abs(v.z-deck.z)<7.8)
         assert.ok(v.x*deck.side>deck.edge+.4&&v.x*deck.side<deck.edge+5.4)
         assert.ok(v.walk>=0&&v.walk<=1)
         for(const u of positions.slice(0,i))assert.ok(Math.hypot(u.x-v.x,u.z-v.z)>.46)
       }
     }
   }
 }
})

test('Shanghai · le repère vertical des habitants ne décale pas la rue suivante',()=>{
 const scene=new T.Group(),parts=new Parts(scene,true)
 parts.frame(1,2,.1,height).box(0,0,.5,0,1,1,1)
 parts.frame(1,2).box(0,0,.5,0,1,1,1)
 const mesh=scene.children[0] as T.InstancedMesh,m=new T.Matrix4()
 mesh.getMatrixAt(0,m);assert.equal(m.elements[13],height+.5)
 mesh.getMatrixAt(1,m);assert.equal(m.elements[13],.5)
})
