import {runnerShadow} from '../src/firenze/shadow'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {mineralField,slopes} from '../src/firenze/relief'
import {exposure} from '../src/firenze/daylight'
import {Dispatch,finish,level,center} from '../src/firenze/course'
import {traffic} from '../src/firenze/traffic'

test('Stone relief is neutral on flat surfaces and wraps at the mortar seam',()=>{
 const pixels=new Uint8ClampedArray(16*16*4).fill(192)
 const flat=slopes(pixels,16,16)
 for(let i=0;i<flat.length;i+=4)assert.deepEqual([...flat.slice(i,i+4)],[128,128,255,255])
 for(let row=0;row<16;row++)pixels[row*64+1]=20
 const grout=slopes(pixels,16,16)
 assert.ok(grout[4]<128&&grout[60]>128)
 assert.equal(grout[6],grout[62])
 assert.ok(grout.every((n,i)=>i%4!==2||n>128))
})

test('Surface variation stays stable over repeat visits and can be filtered at distance',()=>{
 const a=mineralField(),b=mineralField()
 assert.deepEqual(a.image.data,b.image.data)
 assert.equal(a.wrapS,T.RepeatWrapping)
 assert.equal(a.wrapT,T.RepeatWrapping)
 assert.equal(a.generateMipmaps,true)
 assert.equal(a.minFilter,T.LinearMipmapLinearFilter)
 a.dispose();b.dispose()
})

test('Sunlit openings stay brighter than covered galleries without exposure jumps',()=>{
 assert.ok(exposure(2095,0).sun>exposure(2119,0).sun+.8)
 assert.ok(exposure(3545,0).warmth<exposure(3500,0).warmth)
 for(const branch of [-1,0,1]){
   let previous=exposure(0,branch)
   for(let i=1;i<=finish*10;i++){
     const next=exposure(i/10,branch)
     assert.ok(next.sky>1.5&&next.bounce>.4&&next.warmth>=0&&next.warmth<=1)
     for(const key of ['sky','bounce','warmth','sun'] as const)assert.ok(Math.abs(next[key]-previous[key])<.02)
     previous=next
   }
   assert.deepEqual(previous,exposure(0,branch))
 }
})

test('Cart contacts follow the wheels and hooves without ghosting the cached sun map',()=>{
 const scene=new T.Scene(),render=traffic(scene),g=new Dispatch(0)
 const rig=scene.children[0]
 const contacts=rig.children.find(b=>b instanceof T.InstancedMesh&&b.material instanceof T.MeshBasicMaterial) as T.InstancedMesh
 const crossing=g.items.find(o=>o.kind==='cart')!
 g.s=crossing.s-5;render(g)
 assert.equal(contacts.count,10)
 assert.ok(rig.children.every(mesh=>!mesh.castShadow))
 const at=(index:number)=>Array.from(contacts.instanceMatrix.array.slice(index*16,(index+1)*16))
 const wheel=at(2),hoof=at(6)
 g.s+=1;render(g)
 assert.deepEqual(at(2),wheel)
 assert.notDeepEqual(at(6),hoof)
})

test('Raised feet lose their contact shadow while the planted sole stays grounded',()=>{
 const scene=new T.Scene(),hero=new T.Group(),g=new Dispatch(0)
 for(const name of ['Head','neck_01','pelvis','lowerarm_l','hand_l','lowerarm_r','hand_r','calf_l','foot_l','calf_r','foot_r']){
   const node=new T.Object3D()
   node.name=name;hero.add(node)
 }
 const update=runnerShadow(scene,hero)
 g.s=1580
 hero.position.set(center(g.s),level(g.s),-g.s)
 const boot=hero.getObjectByName('foot_l')!
 boot.position.set(.103,.091,-.08)
 update(g)
 const mat=(scene.children[0] as T.Mesh).material as T.ShaderMaterial
 const contact=mat.uniforms.sole.value[0]
 assert.ok(contact.z>.6&&Math.abs(contact.x-.103)<1e-5)
 boot.position.y=.23;update(g)
 assert.ok(contact.z>0&&contact.z<.6)
 boot.position.y=.44;update(g)
 assert.equal(contact.z,0)
})
