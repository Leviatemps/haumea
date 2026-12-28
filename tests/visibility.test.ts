import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {Visibility,foliageBounds} from '../src/render/visibility'
import {Batch,Track} from '../src/render/track'
import {brush} from '../src/render/response'

for(const name of ['pillar','bank','seam','glimmer','mist','timber','lamp','fissure','breakwater']){
  test('mobile scenery returns on either side as the track turns, without rebuilding: '+name,()=>{
    const v=new Visibility(),root=new T.Group(),camera=new T.PerspectiveCamera(54,.5,.1,80)
    const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),3)
    m.name=name
    root.add(m)
    const matrix=new T.Matrix4()
    for(let i=0;i<3;i++)m.setMatrixAt(i,matrix.makeTranslation(10*i-10,0,-10))
    v.capture(m,false)
    for(const x of [0,10,35,-10,0]){
      root.position.x=x
      v.update(camera,root)
      if(x===35){assert.equal(m.visible,false);continue}
      assert.equal(m.count,1)
      assert.ok(m.visible)
      m.getMatrixAt(0,matrix)
      assert.equal(matrix.elements[12]+x,0)
    }
    camera.aspect=3
    camera.updateProjectionMatrix()
    v.update(camera,root)
    assert.equal(m.count,3)
    for(let i=0;i<3;i++){
      m.getMatrixAt(i,matrix)
      assert.equal(matrix.elements[12],10*i-10)
    }
    v.clear()
    m.castShadow=true
    v.capture(m,true)
    root.position.x=40
    v.update(camera,root)
    assert.equal(m.count,3)
  })
}

test('mobile frustum keeps a complete triangle that crosses the camera, with or without indices',()=>{
  for(const indexed of [true,false]){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute([-16,-6,0,16,-6,0,13,9,0],3))
    if(indexed)geometry.setIndex([0,1,2])
    const mesh=new T.InstancedMesh(geometry,new T.MeshBasicMaterial(),1)
    mesh.name='tree'
    mesh.setMatrixAt(0,new T.Matrix4().makeTranslation(0,0,-6))
    const v=new Visibility(),root=new T.Group()
    root.add(mesh)
    const parts=foliageBounds(mesh)!
    assert.equal(parts.length,1)
    assert.equal(foliageBounds(mesh),parts)
    v.capture(mesh,false)
    v.update(new T.PerspectiveCamera(54,.5,.1,80),root)
    assert.equal(mesh.count,1)
  }
})

test('bending plants keep their animation and identity across culling and camera turns',()=>{
  const camera=new T.PerspectiveCamera(54,.5,.1,80),root=new T.Group()
  const b=new Batch(root,new Track({turns:[],height:()=>0}))
  const v=b.visibility=new Visibility()
  b.add('fern',new T.Mesh(new T.BoxGeometry()),4,false)
  const mesh=root.children[0] as T.InstancedMesh
  const positions=[-12,0,12]
  for(let pass=0;pass<2;pass++){
    b.begin()
    for(const x of positions)b.put('fern',8,x)
    b.end()
    for(const x of [0,12,-12,0,-12]){
      root.position.x=-x
      const t=pass+.25*x
      b.respond(8,x,t,0,true)
      v.update(camera,root)
      assert.equal(mesh.count,1)
      const m=new T.Matrix4()
      mesh.getMatrixAt(0,m)
      assert.equal(m.elements[12],x)
      assert.ok(Math.abs(m.elements[4]-brush(0,x,x,t))<1e-6)
      mesh.instanceMatrix.clearUpdateRanges()
    }
    b.respond(8,0,0,0,false)
    v.update(camera,root)
    assert.equal(mesh.instanceMatrix.array[4],0)
  }
})
