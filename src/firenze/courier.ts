import {anatomy,features,hairFibre} from './anatomy'
import {textile,portraitAtlas,silkAtlas} from './surfaces'
import {headdress,ornamentMaterial,shoulderCape} from './finery'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Hero} from '../hero'

export async function courier(ready?:Promise<void>){
 const model=await new GLTFLoader().loadAsync('./assets/models/hero.glb')
 await ready
 const study=anatomy(model)
 const body=model.scene
 // Keep the original skin and animation rig. Accessories are replaced in bind space.
 body.traverse(node=>{
   if(!(node instanceof T.Mesh))return
   const m=node.material as T.MeshStandardMaterial
   const id=model.parser.associations.get(m)?.materials
   if(study&&portraitAtlas){
     if(id===3||id===4)node.visible=false
     if(id===0){
       // The skin primitive also contains both hands and forearms.
       const geo=node.geometry as T.BufferGeometry,tri=geo.index!,p=geo.attributes.position
       const keep:number[]=[]
       for(let j=0;j<tri.count;j+=3)if(Math.abs(p.getX(tri.getX(j)))>.28)
         keep.push(tri.getX(j),tri.getX(j+1),tri.getX(j+2))
       geo.setIndex(keep)
     }
   }
   if(id===8||id===10)node.visible=false
   if(id===1||id===2||id===5||id===6||id===9){
     m.bumpMap=textile(id<=2?3:2)
     m.bumpScale=id<=2?.023:.015
   }
   if(id===1){
     const geo=node.geometry as T.BufferGeometry
     const p=geo.attributes.position,colors=[],c=new T.Color(),uv=[]
     for(let i=0;i<p.count;i++){
       const x=p.getX(i),y=p.getY(i),z=p.getZ(i),arm=Math.abs(x)>.225
       c.setHex(arm?0xffefcd:0xa55632)
       if(silkAtlas){
         c.setScalar(arm?1.12:1.55)
         if(arm)uv.push(.75+.145*Math.atan2(y-1.446,Math.abs(z+.05)+.001),.48-.45*Math.min(1,(Math.abs(x)-.225)/.35))
         else uv.push(.75+.94*x,.52+.45*T.MathUtils.clamp((y-1.05)/.49,0,1))
       }
       colors.push(c.r,c.g,c.b)
     }
     if(silkAtlas){
       geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
       m.map=silkAtlas;m.color.set(0xffffff)
       m.bumpMap=silkAtlas;m.bumpScale=.002
     }
     geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));m.vertexColors=true
   }
   if(id===2)m.color.set(0x594139)
   if(id===1||id===5||id===6||id===7||id===9){
     const geo=node.geometry as T.BufferGeometry
     const p=geo.attributes.position,idx=geo.index
     if(!idx)return
     const keep:number[]=[]
     for(let i=0;i<idx.count;i+=3){
       const face=[idx.getX(i),idx.getX(i+1),idx.getX(i+2)]
       // Remove the pack's two harnesses and brass clasps, preserving
       // the wristbands and the belt on these same two primitives.
       if((id===6||id===7)&&face.every(j=>p.getY(j)>1.11&&Math.abs(p.getX(j))<.24))continue
       if(face.every(j=>p.getY(j)>1.63)||face.every(j=>p.getZ(j)<(id===1?-.194:-.125)&&p.getY(j)>1.02&&Math.abs(p.getX(j))<.24))continue
       keep.push(...face)
     }
     geo.setIndex(keep)
   }
 })
 const mount=(name:string,x:number,y:number,z:number)=>{
   const group=new T.Group()
   group.position.set(x,y,z);body.add(group);body.getObjectByName(name)!.attach(group)
   return group
 }
 const head=mount('Head',0,1.691,-.012)
 let eyelids:T.InstancedBufferAttribute|undefined
 if(study&&portraitAtlas){
   // The street draws its own instances from study.head with a different
   // expression buffer. Keep the messenger's eyelids independent.
   const face=new T.InstancedMesh(study.head.clone(),new T.MeshStandardMaterial(),1)
   face.setMatrixAt(0,new T.Matrix4().makeScale(.96,1,1))
   face.setColorAt(0,new T.Color(0xb7795b))
   eyelids=features(face,portraitAtlas)
   eyelids.setXYZW(0,0,0,0,.05)
   const mane=new T.Mesh(study.locks,hairFibre())
   mane.material.color.multiply(new T.Color(0x39211b))
   const neck=new T.Mesh(new T.CylinderGeometry(.056,.082,.177,24),new T.MeshStandardMaterial({color:0x8e5846}))
   neck.position.set(0,-.161,-.012)
   head.add(face,mane,neck)
 }
 const finish=ornamentMaterial()
 head.add(new T.Mesh(headdress('courier'),finish))
 const back=mount('spine_03',0,1.538,-.195)
 const mantle=new T.Mesh(shoulderCape(),finish)
 mantle.position.z=.157
 mantle.scale.set(1.055,1,1.08)
 back.add(mantle)
 const fabric=silkAtlas?.clone()
 if(fabric){
   fabric.repeat.set(.493,.493);fabric.offset.set(.0035,.5035)
   fabric.needsUpdate=true
 }
 const cloth=new T.PlaneGeometry(1,1,36,28)
 const cape=new T.Mesh(cloth,new T.MeshStandardMaterial({map:fabric??null,
   color:fabric?new T.Color().setScalar(1.7):new T.Color(0x19295a),
   roughness:.72,bumpMap:fabric??null,bumpScale:.0018}))
 const lining=new T.Mesh(cloth,new T.MeshLambertMaterial({color:0xb76c1c,side:T.BackSide}))
 // Widen the courier's sprint around the mean hip pose. Keep each
 // footfall at the original phase and leave the landing clips alone.
 const sprint=model.animations.find(c=>c.name==='Sprint_Loop')!
 for(const track of sprint.tracks){
   if(!/^thigh_[lr]\.quaternion$/.test(track.name))continue
   const q=new T.Quaternion(),mean=new T.Quaternion()
   for(let j=0;j<track.values.length;j+=4)mean.slerp(q.fromArray(track.values,j),4/(j+4))
   for(let j=0;j<track.values.length;j+=4)
     q.fromArray(track.values,j).slerp(mean,-.06).normalize().toArray(track.values,j)
 }
 const hero=new Hero(model,false)
 hero.root.add(cape);cape.add(lining);cape.frustumCulled=lining.frustumCulled=false
 body.traverse(node=>node.castShadow=false)
 const pos=cloth.attributes.position,uv=cloth.attributes.uv
 const seam=new T.Vector3(),shoulders=new T.Matrix4()
 // The collar follows the spine but the fabric hangs in gravity space
 // instead of rotating rigidly up with every stride.
 function flutter(t:number,wind:number,bank:number,spin:number){
   if(eyelids){
     const phase=(t+.18*Math.sin(t*1.32))%3.61
     eyelids.setY(0,1-T.MathUtils.smoothstep(Math.abs(phase-1.84),.013,.09))
     eyelids.needsUpdate=true
   }
   back.getWorldPosition(cape.position)
   hero.root.worldToLocal(cape.position)
   shoulders.copy(hero.root.matrixWorld).invert().multiply(back.matrixWorld)
   const hang=Math.min(.836,Math.max(.21,cape.position.y-.15))
   for(let i=0;i<pos.count;i++){
     const u=uv.getX(i)*2-1,v=1-uv.getY(i)
     const wave=Math.sin(t*8-v*5+u*1.6)
     const fold=Math.sin(11*u+v*1.7+.93*v*Math.sin(t*3-v*4))*(.017+.029*v)
       +Math.sin(23*u-v*3.1+t*.72)*(.012-.007*v)
     const lift=v*v*wind
     const free=T.MathUtils.smoothstep(v,0,.205)
     // Sew the first row underneath the mantle, including the shoulders'
     // swivel, and ease into the freely moving fabric below it.
     if(free<1){
       seam.set(-.164*u,-.066+.014*u,-.018+.056*u*u)
         .applyMatrix4(shoulders).sub(cape.position)
     }
     const x=u*(.173+.268*v)+v*(.106+.178*wind)+lift*.055*wave-v*v*(.32*bank+.37*spin)
     const y=-.037-hang*v+(.18+.19*Math.abs(spin))*lift+.056*v*wave+.046*u*v+.04*fold
     const z=.047+Math.sin(v*2.53)*.224+v*(.149+.35*wind)-(.061+.036*(1-v))*u*u+fold
     if(free===1)pos.setXYZ(i,x,y,z)
     else pos.setXYZ(i,seam.x+(x-seam.x)*free,seam.y+(y-seam.y)*free,seam.z+(z-seam.z)*free)
   }
   pos.needsUpdate=true
   cloth.computeVertexNormals()
 }
 return {hero,flutter,study}
}
