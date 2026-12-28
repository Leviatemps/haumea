import * as T from 'three/webgpu'

// Three normally tests one sphere for a whole batch. A tall tree's box can
// also span the entire screen while its crown is above and trunk to one side.
const scenery=/^(gate|idol|temple|pillar|tree|palm|plant|vine|flowers|fern|bloom|rock|bank|roots|ruinBank|pier|seam|glimmer|mist|timber|lamp|fissure|breakwater|railway|singleRail|road[012]|steps|spillway)(Far|LOD)?$/
const foliage=/^(tree|palm|plant|vine|flowers|fern)(LOD)?$/
const moving=/^(fern|fernLOD|bloom)$/
const bounds=new WeakMap<T.BufferGeometry,T.Box3[]>()
const point=new T.Vector3()

// Partition complete triangles, never individual vertices. A branch crossing
// a cell boundary must stay visible even when its centre is off screen.
export function foliageBounds(mesh:T.InstancedMesh){
  const geo=mesh.geometry
  if(!foliage.test(mesh.name))return
  const cached=bounds.get(geo)
  if(cached)return cached
  if(!geo.boundingBox)geo.computeBoundingBox()
  const {min,max}=geo.boundingBox!
  const cells:T.Box3[]=[]
  const {position:p}=geo.attributes,idx=geo.index
  const n=mesh.name==='tree'?4:mesh.name==='palm'?2:1
  const cell=(x:number,lo:number,hi:number)=>Math.max(0,Math.min(n-1,Math.floor((x-lo)*n/(hi-lo||1))))
  if(n===1)cells.push(geo.boundingBox!.clone())
  else for(let i=0;i<(idx?.count??p.count);i+=3){
    const a=idx?idx.getX(i):i,b=idx?idx.getX(i+1):i+1,c=idx?idx.getX(i+2):i+2
    const x=cell((p.getX(a)+p.getX(b)+p.getX(c))/3,min.x,max.x)
    const y=cell((p.getY(a)+p.getY(b)+p.getY(c))/3,min.y,max.y)
    const z=cell((p.getZ(a)+p.getZ(b)+p.getZ(c))/3,min.z,max.z)
    const box=cells[(x*n+y)*n+z]??=new T.Box3()
    box.expandByPoint(point.fromBufferAttribute(p,a))
    box.expandByPoint(point.fromBufferAttribute(p,b))
    box.expandByPoint(point.fromBufferAttribute(p,c))
  }
  const boxes=cells.filter(Boolean)
  bounds.set(geo,boxes)
  return boxes
}

export type MotionBuffer={source:Float32Array,dirty:Uint8Array}
type Group=MotionBuffer&{mesh:T.InstancedMesh,boxes:T.Box3[],parts:number,selected:Int32Array,n:number}
export class Visibility {
  private cache=new WeakMap<T.InstancedMesh,Group>()
  private groups:Group[]=[]
  private view=new T.Frustum()
  private matrix=new T.Matrix4()

  // Snapshot full transforms only when the track rolls to a new slab.
  capture(mesh:T.InstancedMesh,shadows:boolean):MotionBuffer|undefined{
    if(!scenery.test(mesh.name)||(shadows&&mesh.castShadow))return
    const data=mesh.instanceMatrix.array
    let g=this.cache.get(mesh)
    if(!g){
      const size=mesh.instanceMatrix.count
      g={mesh,boxes:[],source:new Float32Array(data.length),dirty:new Uint8Array(size),selected:new Int32Array(size),n:0,parts:1}
      this.cache.set(mesh,g)
    }
    const geo=mesh.geometry
    if(!geo.boundingBox)geo.computeBoundingBox()
    const sections=foliageBounds(mesh),animated=moving.test(mesh.name)
    // Three applies the wind after the instance transform, using the
    // original vertex height. Small or rotated plants still get full sway.
    const wind=sections?(/^(tree|palm)/.test(mesh.name) ? .02 : .077):0
    g.n=mesh.count
    g.parts=sections?.length||1
    g.source.set(data.subarray(0,g.n*16))
    g.dirty.fill(0)
    for(let i=0;i<g.n;i++)g.selected[i]=i
    for(let k=0;k<g.parts;k++){
      const {min,max}=sections?.[k]??geo.boundingBox!
      const x=(min.x+max.x)*.5,y=(min.y+max.y)*.5,z=(min.z+max.z)*.5
      const a=(max.x-min.x)*.5,b=(max.y-min.y)*.5,c=(max.z-min.z)*.5
      const height=Math.max(Math.abs(min.y),Math.abs(max.y))
      const sway=wind*height
      for(let i=0;i<g.n;i++){
        const j=i*16
        const cx=data[j]*x+data[j+4]*y+data[j+8]*z+data[j+12]
        const cy=data[j+1]*x+data[j+5]*y+data[j+9]*z+data[j+13]
        const cz=data[j+2]*x+data[j+6]*y+data[j+10]*z+data[j+14]
        // The near plants can bend even while outside the view.
        const bend=animated ? .59*Math.abs(data[j+5])*height : 0
        const dx=Math.abs(data[j])*a+Math.abs(data[j+4])*b+Math.abs(data[j+8])*c+bend+sway
        const dy=Math.abs(data[j+1])*a+Math.abs(data[j+5])*b+Math.abs(data[j+9])*c
        const dz=Math.abs(data[j+2])*a+Math.abs(data[j+6])*b+Math.abs(data[j+10])*c+bend*.65+sway*.59
        const box=g.boxes[i*g.parts+k]??=new T.Box3()
        box.min.set(cx-dx,cy-dy,cz-dz)
        box.max.set(cx+dx,cy+dy,cz+dz)
        box.expandByScalar(sections ? .15 : .65)
      }
    }
    this.groups.push(g)
    return animated?g:undefined
  }
  clear(){this.groups.length=0}
  update(camera:T.Camera,root:T.Object3D){
    if(!this.groups.length)return
    camera.updateMatrixWorld()
    root.updateWorldMatrix(true,false)
    this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(root.matrixWorld)
    this.view.setFromProjectionMatrix(this.matrix,camera.coordinateSystem)
    for(const {mesh,boxes,source,selected,n,parts,dirty} of this.groups){
      let count=0,first=n,last=-1
      for(let i=0;i<n;i++){
        let k=0
        while(k<parts&&!this.view.intersectsBox(boxes[i*parts+k]))k++
        if(k===parts)continue
        if(selected[count]!==i||dirty[i]){
          const data=mesh.instanceMatrix.array
          for(let j=0;j<16;j++)data[count*16+j]=source[i*16+j]
          selected[count]=i
          dirty[i]=0
          first=Math.min(first,count)
          last=count
        }
        count++
      }
      mesh.visible=count>0
      mesh.count=count
      if(last>=0){
        const buffer=mesh.instanceMatrix
        // A draw skipped by Three may still have a pending range.
        const pending=buffer.updateRanges[0]
        if(pending){
          first=Math.min(first,pending.start/16)
          last=Math.max(last,(pending.start+pending.count)/16-1)
        }
        buffer.clearUpdateRanges()
        buffer.addUpdateRange(first*16,(last-first+1)*16)
        buffer.needsUpdate=true
      }
    }
  }
}
