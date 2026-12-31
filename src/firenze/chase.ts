import * as T from 'three'
import {center,split,ease,type Dispatch} from './course'

// Read the actual lane and lap, including a line already marked as hit.
// Blend nearby lines when the next approach overlaps the recovery.
export function underLinen(g:Dispatch){
 const approach=Math.min(9,g.speed*.55)
 let first=g.firstVisible,duck=0
 while(first>0&&g.items[first-1].s>=g.s-14)first--
 for(let i=first;i<g.items.length;i++){
   const o=g.items[i],d=g.s-o.s
   if(d< -approach)break
   if(d>14||o.branch&&o.branch!==g.branch)continue
   // Follow a sliding courier under a lowered awning or portcullis.
   // The mechanism itself fades within three metres behind the player.
   if(o.kind==='portcullis'){
     duck+=(1-duck)*ease(d,-approach,.32)*(1-ease(d,2.4,8.4))
     continue
   }
   if(o.kind!=='linen'&&o.kind!=='dyes'&&o.kind!=='scaffold')continue
   // The higher rolls leave room to recover from a preceding clothesline
   // before ducking. Keep the lens just above the rim of the dye vat.
   const rack=o.kind==='dyes'
   const lead=rack?Math.min(5.75,approach):approach
   duck+=(1-duck)*(rack?.82:1)*ease(d,-lead,3.55)*(1-ease(d,6.65,Math.min(14,6.65+g.speed*.65)))
 }
 return duck
}

// All camera and cloth state is visual. Never delay the actual lane change.
export class Chase {
 private previous?:Dispatch
 private station=0
 private airborne=false
 private lastX=0
 private route=0
 heading=0
 road(at:number){return center(at)+5*split(at)*this.route}
 lane=0
 bank=0
 lift=0
 crouch=0
 impact=0
 age=1
 update(g:Dispatch,dt:number){
   const reset=this.previous!==g||g.distance<this.station||g.distance-this.station>3
   const air=g.jumpTime>0||g.leaving
   // Keep the rear camera on the outgoing branch until it too
   // crosses the merge. Ease look-ahead when a late swipe changes paths.
   const side=g.branch||(!reset&&split(g.s-7)>0?this.route:0)
   this.route=reset?g.branch:T.MathUtils.damp(this.route,side,9,dt)
   const slope=(this.road(g.s+2)-this.road(g.s-2))*.25
   const velocity=reset||dt<=0?0:(g.x-this.lastX)/(g.speed*dt)
   const heading=-Math.atan(slope+Math.max(-.42,Math.min(.42,velocity)))
   this.heading=reset?heading:T.MathUtils.damp(this.heading,heading,12,dt)
   if(reset){
     this.lane=this.lastX=g.x
     this.lift=g.y
     this.bank=0;this.age=1;this.crouch=0
   }else if(dt>0){
     this.age=this.airborne&&!air?0:this.age+dt
     this.lane=T.MathUtils.damp(this.lane,g.x,14,dt)
     const steering=T.MathUtils.clamp((g.x-this.lastX)/(11*dt),-1,1)
     this.bank=T.MathUtils.damp(this.bank,steering,13,dt)
     this.lift=T.MathUtils.damp(this.lift,g.y,16,dt)
     this.crouch=T.MathUtils.damp(this.crouch,g.slide>0?1:0,12,dt)
   }
   this.impact=ease(this.age,0,.065)*(1-ease(this.age,.065,.28))
   this.previous=g;this.station=g.distance;this.airborne=air;this.lastX=g.x
 }
}

// One reusable puff per touchdown, anchored to the landing surface.
export function touchdown(scene:T.Scene){
 const geo=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(18*3),3)
 geo.setAttribute('position',p)
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{life:{value:0}},
   vertexShader:`uniform float life;
   void main(){
     vec4 v=modelViewMatrix*vec4(position,1.);
     gl_Position=projectionMatrix*v;
     gl_PointSize=clamp((16.+life*31.)/max(1.,-v.z),2.,18.);
   }`,
   fragmentShader:`uniform float life;
   void main(){
     float r=length(gl_PointCoord-.5);
     gl_FragColor=vec4(.98,.78,.52,.45*(1.-smoothstep(.03,.5,r))*(1.-life));
   }`
 })
 const dust=new T.Points(geo,mat)
 dust.frustumCulled=false;scene.add(dust)
 return (age:number,root:T.Group)=>{
   dust.visible=age<.34
   if(!dust.visible)return
   if(age===0)dust.position.copy(root.position)
   const f=age/.34
   mat.uniforms.life.value=f
   for(let i=0;i<p.count;i++){
     const a=i*2.4,r=.08+(.44+.1*(i%4))*f
     p.setXYZ(i,r*Math.cos(a),.045+f*(1-f)*(.46+.25*(i%5)),r*Math.sin(a)+.21*f)
   }
   p.needsUpdate=true
 }
}
