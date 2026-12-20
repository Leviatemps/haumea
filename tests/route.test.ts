import test from 'node:test'
import assert from 'node:assert/strict'
import {Course} from '../src/sim/course'
import {Track, type Batch} from '../src/render/track'
import {populate} from '../src/render/layout'
import {bank} from '../src/sim/relief'
import {radius} from '../src/render/terrain'
import {Vector3} from 'three/webgpu'

test('centre line and shoulders meet at both ends of each curved slab',()=>{
  const course=new Course()
  course.reset(1403)
  const track=new Track(course)
  for(const dir of [1,-1] as const){
    track.turn={s:168,dir,accepted:false}
    for(const x of [-3.23,0,3.23]){
      for(let s=157.5;s<180;s+=3){
        for(const z of [-1.5,1.5]){
          const R=radius*dir,theta=-z/R
          const end=new Vector3(R-(R-x)*Math.cos(theta),bank(dir,s-z-168)*x,-(R-x)*Math.sin(theta))
            .applyAxisAngle(new Vector3(0,1,0),-track.angle(s)).add(track.at(s))
          assert.ok(end.distanceTo(track.at(s-z,x))<1e-6)
        }
      }
    }
  }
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
          const center=track.at(s,x,y)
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
