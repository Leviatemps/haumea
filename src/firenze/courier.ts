import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Hero} from '../hero'
import {paint} from './paint'

export async function courier(){
 const model=await new GLTFLoader().loadAsync('./assets/models/hero.glb')
 const body=model.scene
 // Keep the original skin and animation rig. Accessories are replaced in bind space.
 body.traverse(node=>{
   if(!(node instanceof T.Mesh))return
   const m=node.material as T.MeshStandardMaterial
   const id=model.parser.associations.get(m)?.materials
   if(id===8||id===10)node.visible=false
   if(id===1)m.color.set(0xc67041)
   if(id===2)m.color.set(0x706181)
   if(id===5||id===6||id===7||id===9){
     const geo=node.geometry as T.BufferGeometry
     const p=geo.attributes.position,idx=geo.index
     if(!idx)return
     const keep:number[]=[]
     for(let i=0;i<idx.count;i+=3){
       const face=[idx.getX(i),idx.getX(i+1),idx.getX(i+2)]
       if(face.every(j=>p.getY(j)>1.63)||face.every(j=>p.getZ(j)<-.155&&p.getY(j)>1.02&&Math.abs(p.getX(j))<.24))continue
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
 const sphere=new T.SphereGeometry(1,20,12),box=new T.BoxGeometry(2,2,2)
 function piece(group:T.Group,shape:T.BufferGeometry,col:number,x:number,y:number,z:number,w:number,h:number,d:number){
   const mesh=new T.Mesh(shape,new T.MeshStandardMaterial({color:col}))
   mesh.position.set(x,y,z);mesh.scale.set(w,h,d);group.add(mesh)
   return mesh
 }
 const head=mount('Head',0,1.78,0)
 for(let i=-3;i<=3;i++){
   const yaw=i*.43
   piece(head,sphere,0x331b14,.094*Math.sin(yaw),-.074+.009*Math.cos(i*3),-.109*Math.cos(yaw),.043,.056,.037)
 }
 piece(head,sphere,0x211c39,0,0,0,.136,.047,.142)
 piece(head,sphere,0x313166,.027,.049,0,.17,.073,.165).rotation.z=-.13
 piece(head,sphere,0xe3aa49,-.124,.016,-.075,.019,.02,.018)
 const sack=mount('pelvis',.226,.88,-.187)
 piece(sack,box,0x73371e,0,0,0,.153,.127,.065)
 piece(sack,box,0xaa5626,0,.054,-.074,.159,.079,.016)
 piece(sack,box,0xffbc53,0,-.015,-.096,.027,.021,.008)
 const back=mount('spine_03',0,1.53,-.147)
 const fabric=paint(512,512,p=>{
   p.fillStyle='#252968';p.fillRect(0,0,512,512)
   p.strokeStyle='#ffbc4c';p.lineWidth=15;p.strokeRect(5,5,502,502)
   p.lineWidth=3;p.strokeRect(21,21,470,470)
   p.fillStyle='#ffce6d';p.textAlign='center';p.font='245px serif';p.fillText('⚜',256,335)
 },9)
 const cloth=new T.PlaneGeometry(1,1,18,16)
 const cape=new T.Mesh(cloth,new T.MeshStandardMaterial({map:fabric,side:T.DoubleSide,roughness:.82}))
 back.add(cape)
 const hero=new Hero(model,false)
 body.traverse(node=>node.castShadow=false)
 const pos=cloth.attributes.position,uv=cloth.attributes.uv
 function flutter(t:number,wind:number){
   for(let i=0;i<pos.count;i++){
     const u=uv.getX(i)*2-1,v=1-uv.getY(i)
     const wave=Math.sin(t*12-v*6+u*2)*wind
     pos.setXYZ(i,u*(.23+v*.146)+.043*v*wave,-.67*v+wind*.07*v+.064*v*v*wave,
       -.085-.19*Math.sin(v*2.35)-v*(.07+wind*.22)+u*u*.14+.026*Math.cos(11*u+v+t*3))
   }
   pos.needsUpdate=true
   cloth.computeVertexNormals()
 }
 return {hero,flutter}
}
