import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {neighbourhood,character} from '../src/firenze/neighbours'
import {headdress,shoulderCape} from '../src/firenze/finery'
import {bodice,fittedCoat} from '../src/firenze/atelier'
import {fabricLight} from '../src/firenze/daylight'
import {features} from '../src/firenze/anatomy'

test('Firenze V23 – two individual adults share a conversation on the quay, across routes',()=>{
 for(let seed=0;seed<64;seed++){
   const people=neighbourhood(seed).people
   const pair=people.filter(p=>p.principal)
   assert.deepEqual(pair.map(p=>p.principal),['merchant','florentine'])
   const [man,lady]=pair
   assert.equal(man.s,222)
   assert.ok(man.companion&&lady.companion)
   assert.equal(man.companion.scene,lady.companion.scene)
   assert.equal(man.pace,lady.pace)
   const cast=pair.map(p=>character(p).person)
   assert.deepEqual(cast.map(p=>p.status),['merchant','silk'])
   assert.ok(cast.every(p=>!p.cane&&!p.child))
   assert.ok(cast[0].build>cast[1].build)
 }
})

test('Firenze V23 – merged details have bounded size and valid normals and indices',()=>{
 for(const g of [headdress('courier'),headdress('merchant'),headdress('florentine'),shoulderCape(),bodice(),fittedCoat()]){
   const {position,color,normal}=g.attributes
   assert.equal(position.count,color.count)
   assert.equal(normal.count,position.count)
   for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
   assert.ok(g.index&&g.index.count>0&&g.index.count<45000)
   assert.ok(g.index.array.every(v=>v>=0&&v<position.count))
   g.computeBoundingBox()
   const size=g.boundingBox!.getSize(new T.Vector3())
   assert.ok(size.x<.7&&size.x>.16&&size.y<1&&size.y>.12&&size.z<.62)
 }
})

test('Firenze V23 – the messenger blinks independently of a talking neighbour',()=>{
 const head=new T.SphereGeometry(),texture=new T.Texture()
 const actor=new T.InstancedMesh(head,new T.MeshStandardMaterial(),36)
 const runner=new T.InstancedMesh(head.clone(),new T.MeshStandardMaterial(),1)
 const expressions=features(actor,texture),eyes=features(runner,texture)
 const portrait=runner.material.onBeforeCompile
 const cloth=new T.Mesh(new T.PlaneGeometry(),new T.MeshStandardMaterial())
 const original=cloth.material.onBeforeCompile
 fabricLight(new T.Group().add(runner,cloth))
 assert.equal(runner.material.onBeforeCompile,portrait)
 assert.notEqual(cloth.material.onBeforeCompile,original)
 expressions.setXYZW(0,2,0,1,.22)
 eyes.setXYZW(0,0,1,0,0)
 assert.equal(head.attributes.likeness.getX(0),2)
 assert.equal(head.attributes.likeness.getY(0),0)
 assert.equal(head.attributes.likeness.getZ(0),1)
})
