import * as T from 'three'
import {shade} from './materials'

// One submission per material per visible block. Reuse the same shapes
// and buffers for animated objects, rewriting only the active range.
export const cube=new T.BoxGeometry()
export const ball=new T.SphereGeometry(.5,8,6)
export const drum=new T.CylinderGeometry(.5,.5,1,10)
export const flat=new T.PlaneGeometry()
export const matte=new T.MeshLambertMaterial()
export const glow=new T.MeshBasicMaterial()
export function shadowMaterial(){
 return new T.MeshBasicMaterial({map:shade(),transparent:true,opacity:.74,depthWrite:false})
}
export function quad(start:number,end:number){
 const geo=flat.clone(),uv=geo.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setX(i,start+(end-start)*uv.getX(i))
 return geo
}
type Instance={mesh:T.InstancedMesh,capacity:number}
export class Parts{
 private sx=1;private slope=0
 bank(slope:number){this.slope=slope;return this}
 squeeze(x:number){this.sx=x;return this}
 private px=0;private py=0;private pz=0;private yaw=0;private ca=1;private sa=0
 // Place a rigid assembly in a street frame. Instances retain world-space matrices.
 frame(x=0,z=0,a=0,y=0){
   this.py=y;this.sx=1;this.slope=0
   this.px=x;this.pz=z;this.yaw=a;this.ca=Math.cos(a);this.sa=Math.sin(a)
   return this
 }
 get angle(){return this.yaw}
 private pen=new T.Object3D()
 private color=new T.Color()
 private parts=new Map<string,Instance>()
 constructor(private parent:T.Object3D,private dynamic=false){}
 put(geo:T.BufferGeometry,mat:T.Material,c:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
   const key=geo.id+'-'+mat.uuid
   let batch=this.parts.get(key)
   if(!batch||batch.mesh.count>=batch.capacity){
     const n=batch?batch.capacity*2:32
     const mesh=new T.InstancedMesh(geo,mat,n)
     mesh.count=0;mesh.receiveShadow=mat!==glow;mesh.castShadow=mat===matte||mat.userData.bodywork===true
     if(this.dynamic){mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)}
     if(batch){
       const old=batch.mesh
       mesh.count=old.count
       mesh.instanceMatrix.array.set(old.instanceMatrix.array)
       mesh.setColorAt(0,this.color)
       mesh.instanceColor!.array.set(old.instanceColor!.array)
       this.parent.remove(old);old.dispose()
     }
     batch={mesh,capacity:n};this.parts.set(key,batch)
     this.parent.add(mesh)
   }
   const o=this.pen
   x*=this.sx
   o.position.set(this.px+x*this.ca+z*this.sa,y+this.py+x*this.slope,-this.pz+x*this.sa-z*this.ca);o.scale.set(w,h,d)
   o.rotation.set(rx,ry-this.yaw,rz,'YXZ');o.updateMatrix()
   if(this.slope){
     const e=o.matrix.elements
     for(let i=0;i<12;i+=4)e[i+1]+=this.slope*(e[i]*this.ca+e[i+2]*this.sa)
   }
   if(this.sx!==1){
     const e=o.matrix.elements
     for(let i=0;i<12;i+=4){
       const dx=(this.sx-1)*(e[i]*this.ca+e[i+2]*this.sa)
       e[i]+=dx*this.ca;e[i+2]+=dx*this.sa
     }
   }
   const m=batch.mesh
   m.setMatrixAt(m.count,o.matrix);m.setColorAt(m.count++,this.color.setHex(c))
   return m.count-1
 }
 box(c:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
   this.put(cube,matte,c,x,y,z,w,h,d,rx,ry,rz)
 }
 ellipse(c:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
   this.put(ball,matte,c,x,y,z,w,h,d,rx,ry,rz)
 }
 rod(c:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
   this.put(drum,matte,c,x,y,z,w,h,d,rx,ry,rz)
 }
 reset(){for(const {mesh:m} of this.parts.values())m.count=0}
 flush(){
   for(const {mesh:m} of this.parts.values()){
     m.visible=m.count>0
     if(!m.visible)continue
     for(const a of [m.instanceMatrix,m.instanceColor!]){
       a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true
     }
   }
 }
}
