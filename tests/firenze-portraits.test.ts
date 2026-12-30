import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {likeness,patterns} from '../src/firenze/anatomy'
import {collar,coif,fittedSleeve,throat,strawHat} from '../src/firenze/atelier'
import {drape} from '../src/firenze/tailoring'

// Read just the rest-pose buffers used in Firenze. No DOM image polyfill,
// animation system or GPU required to exercise the shipped courier mesh.
function restPose(){
 const bytes=readFileSync(new URL('../public/assets/models/hero.glb',import.meta.url))
 const end=20+bytes.readUInt32LE(12)
 const gltf=JSON.parse(bytes.toString('utf8',20,end))
 const parts=new Map<number,T.BufferGeometry>()
 function buffer(index:number){
   const a=gltf.accessors[index],v=gltf.bufferViews[a.bufferView]
   const offset=bytes.byteOffset+end+8+(v.byteOffset??0)+(a.byteOffset??0)
   if(a.componentType===5126)return new Float32Array(bytes.buffer,offset,3*a.count)
   if(a.componentType===5123)return new Uint16Array(bytes.buffer,offset,a.count)
   return new Uint32Array(bytes.buffer,offset,a.count)
 }
 for(const p of gltf.meshes[0].primitives){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.BufferAttribute(buffer(p.attributes.POSITION),3))
   geo.setIndex(new T.BufferAttribute(buffer(p.indices),1))
   parts.set(p.material,geo)
 }
 return {bytes,parts}
}
test('Firenze – cutting the neighbouring figures leaves the actual rig and its buffers intact',()=>{
 const {bytes,parts}=restPose(),original=Buffer.from(bytes)
 assert.equal(patterns(new Map()),undefined)
 const body=patterns(parts)
 assert.ok(body)
 assert.deepEqual(bytes,original)
 for(const shape of Object.values(body)){
   const p=shape.attributes.position
   assert.ok(p.count>500&&p.count<4000)
   assert.ok(shape.index&&shape.index.count>0)
   assert.ok(shape.index.array.every(n=>n>=0&&n<p.count))
   for(const a of Object.values(shape.attributes))assert.ok(a.array.every(Number.isFinite))
   shape.computeBoundingBox()
   const size=shape.boundingBox!.getSize(new T.Vector3())
   assert.ok(size.x>.04&&size.x<.32&&size.y>.075&&size.y<.39&&size.z>.055&&size.z<.4)
 }
 const l=body.left.attributes.position,r=body.right.attributes.position
 assert.equal(l.count,r.count)
 const reflect=(p:typeof l,sign:number)=>Array.from({length:p.count},(_,i)=>
   [p.getX(i)*sign,p.getY(i),p.getZ(i)].map(x=>x.toFixed(5)).join('/')).sort()
 assert.deepEqual(reflect(l,-1),reflect(r,1))
})
test('Firenze – neighbours keep stable, age-appropriate portraits and a pair cannot share one face',()=>{
 const seen=new Set<number>()
 for(const female of [true,false])for(const older of [true,false])for(const young of [false,true]){
   if(older&&young)continue
   const recent:number[]=[]
   for(let i=0;i<90;i++){
     const copy=recent.slice(),previous=recent.at(-1),person=likeness(i,female,young,older,recent)
     assert.deepEqual(person,likeness(i,female,young,older,copy))
     assert.notEqual(person.tile,previous)
     assert.equal(person.tile%2,Number(female))
     assert.equal(person.tile>=8,older)
     assert.ok(Number.isInteger(person.skin))
     if(young)assert.ok([0,2].includes(person.tile>>1))
     seen.add(person.tile)
   }
 }
 assert.equal(seen.size,12)
})
test('Firenze – no texture spill into adjacent samples on the rolled cuffs, coifs and collars',()=>{
 const atlas=new T.Texture()
 for(const geo of [fittedSleeve(true),fittedSleeve(false),coif(),collar()]){
   drape(geo,atlas)
   const {uv,position}=geo.attributes
   assert.equal(uv.count,position.count)
   assert.ok(uv.array.every(v=>v>.51&&v<.99))
 }
 for(const geo of [strawHat(),throat()])assert.ok(geo.attributes.normal.array.every(Number.isFinite))
})
