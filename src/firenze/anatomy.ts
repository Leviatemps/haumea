import * as T from 'three'
import type {GLTF} from 'three/addons/loaders/GLTFLoader.js'

// Use the courier's rest pose. Keep indexed vertices, but never alter the
// source positions, weights, materials or indices used by the running rig.
type Shape=T.BufferGeometry
type Vertex=(x:number,y:number,z:number)=>[number,number,number,number]
class Pattern {
 private xyz:number[]=[]
 private tint:number[]=[]
 private index:number[]=[]
 include(shape:Shape,test:(x:number,y:number,z:number)=>boolean,place:Vertex,reverse=false){
   const src=shape.attributes.position
   const ids=new Int32Array(src.count).fill(-1)
   const tri=shape.index!
   for(let j=0;j<tri.count;j+=3){
     const a=tri.getX(j),b=tri.getX(j+1),c=tri.getX(j+2)
     if(!test((src.getX(a)+src.getX(b)+src.getX(c))/3,
              (src.getY(a)+src.getY(b)+src.getY(c))/3,
              (src.getZ(a)+src.getZ(b)+src.getZ(c))/3))continue
     for(const i of [a,reverse?c:b,reverse?b:c]){
       if(ids[i]<0){
         const [x,y,z,shade]=place(src.getX(i),src.getY(i),src.getZ(i))
         ids[i]=this.xyz.length/3
         this.xyz.push(x,y,z);this.tint.push(shade,shade,shade)
       }
       this.index.push(ids[i])
     }
   }
   return this
 }
 bake(){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
   geo.setAttribute('color',new T.Float32BufferAttribute(this.tint,3))
   geo.setIndex(this.index)
   geo.computeVertexNormals()
   return geo
 }
}

// The hair primitive also contains brows and a beard. Follow connected
// vertices across UV seams to retain only the crown of the hairstyle.
function crown(geo:Shape){
 const p=geo.attributes.position,tri=geo.index!,n=p.count
 const roots=new Int32Array(n)
 const same=new Map<string,number>()
 const find=(i:number):number=>{
   while(roots[i]!==i)i=roots[i]=roots[roots[i]]
   return i
 }
 let high=0
 for(let i=0;i<n;i++){
   const k=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>x.toFixed(5)).join(',')
   roots[i]=same.get(k)??i;same.set(k,i)
   if(p.getY(i)>p.getY(high))high=i
 }
 for(let i=0;i<tri.count;i+=3){
   const j=find(tri.getX(i))
   roots[find(tri.getX(i+1))]=j;roots[find(tri.getX(i+2))]=j
 }
 const list:number[]=[]
 for(let i=0;i<tri.count;i+=3)if(find(tri.getX(i))===find(high))
   list.push(tri.getX(i),tri.getX(i+1),tri.getX(i+2))
 const result=new T.BufferGeometry()
 result.setAttribute('position',p)
 result.setIndex(list)
 return result
}

export function patterns(parts:Map<number,Shape>){
 const skin=parts.get(0),eyes=parts.get(4),hair=parts.get(3),upper=parts.get(6),sole=parts.get(9)
 if(!skin?.index||!eyes?.index||!hair?.index||!upper?.index||!sole?.index)return
 const skull:Vertex=(x,y,z)=>{
   // Collapse the flared neckline of the rig inside the separate throat.
   // The jaw keeps its full depth when the actor looks down at a book.
   const neck=T.MathUtils.smoothstep(y+Math.max(0,z)*.63,1.56,1.638)
   const occiput=T.MathUtils.smoothstep(y,1.6,1.657)
   const taper=z<0?Math.min(occiput,neck):neck
   return [x*1.13*neck,y-1.691,-.019+(.031+z*1.07)*taper,.37+.63*neck]
 }
 const head=new Pattern().include(skin,(_,y)=>y>1.536,skull).include(eyes,()=>true,skull).bake()
 const locks=new Pattern().include(crown(hair),()=>true,(x,y,z)=>[
   x*1.155,y-1.691,z*1.103+.012,.93+.20*Math.cos(240*x+44*y+98*z)
 ]).bake()
 // Sweep the grain back from the temples to the nape.
 const p=locks.attributes.position,uv=new T.BufferAttribute(new Float32Array(p.count*2),2)
 for(let j=0;j<p.count;j++){
   const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
   uv.setXY(j,x*4.8+.35*Math.sin(16*y)+z*1.2,y*4.65-z*3.1)
 }
 locks.setAttribute('uv',uv)
 const hand=(side:number)=>new Pattern().include(skin,x=>x>.706,(x,y,z)=>{
   // The knuckles stay prominent while the fingertips cup towards the
   // centre of the palm. The thumb remains on the forward side.
   const f=T.MathUtils.smoothstep(x,.835,.94)
   return [side*(y-1.448-.042*f*f),.809-x+.022*f,z+.055,.86+.13*Math.cos(f*5)]
 },side<0).bake()
 const shoe=new Pattern().include(upper,(x,y,z)=>x>0&&y<.149&&z>-.175,
   (x,y,z)=>[x-.127,y-.094,(z+.093)*.855,.64+.38*T.MathUtils.smoothstep(y,.018,.105)])
   .include(sole,(x,y)=>x>0&&y<.027,(x,y,z)=>[x-.127,Math.max(0,y)-.09,(z+.093)*.855,.235]).bake()
 return {head,locks,left:hand(-1),right:hand(1),shoe}
}
export type Anatomy=NonNullable<ReturnType<typeof patterns>>

export function anatomy(model:GLTF){
 const parts=new Map<number,Shape>()
 model.scene.traverse(node=>{
   if(!(node instanceof T.Mesh))return
   const id=model.parser.associations.get(node.material)?.materials
   if(id!==undefined)parts.set(id,node.geometry)
 })
 return patterns(parts)
}

const skin=[0xb7795b,0xcb9676,0xa96e52,0xa26b51,0x8e573d,0x814f37,0xd3987d,0xbe8669,0xa87555,0xb07c5a,0xac7255,0xd39a7d]
export function likeness(i:number,female:boolean,young:boolean,older:boolean,recent?:number[]){
 const n=(Math.imul(i^0x5b19,0xa4765d71)>>>12)%20
 const pair=older?(n<10?4:5):young?(n<5?2:0):n<7?0:n<14?1:n<16?2:3
 let tile=2*pair+Number(female)
 if(recent){
   // Try the least recently seen portrait within this age group. Order is
   // computed once by station, never from camera visibility or frame time.
   const alternatives=older?[4,5]:young?[0,2]:[0,1,2,3]
   let last=recent.lastIndexOf(tile)
   for(const k of alternatives){
     if(last===-1)break
     const candidate=k*2+Number(female),seen=recent.lastIndexOf(candidate)
     if(seen<last){last=seen;tile=candidate}
   }
   recent.push(tile)
   if(recent.length>4)recent.shift()
 }
 return {tile,skin:skin[tile]}
}

// In the close mesh, the jaw, nose and eyebrows vary in depth too.
// All facial landmarks below refer to the unmodified rest pose.
export function features(mesh:T.InstancedMesh,atlas:T.Texture){
 const ids=new T.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count*4),4).setUsage(T.DynamicDrawUsage)
 mesh.geometry.setAttribute('likeness',ids)
 const mat=mesh.material=new T.MeshStandardMaterial({roughness:.72,vertexColors:true})
 mat.onBeforeCompile=shader=>{
   const vars='varying vec3 features; varying vec4 person;\n'
   shader.uniforms.skinAtlas={value:atlas}
   shader.vertexShader=vars+'attribute vec4 likeness;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     features=position;
     person=likeness;
     float feminine=mod(person.x,2.);
     float jaw=1.-smoothstep(-.108,-.033,position.y);
     float bridge=smoothstep(.096,.132,position.z);
     float cheek=1.-smoothstep(.0,.043,abs(position.y+.021));
     float cheekbone=cheek*smoothstep(.021,.055,abs(position.x));
     float brow=1.-smoothstep(.0,.019,abs(position.y-.026));
     float face=smoothstep(.018,.074,position.z);
     float mature=step(1.5,person.x)*(1.-step(2.5,person.x));
     transformed.x*=1.+jaw*(person.w*.22-.105*feminine+.061*mature)+.035*cheekbone*feminine;
     transformed.z+=face*(.004*cheekbone+.003*brow+.003*mature*jaw);
     transformed.y+=face*(.0018*sign(position.x)*brow*person.w);
     transformed.z-=.005*person.z*jaw;
     transformed.y-=jaw*.006*person.z;
     transformed.z+=bridge*(person.w*.013-.006*feminine);
   `)
   shader.fragmentShader=vars+'uniform sampler2D skinAtlas;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     // Interpolating a tile number can turn 8 into 7.999999 on mobile GPUs.
     float t=floor(person.x+.5);
     float column=mod(t,4.);
     float row=floor(t*.25);
     float eyeY=.244+.016*mod(column,2.)-.006*step(1.5,row);
     float mouthY=(t==2.) ? .709 : .771+.007*mod(t,2.)+.011*row;
     if(row>1.5)mouthY=t==8. ? .768 : .796;
     vec3 p=features;
     float v=(.008-p.y)/.074;
     float along=mix(eyeY,mouthY,v);
     // Ease the last few rows across the forehead and underneath the lips.
     along+=.076*smoothstep(.031,.07,p.y);
     along-=.104*smoothstep(.076,.124,-p.y);
     float wide=smoothstep(.032,.086,abs(p.x));
     float u=.5+p.x*(6.09-.98*wide);
     float eyelid=(1.-smoothstep(.006,.013,abs(p.y-.008)))*smoothstep(.008,.025,abs(p.x));
     // Draw the upper lid down, leaving the tear line at full closure.
     float lid=person.y*eyelid;
     float openEye=along-eyeY;
     along-=.092*lid*(1.-smoothstep(.01,.06,openEye));
     float talk=person.z*(1.-smoothstep(.078,.158,abs(u-.5)));
     along-=talk*.04*smoothstep(mouthY-.012,mouthY+.06,along);
     vec2 st=(vec2(column,2.-row)+clamp(vec2(u,1.-along),.032,.968))/vec2(4.,3.);
     vec3 pigment=texture2D(skinAtlas,st).rgb;
     pigment*=1.-.7*talk*(1.-smoothstep(.003,.019,abs(along-mouthY)));
     // Shade the iris, preserving a small catchlight when the eye is open.
     vec2 eye=vec2(abs(u-.5)-.241,(along-eyeY)*1.13);
     float iris=(1.-smoothstep(.021,.051,length(eye)))*(1.-person.y);
     pigment*=1.-iris*.42;
     pigment*=1.-lid*.51*(1.-smoothstep(.003,.019,abs(openEye-.017)));
     pigment+=iris*vec3(.21,.195,.16)*(1.-smoothstep(.003,.011,length(eye+vec2(.004,.012))));
     float mask=smoothstep(.017,.062,p.z)*(1.-smoothstep(.029,.049,p.y))*
       (1.-smoothstep(.086,.112,-p.y))*(1.-smoothstep(.075,.096,abs(p.x)));
     float brow=1.-.24*smoothstep(.024,.068,p.y);
     float cheek=1.-smoothstep(.01,.04,length(vec2(abs(p.x)-.052,p.y+.026)));
     pigment*=vec3(1.+.064*cheek,1.-.028*cheek,1.-.016*cheek);
     float pores=fract(sin(dot(floor(p.xy*1630.),vec2(17.83,33.97)))*184.36);
     float matte=(.78+.079*(pores-.5)*(1.-smoothstep(.00045,.0018,fwidth(p.y))))*(1.-.25*smoothstep(.015,.118,-p.y));
     diffuseColor.rgb=brow*mix(matte*diffuseColor.rgb,1.065*pigment+.007*diffuseColor.rgb,.992*mask);
   `)
 }
 return ids
}

// A small, mipmapped tress avoids shimmering strands at running distance.
export function hairFibre(){
 const n=256,rgba=new Uint8Array(n*n*4)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const u=i*Math.PI*2/n,v=j*Math.PI*2/n
   const a=u+.11*Math.sin(v+2*u)+.048*Math.sin(v*2+u)
   const grain=.64+.14*Math.sin(a*19)+.144*Math.sin(75*a+Math.sin(3*v))
     +.094*Math.cos(119*a)+.08*Math.sin(3*v-a)
   const dye=Math.min(255,grain*272)
   rgba.set([dye,dye,dye,255],4*(j*n+i))
 }
 const texture=new T.DataTexture(rgba,n,n)
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true
 texture.needsUpdate=true
 return new T.MeshStandardMaterial({roughness:.58,vertexColors:true,map:texture,color:new T.Color().setScalar(1.81)})
}
