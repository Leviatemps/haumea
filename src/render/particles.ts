import * as T from 'three/webgpu'
import {mask,haze} from './light'
import {Sim} from '../sim'
import {settings} from '../config'
export type Burst='coin'|'bonus'|'crash'|'land'

/** One shared allocation. Bursts, sand and power trails recycle the same slots. */
export class Particles{
 private particles=Array.from({length:220},()=>({age:0,life:0,x:0,y:0,s:0,dx:0,dy:0,dz:0,size:0,col:new T.Color()}))
 private cursor=0
 private emit=0
 private lastFoot=-1
 private temp=new T.Object3D()
 private cloud:T.InstancedMesh
 constructor(scene:T.Scene,private sim:Sim){
   const sprite=haze(mask('disc'),0xffffff,.91)
   this.cloud=new T.InstancedMesh(sprite.geometry,sprite.material,this.particles.length)
   this.cloud.frustumCulled=false
   this.cloud.instanceMatrix.setUsage(T.DynamicDrawUsage)
   // The colour attribute is otherwise created on the first burst.
   this.cloud.setColorAt(0,new T.Color())
   this.cloud.count=0;scene.add(this.cloud)
 }
 clear(){
   this.lastFoot=-1;this.emit=0
   for(const p of this.particles)p.life=0
 }
 burst(type:Burst,x=this.sim.x){
   if(!settings.fx)return
   const impact=type==='crash'||type==='land'
   const gift=type==='bonus'
   const amount=type==='coin'?9:type==='land'?14:34
   for(let j=0;j<amount;j++){
     const p=this.particles[this.cursor++%this.particles.length]
     const angle=j*2.3999,rad=(.6+Math.random())*(gift?3:2)
     p.x=x;p.y=this.sim.y+(type==='land'?.03:.91)
     p.age=0;p.life=(gift?.5:.2)+Math.random()*.32
     p.s=this.sim.s+.24
     p.dx=Math.sin(angle)*rad;p.dy=impact?.5+Math.random()*2:1.75+Math.cos(angle)*rad
     p.dz=Math.random()*2 + (impact?1:6)
     p.col.set(type==='land'&&(this.sim.zone==='rapids'||this.sim.gliding)?0x9fefff:impact?0xe09b55:gift?0x65efde:0xffc333)
     p.size=(type==='land'?.43:.135)+Math.random()*.14
   }
 }
 step(dt:number,playing:boolean,feet:T.Vector3[]){
   const {cloud,sim}=this
   cloud.visible=settings.fx
   if(!settings.fx)return
   const active=sim.buffs.star||sim.buffs.boost||sim.buffs.shield
   this.emit-=dt
   if(playing&&!sim.dead&&this.emit<=0){
     const wet=(sim.gliding&&sim.section<93)||sim.zone==='rapids'
     if(wet&&sim.y<.2){
       const jets=settings.profile===0?3:6
       for(const side of [-1,1])for(let n=0;n<jets;n++){
         const p=this.particles[this.cursor++%this.particles.length]
         p.age=0;p.life=.22+Math.random()*.24
         p.s=sim.s+.28-Math.random()*.86
         p.x=sim.x+side*((sim.zone==='rapids'?.69:.16)+Math.random()*.19)
         p.y=.07+Math.random()*.08
         p.dx=side*(1.3+Math.random()*2.9)
         p.dy=(.82+Math.random()*2.1)*(1+Math.max(0,side*sim.lean)*.38)
         p.dz=sim.speed*(.36+Math.random()*.29)
         p.col.set(n%2?0xc2f4ff:0xefffff)
         p.size=n===0?.37:.065+Math.random()*.145
       }
     }
     const rail=sim.zone==='mine'&&sim.y<.09
     if(rail){
       const count=Math.abs(sim.lean)>.25?4:1
       for(const side of [-1,1])for(let n=0;n<count;n++){
         const p=this.particles[this.cursor++%this.particles.length]
         p.age=0;p.life=.12+Math.random()*.23
         if(n>0&&side*sim.lean>0)continue
         p.s=sim.s-.5;p.x=sim.x+side*.61;p.y=.08
         p.dx=side*(.35+Math.random()*1.7);p.dy=.4+Math.random()*2.2;p.dz=-Math.random()*4
         p.col.set(n%2?0xff7219:0xffdd59);p.size=.075+Math.random()*.11
       }
     }
     this.emit=wet?.023:rail?.045:active?.027:sim.pose==='slide'?.044:.095
     // Switching the support foot triggers one puff at the actual ankle,
     // independent of frame rate. A slide leaves a continuous twin track.
     if(!active&&!rail&&!wet&&sim.pose==='run'&&sim.y===0){
       this.emit=0
       const bank=sim.bank
       const foot=(feet[0].y-feet[1].y)*Math.cos(bank)<(feet[0].x-feet[1].x)*Math.sin(bank)?0:1
       if(foot!==this.lastFoot){
         this.lastFoot=foot
         const pos=feet[foot]
         const lateral=pos.x*Math.cos(sim.bank)+pos.y*Math.sin(sim.bank)
         for(let j=0;j<4;j++){
           const p=this.particles[this.cursor++%this.particles.length]
           p.age=0;p.life=.16+Math.random()*.105
           p.s=sim.s-pos.z;p.x=lateral;p.y=.04
           p.dx=(Math.random()-.5)*1.76;p.dy=.58+Math.random()*.62;p.dz=-Math.random()*1.7
           p.col.set(j===0?0xe4c18c:0xb8895b);p.size=j===0?.58:.19+Math.random()*.22
         }
       }
     }
     if(active||(!rail&&!wet&&(sim.pose==='slide'||sim.pose==='roll')))
     for(const side of [-1,1]){
       const p=this.particles[this.cursor++%this.particles.length]
       p.age=0;p.life=active?.25:.14
       p.x=sim.x+side*(active?.36:.145);p.s=sim.s
       p.y=active?sim.y+Math.random()*1.5:sim.y===0?.07:-30
       p.dx=(.35+Math.random()*.72)*side;p.dy=active?.72:.44+Math.random()*.53;p.dz=active?sim.speed*.44:0
       p.col.set(active?sim.buffs.shield?0x65f7ff:0xffba39:0xa47749)
       p.size=active?.28:.36+Math.random()*.24
     }
   }
   const o=this.temp
   const base=sim.height(sim.s),bank=sim.bank,c=Math.cos(bank),sn=Math.sin(bank)
   let i=0
   for(const p of this.particles){
     if(p.age>=p.life)continue
     p.age+=dt;p.dy-=dt*4.9
     p.x+=dt*p.dx;p.y+=dt*p.dy;p.s+=dt*p.dz
     if(sim.s-p.s>4||p.y<0||p.age>=p.life)continue
     o.position.set(p.x*c-p.y*sn,p.y*c+p.x*sn+sim.height(p.s)-base,sim.s-p.s)
     o.scale.setScalar(p.size*(1-p.age/p.life))
     o.updateMatrix()
     cloud.setMatrixAt(i,o.matrix);cloud.setColorAt(i++,p.col)
   }
   cloud.count=i;cloud.instanceMatrix.needsUpdate=true
   if(cloud.instanceColor)cloud.instanceColor.needsUpdate=true
   cloud.visible=i>0
 }
}
