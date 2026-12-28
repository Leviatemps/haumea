import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {Visibility} from '../src/render/visibility'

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
