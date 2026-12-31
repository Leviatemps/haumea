import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {anatomy} from '../firenze/anatomy'
import {Hero} from '../hero'

// Refit the shared animation rig in bind space. No new skeleton or duplicate
// animation download when the player changes worlds.
export async function runner(){
 const model=await new GLTFLoader().loadAsync('./assets/models/hero.glb')
 const scene=model.scene
 scene.traverse(node=>{
   if(!(node instanceof T.Mesh))return
   const m=node.material as T.MeshStandardMaterial
   const id=model.parser.associations.get(m)?.materials
   if(id==null)return
   if(id>=8&&id!==9){node.visible=false;return}
   const geo=node.geometry as T.BufferGeometry
   const tri=geo.index!,pos=geo.attributes.position
   if(id===1||id===3||id>4){
     const keep:number[]=[]
     for(let j=0;j<tri.count;j+=3){
       const face=[tri.getX(j),tri.getX(j+1),tri.getX(j+2)]
       if(id===3&&face.every(n=>pos.getY(n)<1.668&&pos.getZ(n)>-.015))continue
       if(id>4&&face.every(n=>pos.getY(n)>1.105&&Math.abs(pos.getX(n))<.32))continue
       if(id>4&&face.every(n=>pos.getY(n)<1.078&&pos.getY(n)>.92&&Math.abs(pos.getX(n))>.08))continue
       if(id===1&&face.every(n=>pos.getZ(n)<-.19&&Math.abs(pos.getX(n))<.22))continue
       keep.push(...face)
     }
     geo.setIndex(keep)
   }
   if(id===1||id===2||id>4){
     const colors=[],c=new T.Color()
     m.color.set(0xffffff);m.vertexColors=true;m.metalness=id===7?.43:0
     for(let i=0;i<pos.count;i++){
       const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
       let tint=0x262e3b
       if(id===1){
         tint=y<1.09?0x142334:Math.abs(x)>.31?0x20485a:0x14637a
       }else if(y<.132)tint=id===9?0x475465:y<.037||z>-.08?0xf9f6ed:0xff6515
       else if(id===7)tint=0xf77821
       else if(id>4)tint=id===6?0x162130:0x364052
       c.setHex(tint);colors.push(c.r,c.g,c.b)
     }
     geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
     if(id===1){
       // Diagonal reflective seam follows the skinned ripstop jacket.
       geo.setAttribute('seam',new T.Float32BufferAttribute(Array.from({length:pos.count},(_,i)=>
         pos.getY(i)-1.354+.27*pos.getX(i)),1))
       m.onBeforeCompile=shader=>{
         shader.vertexShader='attribute float seam; varying float band;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n band=seam;')
         shader.fragmentShader='varying float band;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n if(abs(band)<.018)diffuseColor.rgb=vec3(1.,.165,.008);')
       }
     }
   }
   if(id===0){
     m.color.set(0xffe6d1)
     for(let i=0;i<pos.count;i++){
       const y=pos.getY(i),z=pos.getZ(i)
       if(y<1.57||Math.abs(pos.getX(i))>.101)continue
       const jaw=T.MathUtils.smoothstep(y,1.57,1.645)*(1-T.MathUtils.smoothstep(y,1.645,1.682))
       pos.setX(i,pos.getX(i)*(1-.09*jaw))
       if(z>.065)pos.setZ(i,z-Math.max(0,z-.07)*.22)
     }
     geo.computeVertexNormals()
   }
   if(id===3)m.color.set(0x292835)
 })
 const shell=new T.MeshStandardMaterial({color:0x132e3f,roughness:.71})
 const cuff=new T.MeshStandardMaterial({color:0x192331,metalness:.29})
 const flare=new T.MeshStandardMaterial({color:0xff741e})
 function part(bone:string,geometry:T.BufferGeometry,material:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,angle=0){
   const mesh=new T.Mesh(geometry,material)
   mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.z=angle
   scene.add(mesh);scene.getObjectByName(bone)!.attach(mesh)
 }
 const ball=new T.SphereGeometry(1,20,12),block=new T.BoxGeometry()
 part('spine_03',ball,shell,0,1.485,-.134,.174,.091,.092)
 for(const k of [-1,1]){
   const side=k===1?'l':'r'
   part('spine_03',ball,shell,.072*k,1.495,-.116,.132,.087,.089,.39*k)
   part('lowerarm_'+side,ball,cuff,k*.524,1.452,-.057,.158,.067,.067)
   part('lowerarm_'+side,block,cuff,k*.638,1.466,-.11,.135,.064,.051)
   part('lowerarm_'+side,block,flare,k*.663,1.472,-.138,.061,.014,.006)
   part('thigh_'+side,block,cuff,k*.207,.78,-.017,.041,.163,.143)
   part('thigh_'+side,block,shell,k*.211,.839,-.017,.049,.043,.15)
   part('foot_'+side,block,flare,k*.127,.073,-.147,.091,.029,.03)
 }
 const body=anatomy(model)!
 const hero=new Hero(model,false)
 return {hero,body,wrist:scene.getObjectByName('hand_r')!}
}
