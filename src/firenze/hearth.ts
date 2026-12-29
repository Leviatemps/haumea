import * as T from 'three'
import {offset} from './course'
import {paint,random} from './paint'

export type Flue={x:number,y:number,s:number}

// A single batch of soft wisps. Only the decorative flues emit smoke.
export function smoke(scene:T.Scene,sources:Flue[]){
 const r=random(841)
 const mist=paint(96,96,p=>{
   for(let i=0;i<42;i++){
     const a=r()*6.28,d=r()*23,x=48+Math.sin(a)*d,y=48+Math.cos(a)*d
     const g=p.createRadialGradient(x,y,0,x,y,23)
     g.addColorStop(0,'#ffefe82b');g.addColorStop(1,'#ffefe800')
     p.fillStyle=g;p.fillRect(x-23,y-23,46,46)
   }
 })
 const mat=new T.MeshBasicMaterial({map:mist,transparent:true,opacity:.22,depthWrite:false})
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(),mat,sources.length*5)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.frustumCulled=false;scene.add(mesh)
 const tmp=new T.Object3D()
 return (s:number,time:number)=>{
   mesh.count=0
   for(const f of sources){
     const dist=f.s+offset(f.s,s)-s
     if(dist>72||dist< -6)continue
     const fade=Math.min(1,(72-dist)/18,(dist+6)/3)
     for(let i=0;i<5;i++){
       const t=(time*.226+i*.2+f.s*.37)%1
       const scale=fade*(.6+t*2.7)*Math.min(t*12,1,(1-t)*4)
       tmp.position.set(f.x+t*(.26+Math.sin(time+f.s+t*4)*.26)+1.2*t*t,f.y+t*3.1,-s-dist-t*.6)
       tmp.rotation.z=t*2+f.s
       tmp.scale.set(scale,scale*1.35,1);tmp.updateMatrix()
       mesh.setMatrixAt(mesh.count++,tmp.matrix)
     }
   }
   mesh.visible=mesh.count>0
   mesh.instanceMatrix.needsUpdate=true
 }
}

export function brickwork(){
 const r=random(1645)
 return paint(192,384,p=>{
   p.fillStyle='#ad8869';p.fillRect(0,0,192,384)
   for(let j=0;j<20;j++)for(let i=-1;i<4;i++){
     const x=48*i+j%2*24,y=j*19.2
     p.fillStyle=r()<.5?'#b76642':'#ca7c51';p.fillRect(x,y,46,18)
     p.fillStyle='#ffcb9377';p.fillRect(x+1,y+1,44,2)
     p.fillStyle='#742d2659';p.fillRect(x+1,y+15,45,3)
     p.fillStyle='rgba(69,28,21,'+r()*.23+')';p.fillRect(x,y,46,18)
   }
   const soot=p.createLinearGradient(0,0,0,384)
   soot.addColorStop(0,'#291311ce');soot.addColorStop(.24,'#341d1600');soot.addColorStop(.8,'#41261a00');soot.addColorStop(1,'#472c28aa')
   p.fillStyle=soot;p.fillRect(0,0,192,384)
 },44)
}
