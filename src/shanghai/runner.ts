import type {stride} from './stride'
import {walking} from './walk'
import {portrait} from './portrait'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {anatomy} from '../firenze/anatomy'
import {Hero} from '../hero'

// The source rig shares a material between scalp, beard and brows. Retain
// complete connected locks, never fragments clipped at a fixed height.
function scalp(geo:T.BufferGeometry){
 const pos=geo.attributes.position,tri=geo.index!
 const parent=Int32Array.from({length:pos.count},(_,i)=>i)
 function root(i:number){
   while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}
   return i
 }
 for(let j=0;j<tri.count;j+=3){
   const a=root(tri.getX(j))
   parent[root(tri.getX(j+1))]=a
   parent[root(tri.getX(j+2))]=a
 }
 const hair=new Set<number>(),keep:number[]=[]
 for(let i=0;i<pos.count;i++)if(pos.getY(i)>1.75)hair.add(root(i))
 for(let i=0;i<tri.count;i++)if(hair.has(root(tri.getX(i))))keep.push(tri.getX(i))
 geo.setIndex(keep)
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
   const edge=T.MathUtils.smoothstep(z,.035,.068)*T.MathUtils.smoothstep(y,1.73,1.75)*(1-T.MathUtils.smoothstep(y,1.758,1.79))
   pos.setY(i,y+edge*(.011*Math.exp(-(((x+.015)/.024)**2))+.0008*Math.sin(x*452)))
 }
 geo.computeVertexNormals()
}

// Refit the shared animation rig in bind space. No new skeleton or duplicate
// animation download when the player changes worlds.
export async function runner(){
 const [model,classic,extra,lin]=await Promise.all([new GLTFLoader().loadAsync('./assets/models/hero.glb'),
   ...['portraits','cast','lin'].map(name=>new T.TextureLoader().loadAsync('./assets/shanghai/'+name+'.webp'))])
 for(const tex of [classic,extra,lin]){tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4}
 const atlas={classic,extra},lead={classic:lin,extra:lin}
 const expression=new T.Vector4()
 const wind={value:new T.Vector2()}
 const scene=model.scene,walkCycle=walking(model)
 scene.traverse(node=>{
   if(!(node instanceof T.Mesh))return
   const m=node.material as T.MeshStandardMaterial
   const id=model.parser.associations.get(m)?.materials
   if(id==null)return
   // The new portrait provides the eyes. Retain the eyeball geometry for
   // its volume but project the same skin coordinates across the eyelids.
   if(id===4)portrait(m,lead,expression)
   if(id>=8&&id!==9){node.visible=false;return}
   const geo=node.geometry as T.BufferGeometry
   const tri=geo.index!,pos=geo.attributes.position
   if(id===3)scalp(geo)
   if(id===1||id>4){
     const keep:number[]=[]
     for(let j=0;j<tri.count;j+=3){
       const face=[tri.getX(j),tri.getX(j+1),tri.getX(j+2)]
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
       m.roughness=.65
       // Diagonal reflective seam follows the skinned ripstop jacket.
       geo.setAttribute('seam',new T.Float32BufferAttribute(Array.from({length:pos.count},(_,i)=>
         pos.getY(i)-1.354+.27*pos.getX(i)),1))
       m.onBeforeCompile=shader=>{
         shader.uniforms.downdraft=wind
         shader.vertexShader='uniform vec2 downdraft;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
           #include <begin_vertex>
           float jacket=smoothstep(.99,1.08,position.y)*(1.-smoothstep(1.38,1.48,position.y));
           transformed.z+=.017*jacket*downdraft.x*sin(38.*position.y+12.*position.x+downdraft.y*26.);
         `)
         shader.vertexShader='attribute float seam; varying float band; varying vec3 weave;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n band=seam; weave=position;')
         shader.fragmentShader='varying float band; varying vec3 weave;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+`
           float trim=abs(band);
           float zip=abs(weave.x);
           float piping=abs(zip-.174+.15*(weave.y-1.3));
           float cuff=abs(abs(weave.x)-.312);
           if(trim<.018)diffuseColor.rgb=vec3(1.,.165,.008);
           if(trim>.019&&trim<.022)diffuseColor.rgb=vec3(.62,.67,.71);
           if(weave.z>.031&&zip<.01)diffuseColor.rgb=zip<.002?vec3(.32,.33,.31):vec3(.008,.015,.022);
           if(piping<.003||cuff<.003)diffuseColor.rgb*=.5;
           float fold=sin(weave.y*155.+sin(weave.x*37.)*1.7+weave.z*34.);
           diffuseColor.rgb*=1.-.17*fold*(1.-smoothstep(1.13,1.35,weave.y));
           float warp=654.*(weave.x+weave.z)+243.*weave.y;
           diffuseColor.rgb*=1.+.065*sin(warp)*(1.-smoothstep(1.,4.,fwidth(warp)));
           if(weave.z<-.06&&trim<.011&&zip<.145&&mod(weave.x,.014)<.007)diffuseColor.rgb*=1.38;
         `)
         shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
           float grazing=1.-abs(dot(normal,normalize(vViewPosition)));
           outgoingLight+=vec3(.039,.074,.09)*grazing*grazing*smoothstep(1.,1.4,weave.y);
           #include <opaque_fragment>
         `)
       }
     }
   }
   if(id===0){
     portrait(m,lead,expression)
     m.color.set(0xffe6d1)
     m.roughness=.76
     for(let i=0;i<pos.count;i++){
       const y=pos.getY(i),z=pos.getZ(i)
       if(y<1.57||Math.abs(pos.getX(i))>.101)continue
       const jaw=T.MathUtils.smoothstep(y,1.57,1.645)*(1-T.MathUtils.smoothstep(y,1.645,1.682))
       pos.setX(i,pos.getX(i)*(1-.09*jaw))
       if(z>.065)pos.setZ(i,z-Math.max(0,z-.07)*.22)
     }
     geo.computeVertexNormals()
   }
   if(id===3||id===2||id===6){
     if(id===3){m.color.set(0x231e21);m.roughness=.54}
     m.customProgramCacheKey=()=>'sh-weave-'+id
     m.onBeforeCompile=shader=>{
       const vars='varying vec3 thread;\n'
       shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
         thread=position;
       `)
       shader.fragmentShader=vars+shader.fragmentShader.replace('#include <color_fragment>',`
         #include <color_fragment>
         float x=abs(thread.x),y=thread.y,z=thread.z;
         ${id===3?`
           float fibre=thread.x*953.+y*336.+z*532.+4.*sin(65.*y+32.*z);
           diffuseColor.rgb*=1.16+.13*sin(fibre*.19)+.33*sin(fibre*1.35)*(1.-smoothstep(1.,4.,1.35*fwidth(fibre)));
         `:id===2?`
           float fold=cos(113.*y+4.*sin(18.*y)+2.*sin(33.*x)+47.*z);
           float seam=1.-smoothstep(.001,.005,abs(z+.024+.012*sin(14.*y)));
           diffuseColor.rgb*=1.12-.33*seam-.19*fold*smoothstep(.71,.91,1.-abs(y-.53));
         `:`
           float lace=abs(fract(z*50.+.5)-.5);
           if(y<.128&&y>.061&&z>-.034&&z<.069&&abs(x-.12)<.038&&lace<.125)diffuseColor.rgb=vec3(.92);
         `}
       `)
     }
   }
 })
 const shell=new T.MeshStandardMaterial({color:0x132e3f,roughness:.71})
 const collar=new T.MeshStandardMaterial({color:0x175168,roughness:.8})
 const cuff=new T.MeshStandardMaterial({color:0x192331,metalness:.29})
 const flare=new T.MeshStandardMaterial({color:0xff741e})
 function part(bone:string,geometry:T.BufferGeometry,material:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,angle=0){
   const mesh=new T.Mesh(geometry,material)
   mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.z=angle
   scene.add(mesh);scene.getObjectByName(bone)!.attach(mesh)
 }
 const ball=new T.SphereGeometry(1,20,12),block=new T.BoxGeometry()
 part('spine_03',ball,shell,0,1.485,-.134,.174,.091,.092)
 part('spine_03',ball,collar,0,1.525,-.041,.172,.037,.119)
 part('spine_03',ball,cuff,0,1.546,-.041,.135,.026,.097)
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
 const head=scene.getObjectByName('Head')!
 const chest=scene.getObjectByName('spine_03')!
 const arms=['l','r'].map(side=>scene.getObjectByName('upperarm_'+side)!)
 const joints=[head,chest,...arms].map(bone=>({bone,original:bone.quaternion.clone()}))
 let gaze=0
 function resetHead(){
   for(const {bone,original} of joints)bone.quaternion.copy(original)
 }
 function look(t:number,turn:number,effort:number,dt:number,m:ReturnType<typeof stride>){
   for(const {bone,original} of joints)original.copy(bone.quaternion)
   chest.rotateY(-m.shoulders)
   chest.rotateZ(m.tilt)
   chest.rotateX(m.tuck)
   arms[0].rotateZ(-m.spread);arms[1].rotateZ(m.spread)
   head.rotateY(m.shoulders*.64-.174*m.look)
   head.rotateX(m.pitch-.65*m.tuck)
   gaze=T.MathUtils.damp(gaze,turn,8,dt)
   head.rotateY(gaze*.24)
   head.rotateX(.013*Math.sin(3.9*t)*effort)
   const blink=T.MathUtils.smoothstep(Math.cos(1.65*t+.46*Math.sin(1.17*t)-2),.988,1)
   expression.set(effort,blink,effort*(.47+.31*Math.sin(t*4.7)),gaze)
 }
 return {hero,wind,body,atlas,walkCycle,look,resetHead,wrists:[scene.getObjectByName('hand_l')!,scene.getObjectByName('hand_r')!]}
}
