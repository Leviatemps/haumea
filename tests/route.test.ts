import test from 'node:test'
import assert from 'node:assert/strict'
import {Course} from '../src/sim/course'
import {Track, type Batch} from '../src/render/track'
import {populate} from '../src/render/layout'
import {bank,halfTurn,banks,turnRadius as radius} from '../src/sim/relief'
import {bankedCurve} from '../src/render/terrain'
import type {Assets} from '../src/render/assets'
import {Vector3,Mesh,MeshStandardMaterial} from 'three/webgpu'

test('banked paving matches all three lanes in both directions from entry to exit',()=>{
  const course=new Course()
  course.reset(1403)
  const track=new Track(course)
  const wall=new MeshStandardMaterial()
  const assets={surface:{wall,slate:wall}} as unknown as Assets
  for(const dir of [1,-1] as const)for(const degrees of banks){
    track.turn={s:168,dir,accepted:false,degrees}
    const model=bankedCurve(assets,dir,degrees)
    const deck=(model.children[0] as Mesh).geometry.attributes.position
    assert.equal(track.angle(168-halfTurn),0*dir)
    assert.ok(Math.abs(track.angle(168+halfTurn)-dir*Math.PI/2)<1e-10)
    const axis=new Vector3(0,1,0)
    for(let i=0;i<deck.count;i+=2){
      const offset=i/4-halfTurn,s=168+offset
      const L=track.at(s,-1.95),R=track.at(s,1.95)
      assert.ok(Math.abs(L.distanceTo(R)-3.9)<1e-8)
      assert.ok(Math.abs(track.at(s,1.95,1).distanceTo(R)-1)<1e-8)
      assert.ok(Math.abs(R.y-L.y-3.9*Math.sin(bank(dir,offset,degrees)))<1e-7)
      for(const wing of [0,1]){
        const v=new Vector3().fromBufferAttribute(deck,i+wing)
          .applyAxisAngle(axis,-track.angle(168)).add(track.at(168))
        assert.ok(v.distanceTo(track.at(s,wing?2.72:-2.72))<.00001)
      }
    }
    const exit=track.at(168+halfTurn)
    assert.ok(Math.abs(exit.x-dir*radius)<1e-7)
    assert.ok(track.at(168+halfTurn+1).sub(exit).distanceTo(new Vector3(dir,0,0))<1e-7)
  }
})

test('bank difficulty progresses without altering the timed turn centres',()=>{
  const c=new Course()
  c.reset(1403)
  const bends=new Map<number,number>()
  for(let d=0;d<4500;d+=48){
    c.extend(d)
    for(const t of c.turns)bends.set(t.s,t.degrees)
  }
  assert.deepEqual([...bends.keys()].slice(0,2),[168,600])
  assert.deepEqual([...bends.values()].slice(0,3),[42,56,70])
  assert.deepEqual(new Set([...bends.values()].slice(3)),new Set([56,70]))
})

test('camera envelope stays outside cliff walls in the actual placement pass',()=>{
  const issues:string[]=[]
  let count=0
  for(const seed of [1403,24986,81319]){
    const course=new Course();course.reset(seed)
    const source={seed,divideStart:course.divideStart,place:(s:number)=>course.place(s),items:course.items,height:(s:number)=>course.height(s),biome:(s:number)=>course.biome(s)}
    const track=new Track(course)
    for(let start=0;start<6048;start+=12){
      course.extend(start)
      track.set(start)
      const probes:Vector3[]=[]
      // Sample the follow camera's outer bounds and the centre along a full
      // block. Test whole volumes in wall-local coordinates, including yaw.
      for(let z=-6;z<=12;z+=1.5)for(const x of [-2.2,0,2.2])probes.push(track.at(start+z,x,2.55))
      const sink:Pick<Batch,'put'|'begin'|'end'|'slope'>={
        begin(){},end(){},slope(){},
        put(id,s,x=0,y=0,yaw=0,w=1,h=w,d=w){
          if(id!=='rock')return
          count++
          const center=track.at(s,x,y,new Vector3(),0)
          const a=yaw-track.angle(s),sn=Math.sin(a),cs=Math.cos(a)
          for(const pos of probes){
            const dy=(pos.y-center.y)/h
            if(dy < -1.16 || dy>1.17)continue
            const px=pos.x-center.x,pz=pos.z-center.z
            const nx=(px*cs-pz*sn)/w,nz=(px*sn+pz*cs)/d
            const envelope=dy>.7?.94:dy>.2?1.09:dy>-.54?1.24:1.41
            if(nx*nx+nz*nz<envelope*envelope){
              issues.push([seed,start,id,s,x,y,yaw,w,h,d].join(' '))
              break
            }
          }
        }
      }
      populate(start,source,track,sink,3,[])
    }
  }
  assert.ok(count>20000)
  assert.equal(issues.length,0,issues.slice(0,5).join('\n'))
})
