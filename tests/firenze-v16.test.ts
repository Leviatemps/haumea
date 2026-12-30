import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {center,Dispatch,laneWidth,makeRoute,type Item} from '../src/firenze/course'
import {riverBed} from '../src/firenze/arno'
import {currentMap} from '../src/firenze/current'
import {flotilla} from '../src/firenze/boats'
import {silk} from '../src/firenze/silk'

function approach(o:Item,lap:number,lane:number){
 const g=new Dispatch(17)
 g.s=o.s-.9;g.branch=o.branch;g.deliveries=lap
 g.items=[{...o}]
 g.lane=lane;g.x=laneWidth*lane
 return g
}

test('At every linen gate a hit takes exactly half a heart and a slide costs nothing',()=>{
 for(const lap of [0,1,3]){
   const gates=makeRoute(lap,17).filter(o=>o.kind==='linen')
   assert.ok(gates.length>10)
   for(const gate of gates)for(const lane of [-1,0,1]){
     const g=approach(gate,lap,lane)
     if(lane===1)g.input('up')
     g.update(.24)
     assert.equal(g.hearts,2.5)
     assert.equal(g.lastDamage,.5)
     const impact=g.linenContact!
     assert.equal(impact.s,gate.s)
     assert.equal(impact.x,center(gate.s,gate.branch)+lane*laneWidth)
     assert.ok(impact.time>0&&impact.time<g.time)
     assert.equal(impact.lift>0,lane===1)
     g.input('left');g.update(.35)
     assert.equal(g.linenContact,impact)
     assert.equal(g.hearts,2.5)
     g.update(1.6)
     assert.equal(g.linenContact,undefined)
     const slide=approach(gate,lap,lane)
     slide.input('down');slide.update(.32)
     assert.equal(slide.hearts,3)
     assert.equal(slide.linenContact,undefined)
   }
 }
})

test('Six separate sheets consume three hearts, including the last half, without double hits',()=>{
 const g=new Dispatch()
 g.items=Array.from({length:6},(_,i)=>({s:10+i*20,branch:0,lane:0,kind:'linen',done:false}))
 for(let i=0;i<6;i++){
   while(!g.ended&&g.s<11+i*20)g.update(1/20)
   assert.equal(g.hearts,3-.5*(i+1))
   assert.equal(g.ended,i===5)
 }
 assert.equal(new Dispatch().linenContact,undefined)
 const shield=new Dispatch()
 shield.s=48.2;shield.invulnerable=.9;shield.update(.2)
 assert.equal(shield.hearts,3)
 assert.equal(shield.linenContact?.s,49)
})

test('Sturdy stock, rolling barrels and portcullises keep full damage and clamp at zero',()=>{
 for(const kind of ['crate','portcullis','barrels','chimney','gap'] as const)for(const health of [.5,2.5]){
   const g=approach({s:91,branch:0,lane:0,kind,done:false},0,0)
   g.hearts=health;g.update(.26)
   assert.equal(g.hearts,Math.max(0,health-1))
   assert.equal(g.ended,health===.5)
 }
})

test('The impact clock is independent from wind, survives pauses and clears on restart',()=>{
 const scene=new T.Scene()
 const draw=silk(scene,[{x:0,y:3,s:49,w:2,h:1.9,pattern:8,gate:true}],true,new T.Texture())
 const mesh=scene.children[0] as T.InstancedMesh
 const mat=mesh.material as T.MeshLambertMaterial
 const shader={uniforms:{} as Record<string,T.IUniform>,vertexShader:'',fragmentShader:''}
 mat.onBeforeCompile(shader as Parameters<typeof mat.onBeforeCompile>[0],{} as T.WebGLRenderer)
 const hit={s:49,x:1.95,time:10,speed:9,lift:0}
 draw(50,0,0,hit,10.18)
 const v=shader.uniforms.impact.value as T.Vector4
 const paused=v.clone()
 assert.equal(v.x,49);assert.equal(v.y,1.95);assert.ok(v.z>0&&v.w>0)
 draw(50,0,0,hit,10.18)
 assert.ok(v.equals(paused))
 draw(51,0,0,hit,10.27)
 assert.ok(v.z>paused.z)
 draw(0,0)
 assert.equal(v.w,0)
})

test('The two fleets use the same filtered river field and freeze without time drift',()=>{
 const map=currentMap(),scene=new T.Scene(),draw=flotilla(scene,true,map)
 const wake=scene.children[1] as T.InstancedMesh
 const mat=wake.material as T.ShaderMaterial
 assert.equal(map.wrapS,T.RepeatWrapping)
 assert.equal(map.wrapT,T.RepeatWrapping)
 assert.ok(map.generateMipmaps)
 assert.equal(map.minFilter,T.LinearMipmapLinearFilter)
 for(const s of [265,1741,332]){
   draw(s,25)
   const poses=wake.instanceMatrix.array.slice()
   assert.equal(mat.uniforms.flow.value,map)
   assert.equal(mat.uniforms.clock.value,25)
   draw(s,25)
   assert.deepEqual(wake.instanceMatrix.array,poses)
 }
})

test('The quay shadow follows both edges of the pontoon fork at the deck stations',()=>{
 const bed=riverBed(true),edge=bed.getAttribute('shore'),pos=bed.getAttribute('position')
 for(let i=0;i<pos.count;i++){
   const s=1750+pos.getY(i)
   const two=s>=1658&&s<=1738
   assert.equal(edge.getX(i)<edge.getY(i),two)
   assert.ok(Math.abs(edge.getY(i)-center(s,1)-(two?3.5:3.55))<1e-5)
   if(two)assert.ok(Math.abs(edge.getX(i)-center(s,-1)-3.5)<1e-5)
 }
 bed.dispose()
})
