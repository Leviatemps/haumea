import * as T from 'three'

let faces:T.Texture|undefined
export let silkAtlas:T.Texture|undefined
export let portraitAtlas:T.Texture|undefined, clothAtlas:T.Texture|undefined
const maps:T.Texture[]=[]
export async function preloadSurfaces(){
 const loader=new T.TextureLoader()
 async function read(name:string){
   const image=await loader.loadAsync('./assets/textures/firenze-'+name+'.webp').catch(()=>undefined)
   if(image){image.colorSpace=T.SRGBColorSpace;image.anisotropy=4}
   return image
 }
 const [skin,weave,portraits,drapery,silk]=await Promise.all([read('faces'),read('weave'),read('visages'),read('draperie'),read('seta')])
 silkAtlas=silk;portraitAtlas=portraits;clothAtlas=drapery
 faces=skin
 if(!weave)return
 for(let i=0;i<4;i++){
   const m=weave.clone()
   m.offset.set(.01+.5*(i%2),.51-.5*Math.floor(i/2))
   m.repeat.set(.48,.48)
   maps[i]=m
 }
}
export const textile=(id:number)=>maps[id]??null
export function surface(id:number){
 return new T.MeshStandardMaterial({map:textile(id),color:new T.Color().setScalar(maps[id]?1.7:1),roughness:.89})
}

// Project the front of the head only. Fade to the instance skin at the
// temples and jaw. A negative tile keeps the original sculpted features.
export function portraits(mesh:T.InstancedMesh){
 if(!faces)return
 const attr=new T.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count*4),4)
 mesh.geometry.setAttribute('portrait',attr)
 const mat=mesh.material=(mesh.material as T.Material).clone()
 mat.onBeforeCompile=shader=>{
   shader.uniforms.portraits={value:faces}
   const shared='varying vec3 vFace; varying vec4 vPerson;\n'
   shader.vertexShader=shared+'attribute vec4 portrait;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n vFace=position;vPerson=portrait;')
   shader.fragmentShader=shared+'uniform sampler2D portraits;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec3 p=vFace;
     vec2 f=vec2(.5+p.x*4.85,.33+(.008-p.y)*6.12);
     f.y+=.078*vPerson.y*(1.-smoothstep(.02,.09,abs(f.y-.33)));
     float tile=max(0.,floor(vPerson.x+.5));
     // Vary the width of the brow and jaw independently. The lower
     // lip follows the speaking turn while the upper face stays still.
     float jaw=smoothstep(.43,.88,f.y);
     f.x+=(f.x-.5)*vPerson.w*mix(.17,-.21,jaw);
     float lip=.766+.011*mod(tile,2.)+.018*floor(tile*.5);
     float mouth=(1.-smoothstep(.078,.162,abs(f.x-.505)))*vPerson.z;
     float open=mouth*.039;
     f.y-=open*smoothstep(lip-.008,lip+open+.007,f.y);
     vec2 coord=.5*(vec2(mod(tile,2.),1.-floor(tile*.5))+clamp(vec2(f.x,1.-f.y),.027,.973));
     vec3 photo=texture2D(portraits,coord).rgb;
     photo*=1.-.62*mouth*(1.-smoothstep(.002,.012,abs(f.y-lip)));
     float mask=step(0.,vPerson.x)*smoothstep(.015,.072,p.z)*(1.-smoothstep(.085,.102,abs(p.x)))
       *(1.-smoothstep(.055,.105,p.y))*(1.-smoothstep(.10,.122,-p.y));
     diffuseColor.rgb=mix(diffuseColor.rgb,photo*mix(vec3(1.),clamp(diffuseColor.rgb/vec3(.62,.31,.16),.5,1.4),.28),mask);
   `)
 }
 return attr
}
