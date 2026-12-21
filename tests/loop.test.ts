import test from 'node:test'
import assert from 'node:assert/strict'
import {Mesh,Raycaster,Vector3} from 'three/webgpu'
import {Sim,hazard} from '../src/sim'
import {Track} from '../src/render/track'
import {archStations,loopFrame,loopLength,loopWidth,solarLoop} from '../src/render/loop'

test('solar loop turns through 360 degrees, with a continuous road and inward-facing pickups',()=>{
  const geometry=solarLoop().geometry
  geometry.computeBoundingBox()
  assert.ok(geometry.boundingBox!.max.y>26)
  const game=new Sim(),track=new Track(game)
  const start=game.loopStart
  track.set(start)
  let last=0
  for(let n=0;n<=720;n++){
    const d=n/10,s=start+d
    const f=loopFrame(d)
    assert.ok(f.pitch>=last&&f.pitch-last<.012)
    last=f.pitch
    const normal=track.at(s,0,1).sub(track.at(s))
    assert.ok(normal.distanceTo(new Vector3(0,Math.cos(f.pitch),Math.sin(f.pitch)))<1e-6)
    if(n===360)assert.ok(normal.y<-.98)
    assert.ok(track.at(s+.001).distanceTo(track.at(s-.001))<.003)
  }
  assert.equal(last,2*Math.PI)
  assert.equal(track.at(start+loopLength).x-track.at(start).x,12)
})

test('all five starts traverse the loop hands-free with three hearts',()=>{
  for(const mode of ['classic','peaks','mine','rapids','volcano'] as const){
    const game=new Sim(1403,mode==='peaks',mode==='classic'||mode==='peaks'?null:mode)
    while(game.s<game.loopStart-10&&!game.dead){
      game.autoplay()
      game.update(1/15)
    }
    const items=game.items.filter(o=>o.s>=game.loopStart&&o.s<=game.loopStart+loopLength)
    assert.ok(items.length>16&&items.every(o=>!hazard(o.kind)))
    while(game.s<game.loopStart+80&&!game.dead)game.update(1/15)
    assert.equal(game.hearts,3,mode)
    assert.ok(items.every(o=>o.taken||o.s<game.s-48))
  }
})

test('the carved loop has continuous paving and clear headroom through the three portals',()=>{
  const ring=solarLoop()
  ring.updateMatrixWorld()
  let triangles=0
  ring.traverse(o=>{
    if(!(o instanceof Mesh))return
    const {position,uv,normal}=o.geometry.attributes
    assert.ok(uv.count===position.count&&normal.count===position.count)
    assert.ok(position.array.every(Number.isFinite))
    triangles+=o.geometry.index.count/3
  })
  assert.ok(triangles<55000)
  const ray=new Raycaster()
  for(let d=.25;d<loopLength;d+=.5){
    const f=loopFrame(d)
    const n=new Vector3(0,Math.cos(f.pitch),Math.sin(f.pitch))
    const center=new Vector3(f.x,f.y,f.z)
    ray.set(center.clone().addScaledVector(n,.22),n.clone().negate())
    ray.far=.36
    assert.ok(ray.intersectObject(ring).length>0,'gap at '+d)
    ray.set(center.clone().addScaledVector(n,.18),n)
    ray.far=4.2
    assert.equal(ray.intersectObject(ring).length,0,'obstruction at '+d)
  }
  for(const d of archStations){
    const f=loopFrame(d)
    for(const sign of [-1,1]){
      const normal=new Vector3(0,Math.cos(f.pitch),Math.sin(f.pitch))
      ray.set(new Vector3(f.x+sign*1.94*loopWidth(d),f.y,f.z).addScaledVector(normal,.25),normal)
      ray.far=4
      assert.equal(ray.intersectObject(ring).length,0)
    }
  }
})
