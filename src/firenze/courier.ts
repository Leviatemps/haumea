import {textile,surface} from './surfaces'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {Hero} from '../hero'
import {paint} from './paint'

export async function courier(ready?:Promise<void>){
 const model=await new GLTFLoader().loadAsync('./assets/models/hero.glb')
 await ready
 const body=model.scene
 // Keep the original skin and animation rig. Accessories are replaced in bind space.
 body.traverse(node=>{
   if(!(node instanceof T.Mesh))return
   const m=node.material as T.MeshStandardMaterial
   const id=model.parser.associations.get(m)?.materials
   if(id===8||id===10)node.visible=false
   if(id===1||id===2||id===5||id===6||id===9){
     m.bumpMap=textile(id<=2?3:2)
     m.bumpScale=id<=2?.023:.015
   }
   if(id===1){
     const geo=node.geometry as T.BufferGeometry
     const p=geo.attributes.position,colors=[],c=new T.Color()
     for(let i=0;i<p.count;i++){
       c.setHex(Math.abs(p.getX(i))>.225?0xffefcd:0xa55632)
       colors.push(c.r,c.g,c.b)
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
 const sphere=new T.SphereGeometry(1,20,12),box=new RoundedBoxGeometry(2,2,2,2,.19)
 function piece(group:T.Group,shape:T.BufferGeometry,col:number,x:number,y:number,z:number,w:number,h:number,d:number){
   const mesh=new T.Mesh(shape,new T.MeshStandardMaterial({color:col}))
   mesh.position.set(x,y,z);mesh.scale.set(w,h,d);group.add(mesh)
   return mesh
 }
 const head=mount('Head',0,1.78,0)
 for(let i=-3;i<=3;i++){
   const yaw=i*.43
   const curl=.5+.5*Math.sin(i*4.3)
   const lock=piece(head,sphere,i%2?0x351b14:0x43251a,.094*Math.sin(yaw),-.066-.014*curl,-.109*Math.cos(yaw),.037,.051+.014*curl,.035)
   lock.rotation.set(.16*Math.cos(yaw),yaw,.14+.21*curl)
 }
 piece(head,sphere,0x211c39,0,0,0,.136,.047,.142)
 piece(head,sphere,0xb57933,0,-.014,0,.135,.005,.14)
 piece(head,sphere,0x313166,.027,.049,0,.17,.073,.165).rotation.z=-.13
 piece(head,sphere,0xe3aa49,-.124,.016,-.075,.019,.02,.018)
 piece(head,sphere,0x96252a,-.132,.016,-.088,.011,.012,.008)
 const sack=mount('pelvis',.209,.889,-.197)
 const lily=new Path2D('M0 -123 Q-36 -76 -17 -42 Q0 -3 0 24 Q0 -3 17 -42 Q36 -76 0 -123 M0 18 Q-16 -57 -74 -55 C-133 -53 -120 26 -68 6 C-96 -3 -72 -48 -31 2 L-13 22 M0 18 Q16 -57 74 -55 C133 -53 120 26 68 6 C96 -3 72 -48 31 2 L13 22 M-36 19 H36 V32 H-36 Z M-7 32 Q-9 68 -35 57 Q-33 79 -9 63 L0 92 L9 63 Q33 79 35 57 Q9 68 7 32')
 const flap=paint(256,192,p=>{
   const g=p.createLinearGradient(0,0,0,192)
   g.addColorStop(0,'#532411');g.addColorStop(.24,'#ae6031');g.addColorStop(1,'#763821')
   p.fillStyle=g;p.fillRect(0,0,256,192)
   p.strokeStyle='#e7ae6a';p.lineWidth=3;p.setLineDash([6,5]);p.strokeRect(12,13,232,164)
   p.strokeStyle='#4a210d';p.setLineDash([]);p.lineWidth=5;p.strokeRect(6,7,244,176)
   p.save();p.translate(128,85);p.scale(.42,.42)
   p.fillStyle='#552915';p.fill(lily)
   p.translate(0,-5);p.fillStyle='#d29251';p.fill(lily)
   p.restore()
 },32)
 piece(sack,box,0x522a1c,0,0,0,.151,.127,.065)
 const cover=piece(sack,box,0xffffff,0,.047,-.071,.16,.09,.019)
 cover.material.map=flap;cover.material.bumpMap=textile(2);cover.material.bumpScale=.035
 piece(sack,box,0x663219,0,-.036,-.1,.029,.068,.011)
 piece(sack,box,0xeeb15a,0,-.021,-.113,.036,.027,.008)
 piece(sack,box,0x6f3417,0,-.021,-.122,.023,.014,.006)
 const belt=mount('spine_03',0,1.235,-.163)
 piece(belt,box,0x5d301b,0,0,0,.035,.337,.017).rotation.z=.624
 for(const x of [-.024,.024])piece(belt,box,0xb67c48,x,0,-.019,.0023,.325,.002).rotation.z=.624
 const back=mount('spine_03',0,1.538,-.195)
 piece(back,sphere,0x1e2b51,0,.015,.075,.224,.069,.17)
 piece(back,sphere,0x253361,0,-.013,.071,.236,.065,.181)
 piece(back,sphere,0xb98742,0,-.024,.071,.237,.006,.183)
 const fabric=paint(512,512,p=>{
   p.fillStyle='#19295a';p.fillRect(0,0,512,512)
   p.lineWidth=1
   for(let j=0;j<512;j+=3){
     p.fillStyle='#8391bd19';p.fillRect(0,j,512,1);p.fillRect(j,0,1,512)
   }
   const gold=p.createLinearGradient(0,0,482,257)
   gold.addColorStop(0,'#a86620');gold.addColorStop(.53,'#ffde87');gold.addColorStop(1,'#cf933c')
   p.strokeStyle=gold;p.fillStyle=gold
   p.lineWidth=7;p.strokeRect(4,4,504,504)
   p.lineWidth=2;p.strokeRect(26,26,460,460)
   p.save();p.translate(256,256)
   for(let i=0;i<4;i++){
     for(let j=-232;j<233;j+=13){
       p.beginPath();p.ellipse(j,240,6,2.4,.53,0,Math.PI*2);p.fill()
     }
     p.rotate(Math.PI/2)
   }
   p.scale(.9,.9)
   p.fill(lily)
   for(const k of [-1,1]){
     p.save();p.scale(k,1)
     p.beginPath();p.moveTo(6,124);p.quadraticCurveTo(102,112,118,20);p.stroke()
     for(let j=1;j<=10;j++){
       const a=j*.134
       p.beginPath();p.ellipse(118*Math.sin(a),119*Math.cos(a),8,3.8,-a+(j%2?.54:-.54),0,Math.PI*2);p.fill()
     }
     p.restore()
   }
   p.restore()
 },13)
 const cloth=new T.PlaneGeometry(1,1,24,18)
 const cape=new T.Mesh(cloth,new T.MeshStandardMaterial({map:fabric,roughness:.82,bumpMap:textile(3),bumpScale:.045}))
 const lining=new T.Mesh(cloth,new T.MeshLambertMaterial({color:0xb76c1c,side:T.BackSide}))
 // Batch the rigid ornaments once per bone. The flap keeps its leather map.
 for(const group of [head,sack,belt,back]){
   const pieces=group.children.filter((piece):piece is T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>=>piece instanceof T.Mesh&&!piece.material.map)
   const geometry=pieces.map(piece=>{
     const g=piece.geometry.index?piece.geometry.toNonIndexed():piece.geometry.clone()
     piece.updateMatrix();g.applyMatrix4(piece.matrix)
     const colors=new Float32Array(g.attributes.position.count*3)
     for(let i=0;i<colors.length;i+=3)piece.material.color.toArray(colors,i)
     g.setAttribute('color',new T.BufferAttribute(colors,3));return g
   })
   const merged=mergeGeometries(geometry)
   group.remove(...pieces)
   const finish=surface(group===head?3:2);finish.vertexColors=true
   group.add(new T.Mesh(merged,finish))
 }
 const hero=new Hero(model,false)
 hero.root.add(cape);cape.add(lining);cape.frustumCulled=lining.frustumCulled=false
 body.traverse(node=>node.castShadow=false)
 const pos=cloth.attributes.position,uv=cloth.attributes.uv
 // The collar follows the spine but the fabric hangs in gravity space
 // instead of rotating rigidly up with every stride.
 function flutter(t:number,wind:number,bank:number,spin:number){
   back.getWorldPosition(cape.position)
   hero.root.worldToLocal(cape.position)
   const hang=Math.min(.836,Math.max(.21,cape.position.y-.15))
   for(let i=0;i<pos.count;i++){
     const u=uv.getX(i)*2-1,v=1-uv.getY(i)
     const wave=Math.sin(t*8-v*5+u*1.6)
     const fold=Math.sin(9*u+v*1.7+t*2.7)*(.019+.048*v)
     const lift=v*v*wind
     pos.setXYZ(i,u*(.228+.213*v)+v*(.106+.178*wind)+lift*.055*wave-v*v*(.32*bank+.37*spin),
       -hang*v+(.18+.19*Math.abs(spin))*lift+.079*v*wave+.066*u*v+.04*fold,
       .111+Math.sin(v*2.53)*.245+v*(.112+.35*wind)-.055*u*u+fold)
   }
   pos.needsUpdate=true
   cloth.computeVertexNormals()
 }
 return {hero,flutter}
}
