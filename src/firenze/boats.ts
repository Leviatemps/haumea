import * as T from 'three'
import {currentMap,surfaceGLSL,waterHeight,wavesGLSL} from './current'
import {hull,rig} from './shipyard'

const waterY=-16.74
// x, station and rig. The fishing boats stay close to the bank.
const moorings=[[26,1554,1],[32,1640,2],[22.92,1716,0],[29,1844,1],[24,1908,2],[33,1960,0]]
const mooringHeading=[.36,-.31,-.075,.51,-.22,.32]
const lengths=[1.11,1.04,.84],widths=[1.04,1.13,.77]
const channel=[[17,233,0],[30,248,1],[15,273,1],[46,299,0],[21,318,0],[13.2,349,2],[35,346,1]]
const drift=(i:number)=>.39+.061*(i%4)
const swing=(i:number)=>i===5?.62:1.75
// Ease into sheltered water instead of stopping the course clock at 55 s.
function trip(seconds:number){return 55*Math.tanh(Math.max(0,seconds)/55)}
export function boatLocation(i:number,seconds:number,out:T.Vector3,elapsed=seconds){
 const [x,s]=channel[i]
 const t=trip(elapsed)
 out.set(x+swing(i)*Math.sin(t*.126+i*2),waterY,-s+t*drift(i))
 out.y+=waterHeight(out.x,out.z,seconds)
 return out
}

function wakes(clock:T.IUniform,flow:T.Texture){
 const patch=new T.PlaneGeometry(10,16,10,16).rotateX(-Math.PI/2).translate(0,0,-3)
 const speed=new T.InstancedBufferAttribute(new Float32Array(channel.length),1)
 patch.setAttribute('speed',speed)
 const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{clock,flow:{value:flow}},
   vertexShader:`
   attribute float speed;
   uniform float clock;
   varying vec2 q;
   varying vec3 wp;
   varying float fade,run;
   ${wavesGLSL}
   void main(){
     q=position.xz;
     run=speed;
     wp=(instanceMatrix*vec4(position,1.)).xyz;
     wp.y+=riverWave(wp.xz,clock).z+.015;
     vec4 p=viewMatrix*vec4(wp,1.);
     fade=1.-smoothstep(42.,105.,-p.z);
     gl_Position=projectionMatrix*p;
   }`,
   fragmentShader:`
   varying vec2 q;
   varying vec3 wp;
   varying float fade,run;
   ${surfaceGLSL}
   void main(){
     vec3 field=surface(wp.xz);
     float n=field.z*.124+field.x*.76;
     float d=abs(q.x);
     float aft=3.12-q.y;
     float r=q.y*.32;
     float contact=d-.86*max(.0,1.-r*r*(.79+.21*r*r))+n;
     float hull=1.-smoothstep(2.84,3.21,abs(q.y));
     float shade=.68*(1.-smoothstep(-.08,.87,contact))*hull;
     float rim=(1.-smoothstep(.0,.11,abs(contact-.085)))*hull;
     float turbulence=clamp(.58+1.23*field.z,.04,1.);
     // A pair of diverging bow waves, a smaller stern train and an
     // intermittent contact line. A moored hull has just the latter.
     float line=d-(.32+.25*aft)+n;
     float crest=(1.-smoothstep(.018,.138,abs(line)))+.48*(1.-smoothstep(.01,.12,abs(line+.36+n)));
     float trail=smoothstep(.15,2.4,aft)*(1.-smoothstep(2.,12.,aft));
     float stern=smoothstep(5.3,6.6,aft)*(1.-smoothstep(7.,13.,aft));
     float wash=(1.-smoothstep(.05,.46,abs(d-.145*(aft-5.))))*stern;
     float foam=clamp(.34*rim+run*(crest*trail+.66*wash),0.,1.)*turbulence;
     vec3 color=mix(vec3(.009,.027,.025),vec3(.87,.902,.81),foam);
     gl_FragColor=vec4(color,fade*min(.89,shade+.63*foam));
     #include <colorspace_fragment>
   }`
 })
 return {mesh:new T.InstancedMesh(patch,material,channel.length),speed}
}

export function flotilla(scene:T.Scene,fx:boolean,flow=currentMap(),mobile=false){
 const clock={value:0}
 const wood=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const pigment=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 // In the direct and reflected views the free edge breathes, and hands
 // follow the long sculling oar around its fixed pin.
 for(const mat of [wood,pigment])mat.onBeforeCompile=shader=>{
   shader.uniforms.clock=clock
   shader.vertexShader='attribute float flex; uniform float clock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     vec3 transformed=position;
     float phase=instanceMatrix[3].x*1.72;
     if(flex>=4.){
       float wind=flex-4.;
       float gust=clock*2.03+phase+position.y*.91;
       float sail=.104*sin(gust)+.039*sin(gust*2.17+position.z);
       transformed.x+=wind*sail;
       transformed.z+=wind*(.055*sin(gust*1.6)-.39*sail);
     }else if(flex!=0.){
       float beat=clock*1.89+phase;
       transformed.z+=.265*flex*sin(beat);
       transformed.y+=.072*flex*cos(beat);
     }
   `)
 }
 const hulls=new T.InstancedMesh(hull(),wood,channel.length)
 const rigs=[0,1,2].map(kind=>new T.InstancedMesh(rig(kind),wood,channel.length))
 const wake=fx?wakes(clock,flow):null
 const shades=[0xfff3e5,0xe2c0a3,0xba9d85,0xf5ebcc]
 channel.forEach((_,i)=>hulls.setColorAt(i,new T.Color(shades[i%shades.length])))
 hulls.add(...rigs)
 scene.add(hulls)
 if(wake){scene.add(wake.mesh);wake.mesh.frustumCulled=false}

 // Reflect the four instanced batches only. Geometry, wind and matrices
 // are shared and the render target is well below the screen resolution.
 const reflected=new T.Scene()
 reflected.scale.y=-1
 const mirror:T.IUniform<T.Texture|null>={value:null}
 const target=fx?new T.WebGLRenderTarget(mobile?224:480,mobile?312:270):null
 const batches=[hulls,...rigs]
 for(const source of batches){
   source.frustumCulled=false
   if(!fx)continue
   const twin=new T.InstancedMesh(source.geometry,pigment,channel.length)
   twin.instanceMatrix=source.instanceMatrix
   twin.instanceColor=source.instanceColor
   twin.frustumCulled=false
   reflected.add(twin)
 }
 function reflect(renderer:T.WebGLRenderer,camera:T.Camera){
   if(!target||!hulls.visible){mirror.value=null;return}
   const previous=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),shadows=renderer.shadowMap.enabled
   try{
     renderer.shadowMap.enabled=false
     renderer.setClearAlpha(0)
     renderer.setRenderTarget(target)
     renderer.render(reflected,camera)
   }finally{
     renderer.setRenderTarget(previous)
     renderer.setClearAlpha(alpha)
     renderer.shadowMap.enabled=shadows
   }
   mirror.value=target.texture
 }
 const pose=new T.Object3D()
 const update=(s:number,time:number,elapsed=time)=>{
   const quay=s>=1320&&s<1990
   hulls.visible=quay||s>28&&s<382
   if(wake)wake.mesh.visible=hulls.visible
   if(!hulls.visible)return
   const level=quay?-12.7:waterY
   const fleet=quay?moorings:channel
   reflected.position.y=2*level
   clock.value=time
   hulls.count=fleet.length
   for(const rig of rigs)rig.count=0
   const t=trip(elapsed)
   const passage=Math.tanh((elapsed-29)/23)
   for(let i=0;i<fleet.length;i++){
     const [bank,station,kind]=fleet[i]
     const slow=time*.047+i*2.7
     const heading=quay?.22*Math.cos(time*.12+i)+mooringHeading[i]+(i%3===0?Math.PI:0):
       Math.atan2(swing(i)*.126*Math.cos(t*.126+i*2),drift(i))
     if(quay){
       // The skiff swings at its mooring. Crewed boats make headway
       // in the direction of their bow without backing down the river.
       const z=kind===2?.62*Math.sin(slow):4.7*passage*Math.cos(heading)
       pose.position.set(bank+.65*Math.cos(slow),level,-station+z)
       pose.position.y+=waterHeight(pose.position.x,pose.position.z,time)
     }else boatLocation(i,time,pose.position,elapsed)
     const length=lengths[kind]+.027*(i%3),width=widths[kind]
     pose.scale.set(width,.95+.045*(i%3),length)
     const {x,z}=pose.position,dx=Math.sin(heading),dz=Math.cos(heading)
     // Sample opposing ends of the waterline in the boat's own frame.
     const a=length*2.34,b=width*.81
     const pitch=(waterHeight(x-dx*a,z-dz*a,time)-waterHeight(x+dx*a,z+dz*a,time))/(2*a)
     const roll=(waterHeight(x+dz*b,z-dx*b,time)-waterHeight(x-dz*b,z+dx*b,time))/(2*b)
     pose.rotation.set(pitch,heading,roll,'YXZ')
     pose.updateMatrix();hulls.setMatrixAt(i,pose.matrix)
     const rig=rigs[kind]
     rig.setMatrixAt(rig.count++,pose.matrix)
     if(wake){
       pose.position.y=level
       pose.rotation.x=pose.rotation.z=0
       pose.updateMatrix()
       wake.mesh.setMatrixAt(i,pose.matrix)
       wake.speed.setX(i,quay?(kind===2?0:.26*(1-passage*passage)):drift(i)*1.69*(1-(t/55)**2))
     }
   }
   for(let j=0;j<batches.length;j++){
     batches[j].instanceMatrix.needsUpdate=true
     if(fx)(reflected.children[j] as T.InstancedMesh).count=batches[j].count
   }
   if(wake){
     wake.mesh.count=hulls.count
     wake.mesh.instanceMatrix.needsUpdate=wake.speed.needsUpdate=true
   }
 }
 return Object.assign(update,{mirror,reflect})
}
