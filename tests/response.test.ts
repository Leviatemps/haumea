import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {Sim} from '../src/sim'
import {balance,bridgeLoad,brush,deckHeight,deflection} from '../src/render/response'
import {buttress,garden,morpho} from '../src/render/garden'
import {Batch,Track} from '../src/render/track'

test('bridge joints agree under load, after a pause and after release',()=>{
  const sim=new Sim(),track=new Track(sim),root=new T.Group(),b=new Batch(root,track)
  b.add('bridge',new T.Mesh(new T.BoxGeometry()),1,false)
  b.begin()
  b.put('bridge',1.5);b.slope('bridge',.1)
  b.put('bridge',4.5);b.end()
  const mesh=root.children[0] as T.InstancedMesh
  const rest=mesh.instanceMatrix.array.slice()
  const a=new T.Matrix4(),z=new T.Matrix4()
  for(let n=0;n<100;n++){
    sim.s=n*.06
    b.respond(sim.s,0,0,.1,true)
    mesh.getMatrixAt(0,a);mesh.getMatrixAt(1,z)
    const edge=deflection(3-sim.s,.1)
    assert.ok(Math.abs(a.elements[13]-1.5*(a.elements[9]+.1)-edge)<1e-6)
    assert.ok(Math.abs(z.elements[13]+1.5*z.elements[9]-edge)<1e-6)
    const underFoot=sim.s<3?a.elements[13]+(1.5-sim.s)*(a.elements[9]+.1)
      :z.elements[13]+(4.5-sim.s)*z.elements[9]
    assert.ok(Math.abs(deckHeight(sim,.1)-underFoot)<1e-6)
  }
  b.respond(3,0,0,0,false)
  assert.deepEqual(mesh.instanceMatrix.array,rest)
})

test('only the occupied suspension bridge carries the runner',()=>{
  const sim=new Sim(1403)
  while(sim.s<sim.divideStart+117&&!sim.dead){sim.autoplay();sim.update(.02)}
  assert.equal(sim.branch,1)
  sim.y=0
  assert.ok(bridgeLoad(sim)>.07)
  sim.y=1
  assert.equal(bridgeLoad(sim),0)
  const peaks=new Sim(0,true)
  peaks.s=104
  peaks.path='zip'
  assert.equal(bridgeLoad(peaks),0)
  peaks.path='bridge'
  assert.ok(bridgeLoad(peaks)>0)
})
test('balance tracks the narrow crest and the centre of the inversion',()=>{
  const sim=new Sim(1402)
  for(const [s,value] of [[636,0],[672,1],[708,0],[753,1],[817,0]]){
    sim.s=s
    assert.equal(balance(sim),value)
  }
})
test('the verge bends away from the nearer lane and recovers',()=>{
  assert.ok(brush(0,3.8,2,0)>.35)
  assert.ok(brush(0,-3.8,-2,0)<-.35)
  assert.ok(Math.abs(brush(0,3.8,-2,0))<.06)
  assert.equal(brush(6,3.8,2,0),brush(-3,3.8,2,0))
})
test('garden meshes have finite normals and leave the centre clear on mobile',()=>{
  for(const {geometry:g} of [buttress(),morpho()]){
    assert.ok(g.index!.count<=1800)
    assert.ok(g.attributes.normal.array.every(Number.isFinite))
  }
  const sim=new Sim()
  let max=0
  for(let s=0;s<48;s+=.25){
    sim.s=s
    let n=0
    garden(sim,{put(id,at,x=0){assert.equal(id,'morpho');assert.ok(Math.abs(x)>2.5);n++}},s/9,true)
    max=Math.max(n,max)
  }
  assert.ok(max>0&&max<=8)
})

test('the longer view detects a descent early without changing steady slopes',async()=>{
  const {viewGrade}=await import('../src/render/motion')
  const road={s:0,turns:[],loopStart:Infinity,height:(s:number)=>-.3*Math.max(0,s-10)}
  assert.equal(viewGrade(road),0)
  assert.ok(viewGrade(road,1)<0)
  road.s=14
  assert.ok(Math.abs(viewGrade(road,1)-viewGrade(road))<1e-8)
})

test('height reuse is exact and discarded even on a same-anchor branch change',()=>{
  let h=0,calls=0
  const track=new Track({turns:[],height:s=>{calls++;return h+s}})
  track.set(3)
  assert.equal(track.at(3.1).y,3.1)
  assert.equal(track.at(3.1,2).y,3.1)
  assert.equal(calls,1)
  assert.equal(track.at(3.2).y,3.2)
  h=4
  track.set(3)
  assert.equal(track.at(3.2).y,7.2)
})

test('moving planks upload only changed matrices and settle without further uploads',()=>{
  const root=new T.Group(),batch=new Batch(root,new Track({turns:[],height:()=>0}))
  batch.add('bridge',new T.Mesh(new T.BoxGeometry()),40,false)
  batch.begin()
  for(const s of [-9,0,3,9])batch.put('bridge',s)
  batch.end()
  const buffer=(root.children[0] as T.InstancedMesh).instanceMatrix
  buffer.clearUpdateRanges()
  batch.respond(0,0,0,.1,false)
  assert.deepEqual(buffer.updateRanges,[{start:16,count:32}])
  buffer.clearUpdateRanges()
  batch.respond(0,0,0,0,false)
  assert.deepEqual(buffer.updateRanges,[{start:16,count:32}])
  buffer.clearUpdateRanges()
  const version=buffer.version
  batch.respond(0,0,1,0,false)
  assert.equal(buffer.version,version)
})
