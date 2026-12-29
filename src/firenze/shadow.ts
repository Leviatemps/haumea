import * as T from 'three'
import {center,level,ease,makeRoute,type Dispatch} from './course'
import {ridge,fall,roofWeight} from './roofs'

// Project the animated skeleton onto a small surface conforming to the lane.
// No second skinning pass or per-frame city shadow-map update.
export function runnerShadow(scene:T.Scene,root:T.Group){
 const names=['Head','neck_01','pelvis','lowerarm_l','hand_l','lowerarm_r','hand_r','calf_l','foot_l','calf_r','foot_r']
 const nodes=names.map(name=>root.getObjectByName(name)!)
 const points=nodes.map(()=>new T.Vector2())
 const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   uniforms:{bone:{value:points},strength:{value:1}},
   vertexShader:`varying vec2 q;
   void main(){
     q=position.xz;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
   fragmentShader:`varying vec2 q;uniform vec2 bone[11];uniform float strength;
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
     float contact=.63*max(0.,1.-length(q*vec2(1.38,1.66)));
     gl_FragColor=vec4(.076,.043,.125,strength*max(contact,.43*(1.-smoothstep(-.075,.096,d))));
   }`
 })
 const geo=new T.PlaneGeometry(4.5,4,12,10)
 geo.rotateX(-Math.PI/2);geo.translate(1,0,.7)
 const mesh=new T.Mesh(geo,material)
 mesh.renderOrder=1;scene.add(mesh)
 const p=geo.attributes.position,v=new T.Vector3()
 const gaps=makeRoute().filter(o=>o.kind==='gap')
 return (g:Dispatch)=>{
   const s=g.s,b=g.branch,x=root.position.x
   const gap=gaps.find(o=>Math.abs(o.s-s)<3.8&&(!o.branch||o.branch===b))?.s
   mesh.visible=!gap||Math.abs(gap-s)>1
   if(!mesh.visible)return
   const y=root.position.y-g.y
   mesh.position.set(x,y,-s)
   root.updateMatrixWorld(true)
   nodes.forEach((node,i)=>{
     v.setFromMatrixPosition(node.matrixWorld).sub(root.position)
     points[i].set(v.x+v.y*1.05,v.z+v.y*.78)
   })
   for(let j=0;j<=10;j++){
     const a=s-p.getZ(j*13),h=level(a,b)+ridge(a)-y
     const offset=x-center(a,b),bias=.046+roofWeight(a)*.033
     const grade=fall(a,1)
     for(let k=0;k<=12;k++){
       const i=j*13+k
       p.setY(i,h-Math.abs(offset+p.getX(i))*grade+bias)
     }
   }
   material.uniforms.strength.value=(1-ease(g.y,.03,1.4))*(gap?ease(Math.abs(gap-s),1,3.8):1)
   p.needsUpdate=true
 }
}
