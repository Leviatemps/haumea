import * as T from 'three'
import {currentMap,surfaceGLSL} from './current'

const waterY=-16.74
const moorings=[[26,1554],[32,1640],[24,1714],[29,1844],[24,1908],[33,1960]]
// All trips start upstream of the camera and end before the masonry.
// Motion uses the course clock, so a pause or a long stay on the menu
// cannot put a sail inside a bridge arch.
const channel=[[17,233],[30,248],[15,273],[46,299],[21,318],[13.2,349],[35,346]]
const drift=(i:number)=>.39+.061*(i%4)
const swing=(i:number)=>i===5?.62:1.75
export function boatLocation(i:number,seconds:number,out:T.Vector3){
 const [x,s]=channel[i]
 const t=T.MathUtils.clamp(seconds,0,55)
 return out.set(x+swing(i)*Math.sin(t*.126+i*2),waterY+.042*Math.sin(t*1.6+i*2),-s+t*drift(i))
}

function barge(){
 const vertices:number[]=[],colors:number[]=[],indices:number[]=[]
 const color=new T.Color()
 type Point=[number,number,number]
 function panel(c:number,a:Point,b:Point,d:Point,e:Point){
   const n=vertices.length/3
   vertices.push(...a,...b,...d,...e)
   color.setHex(c)
   for(let k=0;k<4;k++)colors.push(color.r,color.g,color.b)
   indices.push(n,n+1,n+2,n,n+2,n+3)
 }
 function spar(a:Point,b:Point,r:number,c:number){
   const dir=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
   const x=new T.Vector3().crossVectors(dir,new T.Vector3(0,0,1))
   if(x.lengthSq()<.001)x.set(1,0,0)
   x.normalize()
   const y=new T.Vector3().crossVectors(dir,x)
   function point(p:Point,i:number):Point{
     const u=r*Math.cos(i*Math.PI/3),v=r*Math.sin(i*Math.PI/3)
     return [p[0]+u*x.x+v*y.x,p[1]+u*x.y+v*y.y,p[2]+u*x.z+v*y.z]
   }
   for(let i=0;i<6;i++)panel(c,point(a,i),point(a,i+1),point(b,i+1),point(b,i))
 }
 const wood=0x663223,bronze=0xd2884a
 function hull(k:number,side:number,j:number):Point{
   const a=k/12*2-1,w=(1-Math.pow(Math.abs(a),2.6))*.99
   return [side*w*[.54,.95,1,1.02,1.02,.92][j],
     [-.4,.16,.28,.45,.53,.53][j]+a*a*.29,a*3.23]
 }
 for(let i=0;i<12;i++){
   for(const side of [-1,1]){
     for(let j=0;j<5;j++)panel([0x51251d,bronze,0x214442,0x4a271c,0xf5b465][j],
       hull(i,side,j),hull(i+1,side,j),hull(i+1,side,j+1),hull(i,side,j+1))
   }
   panel(i%2?0xa35e32:0x945028,hull(i,-1,5),hull(i,1,5),hull(i+1,1,5),hull(i+1,-1,5))
 }
 for(const z of [-1.6,-.52,.62,1.55])spar([-.8,.62,z],[.8,.62,z],.085,wood)
 spar([0,.52,0],[0,4.87,0],.065,wood)
 spar([-1.9,1.61,1.16],[1.12,5.25,-.68],.051,bronze)
 spar([0,4.69,0],[0,.68,2.95],.017,wood)
 spar([0,4.69,0],[0,.68,-2.95],.017,wood)
 // A curved triangular sail stretched from the yard to the aft clew.
 function canvas(i:number,j:number):Point{
   const u=i/12,v=j/7
   const x=-1.82+2.86*u,y=1.68+3.46*u
   const billow=.58*Math.sin(Math.PI*v)*(1-u)
   return [x+(1.33-x)*v+.35*billow,y+(1.07-y)*v,-x*.61+(-1.28+x*.61)*v+billow]
 }
 for(let i=0;i<12;i++)for(let j=0;j<7;j++){
   const tone=j===0||i===0||i===11?0xbd5935:i===2||i===9?0xdc9350:i%2?0xffefce:0xf2d9a8
   panel(tone,canvas(i,j),canvas(i+1,j),canvas(i+1,j+1),canvas(i,j+1))
 }
 panel(0xb22d27,[0,4.84,0],[.85,4.86,-.18],[1.13,4.66,-.13],[0,4.53,0])
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setIndex(indices);geometry.computeVertexNormals()
 return geometry
}

export function flotilla(scene:T.Scene,fx:boolean,flow=currentMap()){
 const hulls=new T.InstancedMesh(barge(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),channel.length)
 const clock={value:0}
 // The reflection and the wake share one patch, one clock and one draw.
 // Mirror rays intersect the sail in the boat's own frame. There is no
 // second render of the city, even when several boats enter the view.
 const wake=new T.InstancedMesh(new T.PlaneGeometry(16,23).rotateX(-Math.PI/2),new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{clock,flow:{value:flow}},
   vertexShader:`
   varying vec2 q,axis;
   varying vec3 wp;
   varying float fade;
   void main(){
     axis=normalize(instanceMatrix[0].xz);
     vec2 dir=normalize(cameraPosition.xz-instanceMatrix[3].xz);
     vec2 toward=vec2(dot(dir,axis),dot(dir,vec2(-axis.y,axis.x)));
     // Stretch the footprint toward the observer for the high yard.
     q=position.xz+toward*(5.+.59*dot(position.xz,toward));
     wp=(instanceMatrix*vec4(q.x,0.,q.y,1.)).xyz;
     vec4 p=viewMatrix*vec4(wp,1.);
     fade=1.-smoothstep(42.,105.,-p.z);
     gl_Position=projectionMatrix*p;
   }`,
   fragmentShader:`
   varying vec2 q,axis;
   varying vec3 wp;
   varying float fade;
   ${surfaceGLSL}
   void main(){
     vec3 field=surface(wp.xz);
     vec3 r=reflect(normalize(wp-cameraPosition),normalize(vec3(field.x,1.,field.y)));
     vec3 ray=vec3(dot(r.xz,axis),r.y,dot(r.xz,vec2(-axis.y,axis.x)));
     // Same three corners as the rig above the waterline.
     vec3 a=vec3(-1.82,1.68,1.1102),ab=vec3(2.86,3.46,-1.7446),ac=vec3(3.15,-.61,-2.3902);
     vec3 start=vec3(q.x,0.,q.y)-a;
     vec3 det=cross(ray,ac),crossing=cross(start,ab);
     float divisor=dot(det,ab);
     float inv=sign(divisor)/max(.0001,abs(divisor));
     vec3 bary=vec3(dot(start,det),dot(crossing,ray),dot(crossing,ac))*inv;
     float edge=min(min(bary.x,bary.y),1.-bary.x-bary.y);
     float sail=smoothstep(-.012,.045,edge)*step(.0,bary.z)*smoothstep(.01,.12,abs(divisor));
     float range=length(q);
     float fadeOut=fade*(1.-smoothstep(7.,15.,range));
     vec3 flax=mix(vec3(.39,.118,.043),vec3(.85,.716,.49),smoothstep(.015,.085,edge));
     // Bow waves and streaks of broken foam follow both sides of the hull.
     float d=abs(q.x);
     float n=field.z*.135+field.x*.76;
     float aft=3.-q.y;
     float width=.23*max(aft,0.)+.47;
     float line=d-width+n;
     float crest=(1.-smoothstep(.025,.16,abs(line)))+.45*(1.-smoothstep(.01,.11,abs(line+.31+n)));
     float trail=smoothstep(.15,2.1,aft)*(1.-smoothstep(2.,11.,aft));
     float foam=crest*trail*clamp(.65+1.23*field.z,.04,1.);
     float shadow=1.-smoothstep(.54,1.66,length(vec2(q.x*.91,q.y*.348))+n);
     float mast=1.-smoothstep(.045,.16,abs(q.x*ray.z-q.y*ray.x));
     mast*=step(dot(q,ray.xz),0.)*(1.-smoothstep(4.,5.,ray.y*range));
     float shade=max(.78*shadow,.39*mast);
     vec3 color=mix(vec3(.016,.038,.03),flax,sail);
     color=mix(color,vec3(.89,.904,.76),foam);
     gl_FragColor=vec4(color,fadeOut*min(.87,shade+.63*sail+.63*foam));
     #include <colorspace_fragment>
   }`
 }),channel.length)
 hulls.frustumCulled=wake.frustumCulled=false
 scene.add(hulls)
 if(fx)scene.add(wake)
 const pose=new T.Object3D()
 const shades=[0xffffff,0xffcf84,0xc0e1ed]
 channel.forEach((_,i)=>hulls.setColorAt(i,new T.Color(shades[i%3])))
 return (s:number,time:number)=>{
   const quay=s>=1320&&s<1990
   hulls.visible=wake.visible=quay||s>28&&s<382
   if(!hulls.visible)return
   clock.value=time
   hulls.count=wake.count=quay?moorings.length:channel.length
   for(let i=0;i<hulls.count;i++){
     if(quay){
       const [x,station]=moorings[i]
       const slow=time*.047+i*2.7
       pose.position.set(x+.8*Math.cos(slow),-12.7+.036*Math.sin(time*1.6+i*2),-station+7*Math.sin(slow))
     }else boatLocation(i,time,pose.position)
     pose.scale.setScalar(.87+.09*(i%3))
     const heading=quay?.22*Math.cos(time*.12+i)+(i%3===0?Math.PI:0):Math.atan2(swing(i)*.126*Math.cos(time*.126+i*2),drift(i))
     pose.rotation.set(.017*Math.sin(time*1.3+i),heading,.045*Math.sin(time*1.6+i))
     pose.updateMatrix();hulls.setMatrixAt(i,pose.matrix)
     if(fx){
       pose.position.y=(quay?-12.7:waterY)+.025;pose.rotation.x=pose.rotation.z=0
       pose.updateMatrix();wake.setMatrixAt(i,pose.matrix)
     }
   }
   hulls.instanceMatrix.needsUpdate=true
   if(fx)wake.instanceMatrix.needsUpdate=true
 }
}
