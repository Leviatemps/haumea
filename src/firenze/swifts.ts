import * as T from 'three'
import {center,level,offset} from './course'

// Each bird banks into its own ellipse, alternating short beats and glides.
// The body and both swept wings share one dynamic buffer across the city.
export function swifts(scene:T.Scene){
 const groups=[30,57,127,183,241,308,348,412,488,542,582,698,935,1030,1330,1565,1720,1911,2060,2280,2395,2690,2850,2970,3125,3300,3560,3820,3900,3940,4120,4380,4540,4860]
 const points=new T.BufferAttribute(new Float32Array(groups.length*5*24*3),3)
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
 return (s:number,t:number)=>{
   n=0
   for(const at of groups){
     const station=at+offset(at,s)
     if(station<s-16||station>s+112)continue
     for(let i=0;i<5;i++){
       const phase=at*.54+i*1.17+t*(.74+.05*i)
       const rx=3.25+.41*i,rz=5+i*.53
       const x=rx*Math.cos(phase),z=rz*Math.sin(phase)
       const y=level(at)+8.4+i*.67+1.23*Math.sin(phase*2+i)
       m.position.set(x+center(at)+(at>=241&&at<=348?8:0),y,z-station)
       const beat=Math.sin(t*26+i)*Math.max(0,Math.sin(phase*2.7))*.32
       m.rotation.set(-.15*Math.cos(phase*2+i),Math.atan2(-rx*Math.sin(phase),rz*Math.cos(phase)),.38+.25*Math.sin(phase),'YXZ')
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
   points.clearUpdateRanges();points.addUpdateRange(0,n*3);points.needsUpdate=true
 }
}
