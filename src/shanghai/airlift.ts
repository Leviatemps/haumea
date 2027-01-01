import * as T from 'three'
import {flat,shadowMaterial} from './geometry'
import {along,height,type Run} from './course'
import {aircraft,bund,duration,ease,passenger,takeoff,touchdown} from './transfer'
import {settings} from '../config'
import {paint} from './materials'
import {helicopter} from './helicopter'

export function airlift(scene:T.Scene,sky:T.Texture){
 const {hull,body,rotor,tail,door,beacon}=helicopter(sky)
 scene.add(hull)
 const shade=shadowMaterial(),shadow=new T.Mesh(flat,shade)
 shadow.rotation.x=-Math.PI/2
 scene.add(shadow)
 const powder=new T.MeshBasicMaterial({transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide,
   map:paint(64,64,c=>{
     const g=c.createRadialGradient(32,32,1,32,32,31)
     g.addColorStop(0,'#ffecce');g.addColorStop(1,'#ffecce00')
     c.fillStyle=g;c.fillRect(0,0,64,64)
   })})
 const dust=new T.InstancedMesh(flat,powder,48)
 dust.frustumCulled=false;scene.add(dust)
 const particle=new T.Object3D(),eye=new T.Vector3(),aim=new T.Vector3(),look=new T.Vector3()
 const z0=along(bund)
 return (g:Run,hero:T.Object3D,camera:T.PerspectiveCamera,haze:T.FogExp2)=>{
   const t=g.transfer,s=g.distance
   hero.visible=true
   hull.visible=shadow.visible=s>=bund-125&&s<bund+23
   dust.visible=false
   haze.density-=.0042*(ease(s,bund-94,bund-23)-ease(s,bund+3,bund+80))
   if(!hull.visible)return
   const f=aircraft(t),z=z0+f.forward,x=1.63+f.lateral
   const motion=settings.motion?1:0
   hull.position.set(x,height+f.altitude,-z)
   hull.rotation.set(-f.pitch,-f.yaw,f.bank,'YXZ')
   body.position.y=-f.compression+motion*.0026*Math.sin(g.time*46)
   rotor.rotation.y=g.time*35.2+.67*Math.sin(t*1.04)
   tail.rotation.x=g.time*133.8
   beacon.material.color.setHex(g.time%1.31<.145?0xffc7aa:0xcc281d)
   door.position.z=f.door*1.55
   door.position.x=-.063*ease(f.door,0,.25)
   shadow.position.set(x-.41*f.altitude,height+.063,-z+.37*f.altitude)
   shadow.scale.set(5.1+f.altitude*.42,8.3+f.altitude*.31,1)
   shade.opacity=.87*f.ground
   const breeze=f.ground*ease(s,bund-26,bund-7)*(1-ease(s,bund+3,bund+16))
   if(breeze>0&&motion){
     dust.visible=true
     for(let i=0;i<dust.count;i++){
       const u=(i*.618+g.time*.76)%1,rad=1.66+u*5.82,a=i*17.27+.54*u
       particle.position.set(x+rad*Math.sin(a),height+.127+Math.sin(u*Math.PI)*(.16+.075*(i%9)),-z+rad*Math.cos(a))
       const size=breeze*Math.sin(Math.PI*u)*(i%3===0?1.38:.32)
       particle.scale.set(1.43*size,.38*size,1)
       particle.rotation.set(-.42,a,0,'YXZ')
       particle.updateMatrix();dust.setMatrixAt(i,particle.matrix)
     }
     dust.instanceMatrix.needsUpdate=true
   }
   if(!g.airborne)return
   const v=passenger(t)
   hero.visible=!v.hidden
   hero.position.set(v.x,height+.041+v.step,-z0-v.z)
   hero.rotation.set(0,-v.turn,0)
   const portrait=camera.aspect<.87,wide=ease(t,2.52,6.91)-ease(t,touchdown-3.33,touchdown+.32)
   const weight=ease(t,0,1.43)-ease(t,duration-1.6,duration)
   // Follow from the port quarter, arc towards the skyline, then move
   // parallel to the sliding door. Keep a level horizon during the bank.
   const cross=ease(t,takeoff+1.6,touchdown-2.02)
   const orbit=motion*Math.sin(f.progress*Math.PI*2)
   const azimuth=.32+motion*(.58*Math.sin(Math.PI*f.progress)-.58*cross)
   const radius=(portrait?17.9:10.45)+1.62*orbit
   const side=wide*(radius*Math.cos(azimuth)-4.96)
   const back=wide*radius*Math.sin(azimuth)
   const close=ease(v.u,1.52,2.82)
   const distance=portrait?6.31:4.96
   eye.set(x-distance-side-.62*close,height+f.altitude+1.61+wide*(portrait?5.71:3.88)+.47*close,
     -z+(1-wide)*(2.54-3.86*cross)+back+wide*1.38)
   aim.set(x-1.32+wide*1.32,height+f.altitude+1.24+wide*.26,-z+wide*1.39)
   camera.getWorldDirection(look).multiplyScalar(5).add(camera.position)
   camera.position.lerp(eye,weight)
   // Rotate around the runner for the hand-off. A linear chord would
   // push the lens through the runner as they step past the nose.
   if(v.u<1.6){
     const dx=camera.position.x-v.x,dz=camera.position.z+z0+v.z
     const radius=Math.hypot(dx,dz),margin=portrait?3.72:4.08
     if(radius<margin&&radius>.01){
       camera.position.x=v.x+dx*margin/radius
       camera.position.z=-z0-v.z+dz*margin/radius
     }
   }
   look.lerp(aim,weight)
   if(v.exit&&v.u<1.6)look.lerp(aim.copy(hero.position).setY(hero.position.y+1.06),
     Math.sin(Math.PI*v.u/1.6)**2*.81)
   camera.lookAt(look)
   haze.density=T.MathUtils.lerp(haze.density,.00328+.00039*wide,weight)
 }
}
