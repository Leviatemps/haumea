import * as T from 'three'
import {settings,touch,quality} from '../config'
import {district} from './city'
import {street} from './street'
import {runner} from './runner'
import {along,center,entry,exit,floor,height,smooth,liftDuration,type Run} from './course'

export async function view(canvas:HTMLCanvasElement){
 const render=new T.WebGLRenderer({canvas,antialias:!touch,powerPreference:'high-performance'})
 const camera=new T.PerspectiveCamera(59,1,.065,550)
 const scene=new T.Scene()
 scene.background=new T.Color(0x95c1dd)
 scene.fog=new T.FogExp2(0xffeed9,.0107)
 const sun=new T.DirectionalLight(0xffead0,2.25)
 const ambient=new T.HemisphereLight(0xeaf7ff,0xffddbe,1.74)
 scene.add(sun,sun.target,ambient)
 if(settings.shadows){
   render.shadowMap.enabled=true;render.shadowMap.type=T.PCFSoftShadowMap
   sun.castShadow=true;sun.shadow.mapSize.setScalar(touch?512:1024)
   Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:.5,far:110})
   sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.036;sun.shadow.bias=-.0002
 }
 const [city,{hero,wrist}]=await Promise.all([district(scene),runner()])
 scene.add(hero.root)
 const life=street(scene)
 const cable=new T.Mesh(new T.CylinderGeometry(.019,.019,1,7),new T.MeshBasicMaterial({color:0xfff0cf}))
 scene.add(cable)
 const hand=new T.Vector3(),target=new T.Vector3(),axis=new T.Vector3(0,1,0)
 let ratio=1
 const resize=()=>{
   camera.aspect=innerWidth/innerHeight
   camera.fov=camera.aspect<.87?69:56
   camera.updateProjectionMatrix()
   const native=Math.min(devicePixelRatio,quality[settings.profile].dpr,touch?1.55:1.75)
   render.setPixelRatio(Math.max(.62,native*ratio*settings.res/100))
   render.setSize(innerWidth,innerHeight,false)
 }
 resize()
 let wall=0,frames=0,budget=0
 function draw(g:Run,dt:number){
   const s=g.distance,z=along(s),x=center(s),u=g.x,y=floor(s)
   const portrait=camera.aspect<.87
   const lift=smooth(s,entry-9,entry)*(1-smooth(s,exit,exit+9))
   const panorama=smooth(g.lift,0,2.4)*(1-smooth(g.lift,liftDuration-2.4,liftDuration))
   const span=g.span
   const swing=span?smooth(g.window,-.38,.22)*(1-smooth(g.window,.66,1)):0
   const aimZ=z+9
   const follow=portrait?.76:.39
   const dist=(portrait?4.18:4.73)+swing*2.35
   const offset=swing*(span?.side??0)*(portrait?1.84:3.88)*(settings.motion?1:0)
   const camZ=z-dist+lift*(dist-2.27)
   const pan=panorama*(settings.motion?1:.42)
   const a=pan*1.59
   camera.position.set((1-lift)*(center(camZ)+u*follow)+lift*2.48*Math.sin(a)+offset,y+g.y*(g.flying?.62:.33)+2.45+1.55*swing-1.09*lift,-camZ+lift*2.27*(Math.cos(a)-1))
   const tx=(1-lift)*(center(s+9)+u*.45)-lift*Math.sin(a)*3-offset*1.36
   const ty=y+g.y*(g.flying?.85:.18)+.93-2.7*swing+.08*lift
   camera.lookAt(tx,ty,-aimZ+lift*(9-4.1*Math.cos(a)))
   if(settings.motion)camera.rotateZ(-.038*u-.094*swing*(span?.side??0))
   sun.position.set(x+21,y+30,-z-12);sun.target.position.set(x,y,-z-4)
   const pose=g.elevator?'idle':g.flying?'zip':g.wall?'run':g.y?'jump':g.slide?'slide':g.invulnerable>1.09?'hit':'run'
   wall=T.MathUtils.damp(wall,g.wall,11,dt)
   hero.update(dt,pose,g.speed,(g.lane*1.94-u)*.58,g.slide?.83-g.slide:g.air,0,0,g.slide,false,g.jumps===2,Math.abs(wall))
   hero.root.position.set(x+u+wall*.46,y+g.y+.016,-z)
   hero.root.rotation.set(0,-Math.atan(center(s+1)-x)-.32*pan,.51*wall)
   cable.visible=!!(span&&g.attached)
   if(span&&g.attached){
     hero.grip(1)
     wrist.getWorldPosition(hand)
     target.set(0,height+31.85,-along(span.start+.51*(span.end-span.start)))
     cable.position.copy(hand).lerp(target,.5)
     cable.scale.y=target.distanceTo(hand)
     cable.quaternion.setFromUnitVectors(axis,target.sub(hand).normalize())
   }
   city(g,camera);life(g)
   render.render(scene,camera)
   return hero.sprintPhase
 }
 function adapt(dt:number){
   if(!settings.auto||!dt||dt>.2)return
   budget+=dt;frames++
   if(budget<2.1)return
   const fps=frames/budget
   const next=T.MathUtils.clamp(ratio+(fps<36?-.095:fps>56?.045:0),.7,1)
   if(next!==ratio){ratio=next;resize()}
   budget=frames=0
 }
 return {draw,resize,adapt,metrics:()=>render.info.render}
}
