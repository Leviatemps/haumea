import * as T from 'three'
import {center,ease,level,split} from './course'
import {enclosure,opening,sunGaps} from './urban'
import {random} from './paint'

// Shared by the panorama, the river, the roof light map and the courier.
// Florence faces -Z. The sun is above the river, to the right of the route.
export const sunward=new T.Vector3(.69,.46,-1).normalize()
export const castX=-sunward.x/sunward.y,castZ=-sunward.z/sunward.y
export const horizon=0xefd1ac
export function exposure(s:number,branch:number){
 const window=(a:number,b:number,c:number,d:number)=>ease(s,a,b)*(1-ease(s,c,d))
 const plaza=window(96,115,148,165)+opening(s)
 const river=window(148,185,392,444)+window(1470,1540,1950,2040)
 const alleys=window(610,660,735,762)+window(867,888,973,1000)+window(3005,3040,3140,3180)+window(3520,3590,3640,3700)
 const shade=window(29,55,86,111)+window(207,233,324,349)*(1-(branch===1?split(s):0))+
   window(448,469,482,504)+window(563,583,590,600)
 const narrows=window(3512,3540,3580,3608)+window(4402,4428,4476,4502)
 const cover=Math.min(1,shade+.61*alleys+.65*narrows+.96*enclosure(s))
 const warmth=.58+.16*Math.cos(s*Math.PI/500)+.25*plaza-.41*cover
 return {sun:4.31+.35*plaza+.38*river-.97*cover,sky:1.77-.26*cover,bounce:.63+.08*cover-.18*river,warmth}
}

export function afternoon(scene:T.Scene,renderer:T.WebGLRenderer,mobile:boolean,shadows:boolean){
 const sun=new T.DirectionalLight(0xffcf8a)
 const skylight=new T.HemisphereLight(0xc0dcff,0xefaf87)
 const bounce=new T.DirectionalLight(0xffbd83)
 bounce.position.set(-5,-1,4)
 scene.add(sun,sun.target,skylight,bounce)
 const fog=new T.Fog(horizon,25,178)
 scene.fog=fog
 const honey=new T.Color(0xffbf78),day=new T.Color(0xffe6c2)
 renderer.shadowMap.enabled=shadows
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false
 sun.castShadow=shadows
 const span=76,size=mobile?1024:2048
 const cam=sun.shadow.camera
 Object.assign(cam,{left:-span/2,right:span/2,top:span/2,bottom:-span/2,near:.1,far:170})
 cam.updateProjectionMatrix()
 sun.shadow.mapSize.setScalar(size)
 sun.shadow.bias=-.00022;sun.shadow.normalBias=.047
 sun.shadow.radius=mobile?1.85:3.24;sun.shadow.intensity=.89
 // Snap the cached map to the sun's texel grid so refreshes do not move
 // shadows on stationary walls. Level changes use the same grid.
 const u=new T.Vector3().crossVectors(cam.up,sunward).normalize()
 const v=new T.Vector3().crossVectors(sunward,u)
 const pitch=span/size
 let anchor=-100
 return (s:number,branch:number)=>{
   const light=exposure(s,branch)
   sun.intensity=light.sun;skylight.intensity=light.sky;bounce.intensity=light.bounce
   sun.color.lerpColors(day,honey,light.warmth)
   // Cool skylight remains in the shade while direct light warms at openings.
   skylight.color.setRGB(.48+.09*light.warmth,.68+.045*light.warmth,1)
   fog.color.setRGB(.736+.15*light.warmth,.633+.044*light.warmth,.52-.17*light.warmth)
   fog.near=24+light.warmth*7
   fog.far=164+light.warmth*18
   if(Math.abs(anchor-s)<10)return
   anchor=s
   const aim=sun.target.position.set(center(s+15),level(s+15),-s-15)
   for(const axis of [u,v]){
     const d=aim.dot(axis)
     aim.addScaledVector(axis,Math.round(d/pitch)*pitch-d)
   }
   sun.position.copy(aim).addScaledVector(sunward,80)
   renderer.shadowMap.needsUpdate=shadows
 }
}

// The translucent strips start in openings between buildings and follow
// the direction of the sun down to the local roof or pavement.
export function atmosphere(scene:T.Scene,mobile:boolean,motion:boolean){
 const r=random(1484)
 const pos:number[]=[],uv:number[]=[],indices:number[]=[]
 for(const at of [11,31,53,92,122,145,192,233,264,288,315,351,387,429,462,495,538,564,598,...sunGaps]){
   const z=-at,y=level(at),x=at>=233&&at<=315?-6:center(at)-2.7+r()*3.4
   const h=3.1+r()*2.2,w=1.15+1.62*r()
   const n=pos.length/3
   for(const high of [0,1])for(const side of [-1,1]){
     pos.push(x-castX*h*high+w*side*(1-high*.37),y+.08+h*high,z-castZ*h*high)
     uv.push((side+1)*.5,high)
   }
   indices.push(n,n+1,n+2,n+2,n+1,n+3)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices)
 const shafts=new T.Mesh(geo,new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,
   vertexShader:`varying vec2 q; varying float fade;
   void main(){
     q=uv;vec4 p=modelViewMatrix*vec4(position,1.);
     fade=smoothstep(1.,6.,-p.z)*(1.-smoothstep(22.,52.,-p.z));
     gl_Position=projectionMatrix*p;
   }`,
   fragmentShader:`varying vec2 q; varying float fade;
   void main(){
     float x=q.x;
     float beam=sin(3.14159*x);
     float streak=.60+.21*smoothstep(.52,.61,x)+.15*cos(19.*x)+.08*sin(42.*x);
     float taper=smoothstep(0.,.34,q.y)*(1.-smoothstep(.68,1.,q.y));
     gl_FragColor=vec4(1.,.73,.34,.22*beam*beam*streak*taper*fade);
   }`
 }))
 shafts.frustumCulled=false;scene.add(shafts)
 const count=mobile?95:175
 const dust=new T.BufferGeometry(),seeds=new Float32Array(count*3)
 for(let i=0;i<seeds.length;i++)seeds[i]=r()
 dust.setAttribute('position',new T.BufferAttribute(seeds,3))
 const specks=new T.Points(dust,new T.ShaderMaterial({
   uniforms:{clock:{value:0},at:{value:0},altitude:{value:0},lane:{value:0},scale:{value:1}},
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`uniform float clock,at,altitude,lane,scale; varying float power;
   void main(){
     float d=mod(position.z*24.-at,24.)-3.;
     float phase=position.x*128.+clock*.56;
     float x=lane+(position.x-.5)*14.+.22*sin(phase);
     vec4 p=modelViewMatrix*vec4(x,altitude+position.y*5.+.14*cos(phase),-at-d,1.);
     power=smoothstep(-3.,.4,d)*(1.-smoothstep(11.,21.,d))*(.28+.16*sin(phase*2.));
     gl_Position=projectionMatrix*p;
     gl_PointSize=clamp(scale*(15.+8.*position.y)/max(-p.z,1.),1.4,6.);
   }`,
   fragmentShader:`varying float power;
   void main(){
     vec2 q=gl_PointCoord-.5;
     gl_FragColor=vec4(1.,.84,.5,power*(1.-smoothstep(.006,.25,dot(q,q))));
   }`
 }))
 specks.frustumCulled=false;scene.add(specks)
 const u=specks.material.uniforms
 return (s:number,t:number,x:number,y:number,scale:number)=>{
   u.clock.value=motion?t:0;u.at.value=s;u.altitude.value=y;u.lane.value=x;u.scale.value=scale
 }
}

// A narrow backlit edge keeps the dark fabric legible against shaded stone.
// The key light is in world space, whereas the material normals are in view space.
export function fabricLight(root:T.Object3D){
 const cloth=new Set<T.MeshStandardMaterial>()
 root.traverse(node=>{
   // Portraits already use onBeforeCompile to animate the eyelids and
   // project the skin. Do not replace that shader with the fabric rim.
   if(node instanceof T.Mesh&&!node.geometry.hasAttribute('likeness')&&node.material instanceof T.MeshStandardMaterial)cloth.add(node.material)
 })
 for(const material of cloth){
   material.onBeforeCompile=shader=>{
     shader.uniforms.sunward={value:sunward}
     shader.fragmentShader='uniform vec3 sunward;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 key=mat3(viewMatrix)*sunward;
       float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
       float rim=smoothstep(-.17,.54,dot(normal,key))*edge*edge;
       outgoingLight+=vec3(.62,.31,.095)*rim;
       #include <opaque_fragment>
     `)
   }
 }
}
