import * as T from 'three/webgpu'

// Three culls an entire instanced batch as one sphere. On portrait screens
// many off-camera trees and buildings would still reach the vertex shader.
const scenery=/^(gate|idol|temple|pillar|tree|palm|plant|vine|flowers|rock|bank|roots|ruinBank|pier|seam|glimmer|mist|timber|lamp|fissure|breakwater)(Far|LOD)?$/
type Group={mesh:T.InstancedMesh,boxes:T.Box3[],source:Float32Array,selected:Int32Array,n:number}
export class Visibility {
  private cache=new WeakMap<T.InstancedMesh,Group>()
  private groups:Group[]=[]
  private view=new T.Frustum()
  private matrix=new T.Matrix4()

  // Snapshot full transforms only when the track rolls to a new slab.
  capture(mesh:T.InstancedMesh,shadows:boolean){
    if(!scenery.test(mesh.name)||mesh.count<2||(shadows&&mesh.castShadow))return
    const data=mesh.instanceMatrix.array
    let g=this.cache.get(mesh)
    if(!g){
      g={mesh,boxes:[],source:new Float32Array(data.length),selected:new Int32Array(mesh.instanceMatrix.count),n:0}
      this.cache.set(mesh,g)
    }
    const geo=mesh.geometry
    if(!geo.boundingBox)geo.computeBoundingBox()
    // Affine instance matrices: transform the centre once and project
    // the half-extents instead of transforming all eight box corners.
    const {min,max}=geo.boundingBox!
    const x=(min.x+max.x)*.5,y=(min.y+max.y)*.5,z=(min.z+max.z)*.5
    const a=(max.x-min.x)*.5,b=(max.y-min.y)*.5,c=(max.z-min.z)*.5
    g.n=mesh.count
    g.source.set(data.subarray(0,g.n*16))
    for(let i=0;i<g.n;i++){
      const j=i*16
      const cx=data[j]*x+data[j+4]*y+data[j+8]*z+data[j+12]
      const cy=data[j+1]*x+data[j+5]*y+data[j+9]*z+data[j+13]
      const cz=data[j+2]*x+data[j+6]*y+data[j+10]*z+data[j+14]
      const dx=Math.abs(data[j])*a+Math.abs(data[j+4])*b+Math.abs(data[j+8])*c
      const dy=Math.abs(data[j+1])*a+Math.abs(data[j+5])*b+Math.abs(data[j+9])*c
      const dz=Math.abs(data[j+2])*a+Math.abs(data[j+6])*b+Math.abs(data[j+10])*c
      const box=g.boxes[i]??=new T.Box3()
      box.min.set(cx-dx,cy-dy,cz-dz)
      box.max.set(cx+dx,cy+dy,cz+dz)
      // Allow for leaf movement and a margin outside the screen.
      box.expandByScalar(.65+.09*(box.max.y-box.min.y))
      g.selected[i]=i
    }
    this.groups.push(g)
  }
  clear(){this.groups.length=0}
  update(camera:T.Camera,root:T.Object3D){
    if(!this.groups.length)return
    camera.updateMatrixWorld()
    root.updateWorldMatrix(true,false)
    this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(root.matrixWorld)
    this.view.setFromProjectionMatrix(this.matrix,camera.coordinateSystem)
    for(const {mesh,boxes,source,selected,n} of this.groups){
      let count=0,changed=false
      for(let i=0;i<n;i++){
        if(!this.view.intersectsBox(boxes[i]))continue
        if(selected[count]!==i){
          mesh.instanceMatrix.array.set(source.subarray(i*16,i*16+16),count*16)
          selected[count]=i
          changed=true
        }
        count++
      }
      mesh.visible=count>0
      mesh.count=count
      if(changed){
        mesh.instanceMatrix.clearUpdateRanges()
        mesh.instanceMatrix.addUpdateRange(0,n*16)
        mesh.instanceMatrix.needsUpdate=true
      }
    }
  }
}
