import * as T from 'three'
import {snap,type Household} from './daily'

// One indexed piece of geometry for all occupied sills in sight. The grid
// hangs from the grips and integrates equal length strips down each fold.
const cols=12,rows=18,capacity=6,vertices=(cols+1)*(rows+1)
export function windowLinen(scene:T.Scene){
 const geo=new T.BufferGeometry()
 const positions=new T.BufferAttribute(new Float32Array(vertices*capacity*3),3).setUsage(T.DynamicDrawUsage)
 const colors=new T.BufferAttribute(new Float32Array(vertices*capacity*3),3)
 const indices:number[]=[]
 const tint=new T.Color()
 for(let n=0;n<capacity;n++)for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){
   const j=n*vertices+r*(cols+1)+c
   tint.setHex(r===15||r===17?0xa64a35:r===16?0xedbd72:0xfff0ce)
   tint.multiplyScalar(.94+.05*Math.sin(c*2.35))
   colors.setXYZ(j,tint.r,tint.g,tint.b)
   if(c<cols&&r<rows)indices.push(j,j+cols+1,j+1,j+1,j+cols+1,j+cols+2)
 }
 geo.setAttribute('position',positions)
 geo.setAttribute('color',colors)
 geo.setIndex(indices)
 const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),1)
 mesh.frustumCulled=false
 mesh.visible=false
 scene.add(mesh)
 let count=0
 const point=new T.Vector3()
 function hang(matrix:T.Matrix4,h:Household,t:number){
   if(count===capacity)return
   const base=vertices*count++
   const lift=snap(h,t)
   for(let c=0;c<=cols;c++){
     const u=c/cols-.5,fold=Math.cos(6*Math.PI*u+h.phase)
     let y=.158+.248*lift-.128*(.25-u*u)
     let z=.452+.085*lift
     for(let r=0;r<=rows;r++){
       const v=r/rows
       if(r){
         const flick=snap(h,t-.54*v)
         const angle=.13+.028*fold+flick*1.14+.09*v*Math.sin(3*t-5*v+h.phase)
         y-=.059*Math.cos(angle)
         z+=.059*Math.sin(angle)
       }
       point.set(u*(.57+.155*v),y,z+v*.035*fold).applyMatrix4(matrix)
       positions.setXYZ(base+r*(cols+1)+c,point.x,point.y,point.z)
     }
   }
 }
 function finish(){
   mesh.visible=count>0
   mesh.count=count?1:0
   if(count){
     geo.setDrawRange(0,count*cols*rows*6)
     positions.clearUpdateRanges();positions.addUpdateRange(0,count*vertices*3)
     positions.needsUpdate=true
     geo.computeVertexNormals()
   }
   count=0
 }
 return {hang,finish}
}
