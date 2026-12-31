import * as T from 'three'
import type {Parts} from './geometry'

// One continuous sleeve or trouser leg. Each instance supplies the joint
// and distal target in the walker's local frame. Round the hinge over two
// rings and transport the cross section, including around flexed elbows.
export function limbs(){
 const geometry=new T.BufferGeometry(),material=new T.MeshLambertMaterial()
 const xyz:number[]=[],triangles:number[]=[],radii:number[]=[]
 const rings=[
   // longitudinal position, arm radius, leg radius
   [-.092,.006,.02],[-.046,.058,.089],[0,.077,.101],[.14,.074,.103],
   [.31,.061,.092],[.435,.056,.076],[.5,.054,.072],[.565,.054,.073],
   [.65,.056,.08],[.76,.048,.075],[.929,.039,.061],[.958,.042,.063],
   [.99,.036,.055],[1.028,.024,.044]
 ]
 const n=8
 for(const [j,[t,arm,leg]] of rings.entries())for(let i=0;i<n;i++){
   const a=2*Math.PI*i/n
   xyz.push(Math.sin(a),t,Math.cos(a));radii.push(arm,leg)
   if(j){
     const u=(j-1)*n+i,v=(j-1)*n+(i+1)%n
     triangles.push(u,u+n,v,v,u+n,v+n)
   }
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geometry.setAttribute('radii',new T.Float32BufferAttribute(radii,2))
 geometry.setIndex(triangles)
 const attribute=(name:string)=>{
   const a=new T.InstancedBufferAttribute(new Float32Array(512*4),4).setUsage(T.DynamicDrawUsage)
   geometry.setAttribute(name,a)
   return a
 }
 const bend=attribute('bend'),tip=attribute('tip'),finish=attribute('finish')
 material.onBeforeCompile=shader=>{
   shader.vertexShader='attribute vec4 bend,tip,finish; attribute vec2 radii;\n'+shader.vertexShader
    .replace('#include <beginnormal_vertex>',`
       float t=position.y;
       vec3 upper=bend.xyz,lower=tip.xyz-upper;
       float hinge=smoothstep(.417,.583,t);
       vec3 axis=normalize(mix(upper,lower,hinge));
       // A phone or a cup can bring the forearm almost horizontal.
       vec3 refAxis=abs(axis.z)>.96?vec3(0.,1.,0.):vec3(0.,0.,-1.);
       vec3 side=normalize(cross(axis,refAxis));
       vec3 front=cross(axis,side);
       vec3 objectNormal=normalize(side*position.x+front*position.z);
       float bare=step(finish.w,t);
       float radius=mix(radii.x,radii.y,tip.w)*bend.w*(1.-bare*.19);
       float crease=1.+.042*sin(61.*t+position.x*2.)*(1.-bare);
       vec3 centre=upper*(2.*t)+(lower-upper)*max(0.,2.*t-1.);
       if(t==.5)centre+=(lower-upper)*.035;
     `)
    .replace('#include <begin_vertex>',`
       vec3 transformed=centre+radius*crease*(side*position.x+front*position.z*1.1);
       vColor.rgb=mix(vColor.rgb,finish.rgb,bare)*(1.-.13*(1.-bare)*step(.928,t));
     `)
 }
 const pigment=new T.Color()
 return {
   draw(p:Parts,size:number,leg:boolean,width:number,color:number,skin:number,cuff:number,
     x:number,y:number,z:number,X:number,Y:number,Z:number,hx:number,hy:number,hz:number){
     const id=p.put(geometry,material,color,x*size,y*size,z*size,size,size,size)
     bend.setXYZW(id,X-x,Y-y,z-Z,width)
     tip.setXYZW(id,hx-x,hy-y,z-hz,Number(leg))
     pigment.setHex(skin)
     finish.setXYZW(id,pigment.r,pigment.g,pigment.b,cuff)
   },
   update(){bend.needsUpdate=tip.needsUpdate=finish.needsUpdate=true}
 }
}
