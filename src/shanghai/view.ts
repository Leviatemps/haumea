import {dark,dusk,nightSlope} from './evening'
import {underground,onboard} from './metroPath'
import {scooterMotion,pickup,dropoff} from './scooter'
import {playerScooter} from './couriers'
import {Parts,flat} from './geometry'
import {skateboard} from './skate'
import {stride} from './stride'
import {swingMotion} from './swing'
import {ride} from './skateMotion'
import {skatePose} from './skatePose'
import {exposure} from './lightscape'
import {sunSlope} from './daylight'
import {foliage} from './roofs'
import {airlift} from './airlift'
import {bund,river,duration,passenger,aircraft} from './transfer'
import * as T from 'three'
import {settings,touch,quality} from '../config'
import {shadowMaterial} from './geometry'
import {anchorRise,gaps} from './course'
import {district} from './city'
import {street} from './street'
import {runner} from './runner'
import {at,bankAt,eastStart,skyStart,skyEnd,eyeY} from './avenue'
import {along,entry,exit,floor,height,smooth,liftDuration,type Run} from './course'

export async function view(canvas:HTMLCanvasElement){
 const render=new T.WebGLRenderer({canvas,antialias:!touch,powerPreference:'high-performance'})
 const camera=new T.PerspectiveCamera(59,1,.21,550)
 const scene=new T.Scene()
 scene.background=new T.Color(0x95c1dd)
 const haze=scene.fog=new T.FogExp2(0xffeed9,.0107)
 const streetMist=new T.Color(0xffeed9),skyMist=new T.Color(0xb9cdd7)
 const tunnelMist=new T.Color(0x7796ac)
 const coolMist=new T.Color(0xdbe4ec)
 const amber=new T.Color(0xff9358),violet=new T.Color(0xff80a8),nightSky=new T.Color(0x9cbafa)
 const underpassMist=new T.Color(0x243546),harbourMist=new T.Color(0x322c52)
 const warmMist=new T.Color(0xec967c),nightMist=new T.Color(0x291e48)
 const sun=new T.DirectionalLight(0xffe6c6,2.45)
 const ambient=new T.HemisphereLight(0xe0efff,0xffdbbd,1.83)
 scene.add(sun,sun.target,ambient)
 if(settings.shadows){
   render.shadowMap.enabled=true;render.shadowMap.type=T.PCFShadowMap
   sun.castShadow=true;sun.shadow.radius=touch?1.32:2.16;sun.shadow.intensity=.84;sun.shadow.mapSize.setScalar(touch?512:1024)
   Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:.5,far:110})
   sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.027;sun.shadow.bias=-.0002
 }
 const leaves=foliage()
 const [city,{hero,wind,wrists,body,atlas,walkCycle,look,resetHead}]=await Promise.all([district(scene,leaves,settings.shadows),runner()])
 scene.add(hero.root)
 const scooter=new T.Group(),bike=new Parts(scooter,true),tireShade=shadowMaterial(),lights=new Parts(scene,true)
 const lamp=new T.MeshBasicMaterial({map:tireShade.map,transparent:true,opacity:.31,blending:T.AdditiveBlending,depthWrite:false})
 scene.add(scooter)
 const board=skateboard(scene),stance=skatePose(hero.root)
 // Compile the hidden deck and instanced wheels with street lighting before play.
 if(render.extensions.has('KHR_parallel_shader_compile'))await render.compileAsync(board.axle,camera,scene)
 else render.compile(board.axle,camera,scene)
 const flight=airlift(scene,city.skyline)
 const life=street(scene,body,atlas,walkCycle,leaves)
 const cable=new T.Mesh(new T.CylinderGeometry(.011,.016,1,7),new T.MeshBasicMaterial({color:0xe6fcff}))
 scene.add(cable)
 const contact=new T.InstancedMesh(new T.PlaneGeometry(),shadowMaterial(),hero.feet.length)
 const stamp=new T.Object3D()
 contact.frustumCulled=false
 scene.add(contact)
 const line=new T.Vector3(),hand=new T.Vector3(),target=new T.Vector3(),axis=new T.Vector3(0,1,0)
 const sunDay=sun.color.clone(),sunTube=new T.Color(0xe4f6ff)
 const fillDay=ambient.color.clone(),fillTube=new T.Color(0xe6faff)
 const groundDay=ambient.groundColor.clone(),groundTube=new T.Color(0xc3cfd5)
 let ratio=1
 const resize=()=>{
   camera.aspect=innerWidth/innerHeight
   camera.fov=camera.aspect<.87?69:56
   camera.updateProjectionMatrix()
   const native=Math.min(devicePixelRatio,quality[settings.profile].dpr,touch?1.55:1.75)
   // One drawing-buffer allocation per adjustment instead of two.
   const dpr=Math.max(.62,native*ratio*settings.res/100)
   if(canvas.width!==Math.floor(innerWidth*dpr)||canvas.height!==Math.floor(innerHeight*dpr))
     render.setDrawingBufferSize(innerWidth,innerHeight,dpr)
 }
 resize()
 let wall=0,frames=0,budget=0
 function draw(g:Run,dt:number){
   const s=g.distance,z=g.trackZ+(g.airborne&&g.transfer>duration/2?river:0),u=g.x,y=floor(s),origin=at(z)
   const r=ride(g)
   const motor=s>=pickup-70&&s<dropoff+42?scooterMotion(g,at(z+5).a-at(z-5).a):undefined
   const seated=motor?.load??0
   const light=exposure(s)
   const tunnel=underground(s)
   // Broad cool light from the station strips and a softer cabin fill.
   // Fixed to the scene and kept static in reduced-motion mode.
   const cabin=g.onQuay?0:onboard(s)
   const wash=settings.motion?.061*Math.cos((s-736)*Math.PI/4)*(1-cabin):0
   sun.color.lerpColors(sunDay,sunTube,tunnel)
   ambient.color.lerpColors(fillDay,fillTube,tunnel)
   ambient.groundColor.lerpColors(groundDay,groundTube,tunnel)
   sun.intensity=light.sun*(1-.79*tunnel)
   ambient.intensity=light.fill+tunnel*(1.04+wash-.13*cabin)
   haze.density=light.density+tunnel*.008
   haze.color.lerpColors(streetMist,skyMist,light.roof).lerp(coolMist,.69*light.shade).lerp(tunnelMist,tunnel)
   if(s>2990){
     const glow=dusk(s),night=dark(s)
     sun.color.lerp(amber,glow).lerp(violet,night)
     ambient.color.lerp(nightSky,night)
     ambient.groundColor.lerp(violet,night)
     ambient.intensity*=1-.15*night
     sun.intensity*=1-.31*glow
     haze.color.lerp(warmMist,glow).lerp(nightMist,night)
     haze.density+=.005*glow+.008*night
     if(s>4620){
       const passage=smooth(s,4646,4659)*(1-smooth(s,4751,4764)),bank=smooth(s,4860,4922)
       haze.color.lerp(underpassMist,passage).lerp(harbourMist,bank)
       haze.density+=.003*passage-.0105*bank
       ambient.groundColor.lerp(groundTube,passage)
       ambient.color.lerp(fillTube,passage)
       ambient.intensity+=passage*.82
       sun.color.lerp(sunTube,passage)
     }
   }
   const portrait=camera.aspect<.87
   const lift=smooth(s,entry-12,entry)*(1-smooth(s,exit,exit+13))
   const panorama=smooth(g.lift,.22,3.24)*(1-smooth(g.lift,4.25,liftDuration-.64))
   const leap=swingMotion(g),span=leap?.span
   const swing=leap?.camera??0
   const aimZ=z+9
   // Keep the lens inside the narrow arch, including after a missed dodge.
   const arch=smooth(s,4286,4294)*(1-smooth(s,4301,4309))
   const follow=(portrait?.76:.39)*(1-.69*arch)
   const glide=settings.motion?r.camera:0
   const dist=(portrait?4.18:4.73)+seated*.66-swing*(portrait?.42:.92)+glide*(.16+.24*r.air)
   const offset=swing*(span?.side??0)*(portrait?1.86:3.14)*(settings.motion?1:0)
   const camZ=z-dist
   const pan=panorama*(settings.motion?1:.42)
   const a=pan*2.76,close=pan*pan
   // Anticipate the exit without cutting across the inside pavement.
   const bend=z>skyStart-10&&z<skyEnd+10||z>=eastStart&&swing===0
   const approachYaw=(station:number)=>Math.atan((g.pathX(station+1,u)-g.pathX(station-1,u))*.5)
   const change=tunnel?0:approachYaw(s+4)-approachYaw(s-4)
   const turn=at(z+5).a-at(z-5).a
   const preview=at(z+10).a-origin.a
   const theta=origin.a+turn*.044+preview*(settings.motion?(portrait?.102:.17):.048)
   const slope=bankAt(z),rise=slope*g.pathX(s,u)
   const eye=s<entry?eyeY(s):y+rise
   const incline=s<entry?(eyeY(s+5)-eyeY(s-5))/10:s>3000?nightSlope(s):0
   const followX=g.pathX(s,u*follow),lookX=g.pathX(s,u*.45)
   const cam=at(camZ,followX+offset)
   // Follow the tangent instead of the chord: no portrait edge clipping in a 90° turn.
   if(z<entry-16||bend){
     const x=followX+glide*((portrait?.49:.78)-r.curve*1.12)+
       (settings.motion?Math.tanh(r.cameraLag*1.6)*(portrait?.32:.19):0)
     cam.x=origin.x+x*Math.cos(origin.a)-Math.sin(theta)*dist
     cam.z=origin.z-x*Math.sin(origin.a)-Math.cos(theta)*dist
   }
   // The lens follows the same curved boarding path a few metres behind.
   if(tunnel)cam.x=g.pathX(camZ,u*follow)
   // Orbit around the chest, with the entire camera path inside the closed car.
   const radius=T.MathUtils.lerp(portrait?2.36:2.68,portrait?.64:.655,close)
   camera.position.set(cam.x+lift*radius*Math.sin(a),eye+.233*seated-(s>3000?dist:2.28)*incline+g.y*(.33+.55*swing)+2.45+.28*swing-1.19*lift+.36*close,
     -cam.z+lift*(radius*Math.cos(a)-dist))
   // Follow a slide below the awning until the camera itself clears
   // the rear supports. The canopy stays in place for the whole crossing.
   let under=0
   for(const event of g.obstacles){
     if(event.s>s+15)break
     const o=g.isAlternate(event.s)?g.alternatives.get(event)??event:event
     if(o.kind!=='beam'||o.s<s-19)continue
     const delta=s-o.s
     under=Math.max(under,smooth(delta,settings.motion?-7:-15,1)*(1-smooth(delta,5,settings.motion?12:19)))
   }
   camera.position.y-=(1.324+g.y*.33)*under+.30*glide*(1-under)
   const aim=at(aimZ,lookX-offset*9/dist)
   if(z<entry-16||bend){
     aim.x=origin.x+Math.sin(theta)*9+lookX*Math.cos(origin.a)+turn*.63*Math.cos(theta)
     aim.z=origin.z+Math.cos(theta)*9-lookX*Math.sin(origin.a)-turn*.63*Math.sin(theta)
   }
   // Aim through the runner while crossing the threshold, then look down the aisle.
   const tx=tunnel?g.pathX(z,u*.52)+(g.pathX(z)-g.pathX(camZ))*9/dist:aim.x
   const ty=eye+(s>3000?8.2:5.7)*incline+g.y*(.18+.69*swing)+.93-1.6*swing+.08*lift
   camera.lookAt(tx,ty+.088*lift+.498*close-.066*under,-aim.z+lift*9)
   if(settings.motion){
     if(s>3995&&s<4200){
       const shake=.009*smooth(s,3995,4015)*(1-smooth(s,4170,4200))
       camera.position.y+=shake*Math.sin(g.time*39)*Math.sin(s*.085)
     }
     const load=g.recovery
     camera.position.y-=.036*g.impact*smooth(load,0,.19)*(1-smooth(load,.19,.32))
   }
   if(settings.motion)camera.rotateZ(.072*turn-.038*u+.42*slope-.094*swing*(span?.side??0)+
     glide*(.093*r.curve-.024*r.steer))
   sun.position.set(origin.x+30*sunSlope.x,y+30,-origin.z-4-30*sunSlope.z);sun.target.position.set(origin.x,y,-origin.z-4)
   wind.value.set(settings.motion?Math.max(.43*r.speed*r.weight,smooth(s,bund-22,bund-3)*(1-smooth(s,bund,bund+13))):0,g.time)
   const boarding=g.airborne?passenger(g.transfer):undefined
   const pose=boarding?(boarding.u<.97?'run':boarding.u<1.34?'walk':'idle'):g.elevator?'idle':g.flying?'zip':g.wall?'run':g.y?'jump':g.slide?'slide':g.invulnerable>1.09?'hit':'run'
   wall=T.MathUtils.damp(wall,g.wall,11,dt)
   stance.reset()
   resetHead()
   hero.update(dt,r.on?'idle':pose,g.speed,(g.lane*1.94-u)*.58,g.slide?.83-g.slide:g.air,0,0,g.slide,false,g.jumps===2||g.recovery>0&&g.impact>.94,Math.abs(wall))
   const motion=stride(g,turn+change)
   look(g.time,pan*.45-turn*.55-preview*.22-change*.32-(g.lane*1.94-u)*.24,Math.min(1,.32+.43*smooth(s,0,350)+.17*smooth(g.speed,12,23)+motion.settle*.24+.05*Math.sin(g.time*3.1)),dt,motion)
   stance.apply(r,turn,g.time)
   if(boarding&&!boarding.hidden)stance.board(boarding)
   lights.reset()
   scooter.visible=!!motor
   if(motor){
     const m=motor,spot=at(along(m.station),m.x)
     scooter.position.set(spot.x,0,-spot.z)
     scooter.rotation.set(0,-spot.a-m.yaw,-m.lean,'YXZ')
     bike.reset();bike.frame()
     playerScooter(bike,m.travel,m.brake)
     lights.frame(spot.x,spot.z,spot.a+m.yaw)
     lights.put(flat,tireShade,0xffffff,0,.023,-.1,1.37,2.62,1,-Math.PI/2)
     lights.put(flat,lamp,0xb6e5ff,0,.033,3.8,3.45,7.24,1,-Math.PI/2)
     lights.put(flat,lamp,0xff2612,0,.042,-1.02,.92,1.08+1.14*m.brake,1,-Math.PI/2)
     bike.flush()
     stance.drive(m.load,m.brake,m.lean,g.time,s>dropoff-4)
   }
   lights.flush()
   board.draw(r)
   const runnerPos=at(z,g.pathX(s,u+wall*.46))
   const boardingYaw=approachYaw(s)
   if(leap&&span){
     const hook=at(along(span.start+.51*(span.end-span.start)))
     target.set(hook.x,height+anchorRise(span)+1.85,-hook.z)
     const dx=hook.x-runnerPos.x,dz=hook.z-runnerPos.z
     line.set(-dx*Math.cos(origin.a)+dz*Math.sin(origin.a),target.y-y-g.y-1.55,
       dx*Math.sin(origin.a)+dz*Math.cos(origin.a)).normalize()
     stance.swing(leap,line)
   }
   const angle=r.on?r.yaw:.38*r.steer*r.weight,bank=r.on?r.roll:-.094*r.steer*r.support
   hero.root.position.set(runnerPos.x,y+rise+g.y+.016+.12*r.weight+r.deckLift,-runnerPos.z)
   hero.root.rotation.set(r.on?r.pitch-.46*r.pop:r.after>=0?r.pitch*r.weight:-.23*incline,-origin.a-.32*pan-angle-boardingYaw,
     .51*wall-(.22*turn+.13*change)*(1-r.weight)+bank+.38*slope,'YXZ')
   if(motor&&seated){
     const m=motor
     hero.root.rotation.set(0,-origin.a-m.yaw,-m.lean,'YXZ')
   }
   cable.visible=!!leap&&leap.cast>0&&leap.retract<1
   if(leap&&cable.visible){
     wrists[leap.side>0?1:0].getWorldPosition(hand)
     target.lerp(hand,1-leap.cast)
     hand.lerp(target,leap.retract)
     cable.position.copy(hand).lerp(target,.5)
     cable.scale.y=target.distanceTo(hand)
     cable.quaternion.setFromUnitVectors(axis,target.sub(hand).normalize())
   }
   flight(g,hero.root,camera,haze)
   if(g.transfer>duration-1.1){
     // Stay below the rotor disc until the chase camera clears the nose.
     camera.position.y-=.53*smooth(g.transfer,duration-1.1,duration-.11)*(1-smooth(s,bund,bund+7))
   }
   contact.visible=seated<.4&&r.support<.15&&!g.airborne&&g.y<.34&&!gaps.some(a=>s>=a.start&&s<a.end)
   if(contact.visible){
     hero.feet.forEach((foot,i)=>{
       foot.getWorldPosition(stamp.position)
       const pressure=1-smooth(stamp.position.y-y-rise,.098,.39)
       const forward=(stamp.position.x-origin.x)*Math.sin(origin.a)+(-stamp.position.z-origin.z)*Math.cos(origin.a)
       const side=(stamp.position.x-origin.x)*Math.cos(origin.a)+(stamp.position.z+origin.z)*Math.sin(origin.a)
       const tread=s>3000||s<entry?floor(s+forward):y+bankAt(z+forward)*side
       stamp.position.y=tread+.038
       stamp.rotation.set(-Math.PI/2+Math.atan(incline),-origin.a,Math.atan(slope),'YZX')
       stamp.scale.set(.32*pressure,.54*pressure,1)
       stamp.updateMatrix();contact.setMatrixAt(i,stamp.matrix)
     })
     contact.instanceMatrix.needsUpdate=true
   }
   if(boarding){
     const f=aircraft(g.transfer)
     sun.target.position.set(1.63+f.lateral,height+f.altitude,-along(bund)-f.forward)
     sun.position.copy(sun.target.position)
     sun.position.x+=30*sunSlope.x;sun.position.y+=30;sun.position.z-=30*sunSlope.z
   }
   city.update(g,camera);life(g,camera)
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
