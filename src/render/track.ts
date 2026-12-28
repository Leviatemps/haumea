import {Visibility,type MotionBuffer} from './visibility'
import * as spiral from '../sim/spiral'
import * as T from 'three/webgpu'
import {brush,deflection} from './response'
import type {Sim,Turn} from '../sim'
import {gorgeTail,loopFrame,loopLength} from './loop'
import {bank,halfTurn,turnRadius as radius} from '../sim/relief'

const clamp=T.MathUtils.clamp
/** Integrate the centre line in double precision, then use a moving local origin.
 * A 42 m quarter circle is flanked by tangential straights. Only one turn can
 * intersect the visible interval, including the space behind the camera. */
export class Track {
  turn?:Turn
  anchor=0
  // Many props share a station. Compare exact distances so fractional
  // positions never snap, and discard all heights at each layout rebuild.
  private stations=new Float64Array(256).fill(NaN)
  private heights=new Float64Array(256)
  private elevation(s:number){
    const i=(s*2)&255
    if(this.stations[i]!==s){
      this.stations[i]=s
      this.heights[i]=this.sim.height(s)
    }
    return this.heights[i]
  }
  constructor(readonly sim:Pick<Sim,'turns'|'height'>&Partial<Pick<Sim,'winding'|'loopStart'|'spiralStart'>>){}
  set(s:number){
    this.stations.fill(NaN)
    this.anchor=s
    this.turn=this.sim.turns.find(t=>t.s>s-halfTurn-12&&t.s<s+138)
  }
  get spiral(){return this.sim.spiralStart??Infinity}
  angle(s:number){
    return s<=this.spiral?this.bend(s):this.bend(s)+spiral.angle(s-this.spiral)
  }
  private bend(s:number){
    const t=this.turn
    return t?clamp(s-t.s+halfTurn,0,2*halfTurn)*t.dir/radius:0
  }
  get loop(){return this.sim.loopStart??Infinity}
  pitch(s:number){
    const d=s-this.loop
    return d>0&&d<loopLength?loopFrame(d).pitch:0
  }
  offset(s:number){return this.sim.winding?.(s)??0}
  roll(s:number){
    const t=this.turn
    return t?bank(t.dir,s-t.s,t.degrees):0
  }
  at(s:number,x=0,y=0,out=new T.Vector3(),roll=this.roll(s)){
    const t=this.turn
    let elevation=this.elevation(s)
    const d=s-this.loop
    if(d>0&&this.anchor<=this.loop+loopLength+gorgeTail){
      if(d<loopLength){
        const f=loopFrame(d)
        x+=f.x
        elevation=this.elevation(this.loop)+f.y
        s=this.loop-f.z-y*Math.sin(f.pitch)
        y*=Math.cos(f.pitch)
      }else{
        x+=12
        s-=loopLength
      }
    }
    // Rotate the lane AND the height above it. This keeps lane spacing and
    // pickup reach constant, even at the 70 degree apex.
    if(roll){
      const c=Math.cos(roll),sn=Math.sin(roll),u=x
      x=u*c-y*sn
      y=u*sn+y*c
    }
    // Fold the horizontal distance of two revolutions out of the
    // tangent, retaining the original height and collision coordinate.
    const u=s-this.spiral
    let shift=0
    if(u>0&&u<spiral.length){
      const theta=spiral.angle(u),r=spiral.radius-x
      x=spiral.radius-r*Math.cos(theta)
      s=this.spiral+r*Math.sin(theta)
    }else if(u>=spiral.length)shift=spiral.length
    const h=elevation+y
    x+=this.offset(s)
    if(!t)return out.set(x,h,this.anchor-s+shift)
    const a=this.bend(s),start=t.s-halfTurn,after=Math.max(0,s-start-2*halfTurn),R=radius*t.dir
    const heading=this.bend(this.spiral)
    return out.set(-shift*Math.sin(heading)+R-(R-x)*Math.cos(a)+after*Math.sin(a),h,this.anchor+shift*Math.cos(heading)-Math.min(s,start)-(R-x)*Math.sin(a)-after*Math.cos(a))
  }
}

type Part={obj:T.InstancedMesh,relative:T.Matrix4,motion?:MotionBuffer}
const frameRotation=new T.Quaternion()
const scale=new T.Vector3(),position=new T.Vector3(),rot=new T.Quaternion(),angles=new T.Euler(),mx=new T.Matrix4(),local=new T.Matrix4()
export class Batch {
  farCutoff=Infinity
  onReplace?:(old:T.Mesh,next:T.Mesh)=>void
  private models=new Map<string,Part[]>()
  private responsive:{part:Part,index:number,s:number,x:number,rest:T.Matrix4}[]=[]
  visibility?:Visibility
  shadows=false
  private used=0
  count=0
  constructor(readonly root:T.Object3D,readonly track:Track){}
  add(id:string,model:T.Object3D,limit:number,shadow:boolean,receive=true){
    const parts:Part[]=[]
    model.updateWorldMatrix(true,true)
    model.traverse(o=>{
      const m=o as T.Mesh
      if(!m.isMesh)return
      const obj=this.allocate(id,m,limit,shadow,receive)
      parts.push({obj,relative:o.matrixWorld.clone()})
    })
    if(!parts.length)throw Error('Modèle vide '+id)
    this.models.set(id,parts)
  }
  private allocate(id:string,m:T.Mesh,limit:number,shadow:boolean,receive:boolean){
    const obj=new T.InstancedMesh(m.geometry,m.material,limit)
    obj.count=0;obj.name=id;obj.castShadow=shadow;obj.receiveShadow=receive
    obj.renderOrder=m.renderOrder
    obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
    obj.visible=false
    this.root.add(obj)
    return obj
  }
  // The initial reservation is a performance hint. Dense scenery must not
  // silently lose its next mesh or apply its slope to the previous instance.
  private grow(part:Part){
    const old=part.obj
    const next=this.allocate(old.name,old,Math.max(1,old.count*2),old.castShadow,old.receiveShadow)
    next.instanceMatrix.array.set(old.instanceMatrix.array)
    next.count=old.count
    this.onReplace?.(old,next)
    this.root.remove(old)
    old.dispose()
    part.obj=next
  }
  private parts(id:string){
    const parts=this.models.get(id)
    if(!parts)throw Error("Modèle absent du lot " + id)
    return parts
  }
  begin(){
    this.visibility?.clear()
    this.used=0
    this.count=0
    for(const parts of this.models.values())for(const p of parts)p.obj.count=0
  }
  put(id:string,s:number,x=0,y=0,yaw=0,w=1,h=w,d=w,pitch=0,roll=0,depth=0){
    if(this.farCutoff<Infinity&&(id==='gate'||id==='idol'||id==='temple'||id==='pillar')
       &&(s-this.track.anchor)**2+x*x>this.farCutoff**2&&this.models.has(id+'Far'))id+='Far'
    // The arc mesh is already banked. Scenery stays vertical in the valley.
    const bank=this.track.turn&&(id.startsWith('item_')||id.startsWith('glow_'))?this.track.roll(s):0
    this.track.at(s,x,y,position,bank)
    // Local depth keeps scenery beside the loop upright through inversion.
    if(depth){position.x-=depth*Math.sin(this.track.angle(s));position.z+=depth*Math.cos(this.track.angle(s))}
    const tilt=this.track.pitch(s)
    if(tilt||bank){
      rot.setFromEuler(angles.set(pitch,yaw,roll,'YXZ'))
      rot.premultiply(frameRotation.setFromEuler(angles.set(tilt,-this.track.angle(s),bank,'YXZ')))
    }else rot.setFromEuler(angles.set(pitch,yaw-this.track.angle(s),roll,'YXZ'))
    mx.compose(position,rot,scale.set(w,h,d))
    this.count++
    for(const part of this.parts(id)){
      if(part.obj.count>=part.obj.instanceMatrix.count)this.grow(part)
      const {obj,relative}=part
      if((id==='bridge'||id==='fern'||id==='fernLOD'||id==='bloom')&&Math.abs(s-this.track.anchor)<10){
        const entry=this.responsive[this.used++]??={part,index:0,s,x,rest:new T.Matrix4()}
        entry.part=part;entry.index=obj.count;entry.s=s;entry.x=x
      }
      obj.setMatrixAt(obj.count++,local.multiplyMatrices(mx,relative))
    }
  }
  slope(id:string,grade:number,cross=0){
    for(const {obj} of this.parts(id)){
      obj.getMatrixAt(obj.count-1,local)
      local.elements[9]-=grade
      if(cross){
        // The fork can already be visible around the preceding turn. Its
        // lateral shift follows the road's right axis, even at half width.
        const m=local.elements
        const lateral=cross/Math.hypot(m[0],m[2])
        m[8]-=lateral*m[0]
        m[10]-=lateral*m[2]
      }
      obj.setMatrixAt(obj.count-1,local)
    }
  }
  // Only rewrite nearby instances, from the original transforms, never by
  // accumulating a bend from the previous frame. No extra draw calls.
  respond(s:number,x:number,time:number,load:number,plants:boolean){
    for(let i=0;i<this.used;i++){
      const {part,index,s:at,x:side,rest}=this.responsive[i]
      const obj=part.obj,m=local.copy(rest).elements
      if(obj.name==='bridge'){
        const back=deflection(at-s-1.5,load),front=deflection(at-s+1.5,load)
        m[13]+=(back+front)*.5
        m[9]+=(back-front)/3
      }else if(plants){
        const bend=brush(s-at,side,x,time)
        m[4]+=bend*m[5];m[6]+=Math.abs(bend)*m[5]*.65
      }
      const buffer=obj.instanceMatrix,offset=index*16
      const a=obj.name==='bridge'?13:4,b=obj.name==='bridge'?9:6
      // Responsive leaves retain stable indices even after visibility compacts the draw list.
      const source=part.motion?.source??buffer.array
      if(source[offset+a]===Math.fround(m[a])&&source[offset+b]===Math.fround(m[b]))continue
      if(part.motion){
        local.toArray(source,offset)
        part.motion.dirty[index]=1
        continue
      }
      obj.setMatrixAt(index,local)
      // Preserve a pending full upload on rebuild. Otherwise send only
      // the contiguous span of nearby leaves or moving planks.
      const range=buffer.updateRanges[0]
      if(!range)buffer.addUpdateRange(offset,16)
      else{
        const end=Math.max(range.start+range.count,offset+16)
        range.start=Math.min(range.start,offset)
        range.count=end-range.start
      }
      buffer.needsUpdate=true
    }
  }
  end(){
    for(let i=0;i<this.used;i++){
      const {part,index,rest}=this.responsive[i]
      part.obj.getMatrixAt(index,rest)
    }
    for(const parts of this.models.values())for(const part of parts){
      const {obj}=part
      obj.visible=obj.count>0
      if(obj.visible){
        obj.instanceMatrix.clearUpdateRanges()
        obj.instanceMatrix.addUpdateRange(0,obj.count*16)
        obj.instanceMatrix.needsUpdate=true
        obj.computeBoundingSphere()
        part.motion=this.visibility?.capture(obj,this.shadows)
      }
    }
  }
}
