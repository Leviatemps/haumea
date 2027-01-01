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
   [-.059,.024,.021],[-.035,.051,.056],[0,.071,.079],[.14,.071,.098],
   [.31,.065,.09],[.417,.058,.076],[.455,.055,.073],[.5,.054,.072],[.565,.051,.071],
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
   const fabric='varying vec4 stitch;\n'
   shader.vertexShader=fabric+'attribute vec4 bend,tip,finish; attribute vec2 radii;\n'+shader.vertexShader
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
       float crease=1.+.045*sin(61.*t+position.x*2.)*(1.-bare);
       stitch=vec4(position.x,t,position.z,1.-bare);
       radius*=1.-.06*step(.91,t)*(1.-bare);
       vec3 centre=upper*(2.*t)+(lower-upper)*max(0.,2.*t-1.);
       if(t==.5)centre+=(lower-upper)*.035;
     `)
    .replace('#include <begin_vertex>',`
       vec3 transformed=centre+radius*crease*(side*position.x+front*position.z*1.1);
       float contact=.19*(1.-smoothstep(.0,.28,t))+.18*smoothstep(.81,1.,t);
       vColor.rgb=mix(vColor.rgb,finish.rgb,bare)*(1.-contact);
     `)
   shader.fragmentShader=fabric+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     float u=stitch.y;
     float dt=max(.001,fwidth(u));
     float fold=cos(92.*u+5.*stitch.z+sin(27.*u+stitch.x*3.)*2.7);
     float joint=1.-smoothstep(.035,.18,abs(u-.48));
     float hem=1.-smoothstep(.004,.006+dt,abs(u-.923));
     float border=1.-smoothstep(.012,.024+fwidth(stitch.z),abs(stitch.z));
     float visible=(1.-smoothstep(.012,.049,dt))*stitch.w;
     diffuseColor.rgb*=1.+visible*(fold*(.022+.132*joint)-.35*hem-.23*border);
   `)
 }
 let used=0
 const pigment=new T.Color()
 return {
   draw(p:Parts,size:number,leg:boolean,width:number,color:number,skin:number,cuff:number,
     x:number,y:number,z:number,X:number,Y:number,Z:number,hx:number,hy:number,hz:number){
     const id=p.put(geometry,material,color,x*size,y*size,z*size,size,size,size)
     used=id+1
     bend.setXYZW(id,X-x,Y-y,z-Z,width)
     tip.setXYZW(id,hx-x,hy-y,z-hz,Number(leg))
     pigment.setHex(skin)
     finish.setXYZW(id,pigment.r,pigment.g,pigment.b,cuff)
   },
   update(){
     if(!used)return
     for(const a of [bend,tip,finish]){
       a.clearUpdateRanges();a.addUpdateRange(0,4*used);a.needsUpdate=true
     }
     used=0
   }
 }
}
