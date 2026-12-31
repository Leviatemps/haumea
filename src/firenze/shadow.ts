import {castX,castZ} from './daylight'
import * as T from 'three'
import {center,level,ease,makeRoute,type Dispatch} from './course'
import {ridge,fall,roofWeight} from './roofs'

// Project the animated skeleton onto a small surface conforming to the lane.
// No second skinning pass or per-frame city shadow-map update.
export function runnerShadow(scene:T.Scene,root:T.Group){
 const names=['Head','neck_01','pelvis','lowerarm_l','hand_l','lowerarm_r','hand_r','calf_l','foot_l','calf_r','foot_r']
 const nodes=names.map(name=>root.getObjectByName(name)!)
 const points=nodes.map(()=>new T.Vector2())
 const soles=[new T.Vector3(),new T.Vector3()]
 const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   uniforms:{bone:{value:points},sole:{value:soles},strength:{value:1}},
   vertexShader:`varying vec2 q;
   void main(){
     q=position.xz;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
   fragmentShader:`varying vec2 q;uniform vec2 bone[11];uniform vec3 sole[2];uniform float strength;
   float limb(vec2 a,vec2 b,float radius){
     vec2 v=b-a;
     return length(q-a-v*clamp(dot(q-a,v)/max(dot(v,v),.0001),0.,1.))-radius;
   }
   void main(){
     float d=min(length(q-bone[0])-.165,limb(bone[1],bone[2],.235));
     for(int i=3;i<7;i+=2){
       d=min(d,limb(bone[1],bone[i],.096));
       d=min(d,limb(bone[i],bone[i+1],.075));
     }
     for(int i=7;i<11;i+=2){
       d=min(d,limb(bone[2],bone[i],.118));
       d=min(d,limb(bone[i],bone[i+1],.095));
     }
     float contact=.54*(1.-smoothstep(.0,.8,length(q*vec2(1.28,1.47))));
     for(int i=0;i<2;i++){
       float radius=length((q-sole[i].xy)*vec2(1.35,.86));
       contact=max(contact,sole[i].z*(1.-smoothstep(.02,.255,radius)));
     }
     float feather=.105+.062*max(q.y,0.);
     gl_FragColor=vec4(.075,.054,.096,strength*max(contact,.44*(1.-smoothstep(-feather,feather,d))));
   }`
 })
 const widthX=5.3,axisX=-1.32
 const geo=new T.PlaneGeometry(widthX,6,12,10)
 geo.rotateX(-Math.PI/2);geo.translate(axisX,0,1.94)
 const mesh=new T.Mesh(geo,material)
 mesh.frustumCulled=false;mesh.renderOrder=1;scene.add(mesh)
 const p=geo.attributes.position,v=new T.Vector3()
 const rows=Array.from({length:11},(_,j)=>p.getZ(j*13))
 const gaps=makeRoute().filter(o=>o.kind==='gap')
 return (g:Dispatch)=>{
   if(!root.visible||g.riding){mesh.visible=false;return}
   const s=g.s,b=g.branch,x=root.position.x
   const gap=gaps.find(o=>Math.abs(o.s-s)<6&&(!o.branch||o.branch===b))?.s
   mesh.visible=!gap||Math.abs(gap-s)>1
   if(!mesh.visible)return
   const y=level(s,b)+ridge(s)-fall(s,g.x)
   mesh.position.set(x,y,-s)
   root.updateMatrixWorld(true)
   nodes.forEach((node,i)=>{
     v.setFromMatrixPosition(node.matrixWorld).sub(root.position)
     points[i].set(v.x+v.y*castX,v.z+v.y*castZ)
     // Contact stays under the sole. Only the longer silhouette follows
     // the sun. Measure height against the local slope at each ankle.
     if(i===8||i===10){
       const at=s-v.z,side=x+v.x-center(at,b)
       const lift=root.position.y+v.y-(level(at,b)+ridge(at)-fall(at,side))
       soles[i===8?0:1].set(v.x,v.z-.035,.64*(1-ease(lift,.105,.32)))
     }
   })
   for(let j=0;j<=10;j++){
     // Clip the long silhouette at the lip of the missing two-metre panel.
     const z=!gap?rows[j]:s>gap?Math.min(rows[j],s-gap-1):Math.max(rows[j],s-gap+1)
     const a=s-z,h=level(a,b)+ridge(a)-y
     const separate=a>=248&&a<326
     const offset=x-(separate||a>=600?center(a,b):0),bias=.046+roofWeight(a)*.033
     const grade=fall(a,1)
     const width=a<154||a>=452&&a<584?4.51:a<210||a>=388?3.55:
       separate?(b===1?3.31:5.48):8.6
     for(let k=0;k<=12;k++){
       const i=j*13+k
       const local=T.MathUtils.clamp(offset+axisX+widthX*(k/12-.5),-width,width)
       p.setXYZ(i,local-offset,h-Math.abs(local)*grade+bias,z)
     }
   }
   material.uniforms.strength.value=(1-ease(root.position.y-y,.03,1.4))*(1-g.seat)*(gap?ease(Math.abs(gap-s),1,3.8):1)
   p.needsUpdate=true
 }
}
