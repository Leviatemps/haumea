import * as T from 'three'
import {center,ease,level} from './course'
import {maxSwifts,type Wildlife} from './wildlife'

// Each bird banks into its own ellipse, alternating short beats and glides.
// The body and both swept wings share one dynamic buffer across the city.
export function swifts(scene:T.Scene){
 // The 128 m visibility window is shorter than the minimum spacing.
 const points=new T.BufferAttribute(new Float32Array(maxSwifts*24*3),3)
 points.setUsage(T.DynamicDrawUsage)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',points)
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({color:0x362936,side:T.DoubleSide}))
 mesh.frustumCulled=false;scene.add(mesh)
 const m=new T.Object3D(),v=new T.Vector3()
 let n=0
 function vertex(x:number,y:number,z:number){
   v.set(x,y,z).applyMatrix4(m.matrix)
   points.setXYZ(n++,v.x,v.y,v.z)
 }
 return (s:number,t:number,animals:Wildlife)=>{
   n=0
   for(const group of animals){
     const {at,direction,height,manner}=group
     if(at>s+112)break
     if(at<s-16||group.kind!=='swift')continue
     const visible=ease(at-s,-16,-10)*ease(at-s,112,92)
     for(const p of group.members){
       const phase=p.phase+direction*t*p.stride*(.48+.38*manner)
       const rx=p.reach,rz=p.rise+1
       const x=rx*Math.cos(phase),z=rz*Math.sin(phase)
       const wave=phase*2+p.bend
       const y=level(at)+height+p.x+(.6+1.4*manner)*Math.sin(wave)
       m.position.set(x+center(at)+group.direction*2,y,z-at)
       const beat=Math.sin(t*p.beat+p.phase)*Math.max(0,Math.sin(phase*2.7+p.phase))*.32
       m.rotation.set(-direction*.26*Math.cos(wave),Math.atan2(-direction*rx*Math.sin(phase),direction*rz*Math.cos(phase)),direction*(.38+.25*Math.sin(phase)),'YXZ')
       m.scale.setScalar(visible*p.scale)
       m.updateMatrix()
       for(const side of [-1,1]){
         vertex(0,0,.24);vertex(.081*side,0,.02);vertex(0,0,-.17)
         vertex(0,0,-.02);vertex(.086*side,0,-.24);vertex(0,0,-.14)
         vertex(0,0,.12);vertex(.24*side,.06+beat*.38,.10);vertex(0,0,-.08)
         vertex(0,0,-.08);vertex(.24*side,.06+beat*.38,.10);vertex(.46*side,beat,-.16)
       }
     }
   }
   geo.setDrawRange(0,n)
   mesh.visible=n>0
   if(!n)return
   points.clearUpdateRanges();points.addUpdateRange(0,n*3);points.needsUpdate=true
 }
}
