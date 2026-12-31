import {transfer} from './relayMotion'
import {steed,rider} from './steed'
import {relayProps} from './relayProps'
import {relay} from './ride'
import {stroll,gathering} from './meetings'
import {promenade} from './artists'
import {Footing} from './footfalls'
import {worksites} from './worksites'
import type {WindowSeat} from './windows'
import {preloadSurfaces} from './surfaces'
import {pageant} from './pageant'
import {machinery} from './machinery'
import {wildlifeForRun,type Wildlife} from './wildlife'
import {traffic} from './traffic'
import {hoist} from './hoist'
import {Chase,touchdown,underLinen} from './chase'
import {swifts} from './swifts'
import {currentMap} from './current'
import {flotilla} from './boats'
import {afternoon,atmosphere,fabricLight,sunward} from './daylight'
import {runnerShadow} from './shadow'
import type {StreetSounds} from './sound'
import {streetLife} from './life'
import {fall,ridge} from './roofs'
import * as T from 'three'
import {settings,touch,quality} from '../config'
import {city} from './city'
import {courier} from './courier'
import {paint,sky} from './paint'
import {center,level,laneWidth,hangingY,wire,ease,finish,type Dispatch} from './course'

function treasure(scene:T.Scene,seal:boolean){
 const map=paint(128,128,p=>{
   const g=p.createRadialGradient(64,64,2,64,64,63)
   g.addColorStop(0,seal?'#db3930':'#ffce55');g.addColorStop(.79,seal?'#970b24':'#e88808')
   g.addColorStop(.83,'#fffaaf');g.addColorStop(.95,'#ffd651');g.addColorStop(1,'#a04d0b')
   p.fillStyle=g;p.beginPath();p.arc(64,64,63,0,Math.PI*2);p.fill()
   p.fillStyle=seal?'#ffeb96':'#fff8c4';p.font='88px serif';p.textAlign='center';p.fillText('⚜',64,95)
 })
 const tokens=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,alphaTest:.5,side:T.DoubleSide}),64)
 tokens.frustumCulled=false;scene.add(tokens)
 const m=new T.Object3D()
 return (g:Dispatch,time:number)=>{
   let count=0
   for(let shift=0;shift<=finish&&shift<=g.s+74;shift+=finish){
   const items=shift?g.upcoming:g.items
   for(let i=shift?0:g.firstVisible;i<items.length;i++){
     const o=items[i]
     if(o.s+shift>g.s+74)break
     if(o.done||o.s+shift<g.s-.84||o.kind!==(seal?'seal':'florin'))continue
     const altitude=o.aerial?hangingY(o.s):g.mountAt&&o.s>=relay.mount&&o.s<relay.end?1.03:0
     m.position.set(center(o.s,o.branch)+o.lane*laneWidth,level(o.s,o.branch)+altitude+ridge(o.s)-fall(o.s,o.lane*laneWidth)+(seal?1.32:.91)+.07*Math.sin(time*4+o.s),-o.s-shift)
     m.scale.setScalar(seal?.81:.39)
     m.rotation.y=.72*Math.sin(time*3+o.s*.38)
     m.updateMatrix();tokens.setMatrixAt(count++,m.matrix)
   }
   }
   tokens.count=count;tokens.instanceMatrix.needsUpdate=true
 }
}

export async function view(canvas:HTMLCanvasElement,sounds?:StreetSounds){
 const ready=preloadSurfaces(),player=courier(ready)
 const renderer=new T.WebGLRenderer({canvas,antialias:!touch,powerPreference:'high-performance'})
 const camera=new T.PerspectiveCamera(56,1,.09,350)
 const scene=new T.Scene()
 const dome=sky(scene,sunward)
 const light=afternoon(scene,renderer,touch,settings.shadows)
 const air=settings.fx?atmosphere(scene,touch,settings.motion):null
 // The listening link places a rooster at 1,032 m. Normal runs still roll
 // a fresh layout, including when leaving practice for the full course.
 const wildlife=wildlifeForRun(()=>{
   const query=new URLSearchParams(location.search)
   if(query.get('essai')==='marche'){
     if(query.get('vie')==='1')return 8/4294967296
     if(query.get('ecoute')==='1')return 12/4294967296
   }
   return Math.random()
 })
 const empty:Wildlife=[]
 const birds=settings.fx&&settings.motion?swifts(scene):null
 const flow=currentMap()
 const boats=flotilla(scene,settings.fx,flow,touch)
 let reach=-1,departure=0
 await ready
 const seats:WindowSeat[]=[]
 const footing=new Footing()
 const scenery=city(scene,!settings.shadows&&settings.fx,touch,settings.motion,flow,boats.mirror,seats,footing),florins=treasure(scene,false),seals=treasure(scene,true)
 const {hero,flutter,study}=await player
 const life=streetLife(scene,study,seats,settings.motion,sounds)
 fabricLight(hero.root)
 scene.add(hero.root)
 const chase=new Chase(),dust=settings.fx&&settings.motion?touchdown(scene):null
 const trades=worksites(scene,settings.motion),pulley=hoist(scene),carts=traffic(scene,settings.motion,sounds),machines=machinery(scene),events=pageant(scene,settings.motion)
 const shadow=runnerShadow(scene,hero.root)
 const horse=steed(scene),riding=rider(hero.root),fences=relayProps(scene)
 const resize=(scale=1)=>{
   camera.aspect=innerWidth/innerHeight
   camera.fov=T.MathUtils.clamp(55+(1.28-camera.aspect)*19,56,75)
   camera.updateProjectionMatrix()
   const ratio=Math.min(devicePixelRatio,quality[settings.profile]?.dpr??1.3,Math.sqrt(2950000/(innerWidth*innerHeight)))
   renderer.setPixelRatio(ratio*settings.res/100*scale)
   renderer.setSize(innerWidth,innerHeight,false)
 }
 resize()
 function draw(g:Dispatch,dt:number,t:number,menu:boolean){
   const b=g.branch,s=g.s,x=center(s,b),y=level(s,b)+ridge(s),foot=y-fall(s,g.x)
   riding.restore()
   chase.update(g,dt)
   const seat=g.seat
   const saddle=horse(g,chase.heading,chase.crouch)
   fences(g)
   const move=transfer(g)
   const vault=g.vault&&g.mountPhase>0
   const pose=menu?'idle':!g.hearts?'death':g.ended?'victory':g.riding?'idle':vault||g.leaving?'jump':g.invulnerable>.91&&g.lastDamage===1?'hit':g.slide?'slide':g.onWire?'zip':g.jumpTime?'jump':'run'
   hero.update(dt,pose,g.speed,chase.bank*(1-.81*seat),vault||g.leaving?move.elapsed:g.slide?.86-g.slide:g.jumpTime,g.yaw,0,g.slide)
   // The guided walk uses a first-person viewpoint. A chase camera
   // would travel through the runner while approaching each pair.
   hero.root.visible=g.promenade!=='locals'
   hero.root.position.set(x+g.x,foot+g.y+saddle*seat+move.arc,-s)
   hero.root.rotation.y=g.yaw+chase.heading+move.turn
   if(seat){
     hero.tuck(seat*(.245+.83*chase.crouch+.29*g.horseJump)+move.lean)
     riding.sit(move,chase.crouch)
   }
   sounds?.begin(foot+g.y)
   pulley(g);carts(g);machines(g);events(g);trades(g)
   if(g.grip>0)hero.grip(g.grip)
   const motion=settings.motion&&!menu
   const bank=motion?chase.bank:0
   const impact=motion?chase.impact:0
   dust?.(chase.age,hero.root)
   const pace=ease(g.speed*3.6,38,72)
   const wind=menu?.14:motion?.82+.52*pace+.18*chase.lift-.29*impact:1
   flutter(t,wind+(1.32+.25*chase.crouch-wind)*seat,bank,motion?Math.sin(g.yaw*.5):0)
   shadow(g)
   const animals=g.promenade?empty:wildlife(g)
   scenery(s,t,g.deliveries,g.linenContact,g.time,g.items,g.crateContact)
   life(s,t,x+g.x,animals,g.variant+g.deliveries,g.speed,g.items,g.promenade,g.riding)
   sounds?.district(s,b,g.x,g.speed,g.onWire)
   if(dt>0&&!menu&&g.promenade!=='locals')sounds?.runner(g,hero.sprintPhase,footing.at(s,b,x+g.x))
   sounds?.mix(g.onWire,g.speed)
   florins(g,t);seals(g,t)
   birds?.(s,t,animals)
   // Begin a new crossing on each visit, keeping the global wave phase.
   const segment=g.deliveries*2+Number(s>=1320)
   if(segment!==reach||g.time<departure){reach=segment;departure=g.time}
   boats(s,settings.motion?g.time:0,settings.motion?g.time-departure:0)
   light(s,b)
   air?.(s,t,x,level(s,b),renderer.getPixelRatio())
   const portrait=camera.aspect<.87
   const lane=motion?T.MathUtils.lerp(chase.lane,g.x,portrait?.58:0):g.x
   const lift=motion?chase.lift:g.y
   const slide=motion?chase.crouch:0
   const glide=g.tookWire?ease(s,wire.launch-1,wire.catch+3)*(1-ease(s,wire.release-1,wire.land+2)):0
   // Pass under the hem like the courier. Opaque cloth stays in the scene
   // until the camera is clear, without masking the next obstacle.
   const duck=underLinen(g)
   // Frame both silhouettes before the transfer, especially in portrait.
   const frame=ease(s,2554,2580)*(1-ease(s,2595,2605))
   const follow=g.mountAt?ease(s,g.mountAt,relay.mount+2)*(1-ease(s,relay.end-1,relay.land+4)):0
   const z=follow*1.86+frame*(portrait?1.24:.54)*(1-follow)+duck*.51+(portrait?4.36:5.35)+(motion?.72*pace+.09*lift+.64*glide:0)
   const rise=(level(s+4,b)-level(s-4,b))/8
   // With a centred camera, stay below the cable throughout the descent.
   const followHeight=.32+(motion?.41:.18)*glide
   camera.position.set(chase.road(s-z)+lane*(portrait?.78:.52)+frame*(.85-lane*.52)*(portrait?1:.4)-(motion?glide*(portrait?.72:1.55):0),y+2.56+1.17*follow+lift*followHeight-rise*z-.105*impact-.31*slide,-s+z)
   if(g.promenade==='locals')camera.position.set(center(s),y+1.66,-s)
   const under=level(s-z,b)+ridge(s-z)+.69
   camera.position.y=T.MathUtils.lerp(camera.position.y,under,duck)
   camera.lookAt(chase.road(s+7)+lane*(portrait?.55:.25)+frame*(.94-lane*.41)*(portrait?1:.4)+bank*.16,level(s+7,b)+1.04+follow*.81+ridge(s)*.72+lift*(.21+.53*glide)-.15*slide,-s-7)
   // During the neighbourhood visit, track the object from the open
   // side of the pair. Return smoothly to the runner between encounters.
   if(g.promenade==='locals'&&motion){
     for(let j=-1;j<stroll.stops.length;j++){
       const at=j<0?gathering:stroll.stops[j]
       const d=at-s,side=j===1||j<0?1:-1
       const w=ease(d,14,7.5)*(1-ease(d,1.7,-5))
       if(!w)continue
       // Leave room for the approaching walker, then tighten the shot.
       const approach=j<0?ease(d,3.8,8):0
       const focus=center(at)+side*3.78
       const range=(j<0?(portrait?4.35+1.12*approach:3.85):portrait?3.04:3.26)+.048*(d-4)
       camera.position.x+=(focus-side*range*.754-camera.position.x)*w
       camera.position.y+=(level(at)+(j===2?2.16:j===0?1.98:1.75)+.055*(d-4)-camera.position.y)*w
       camera.position.z+=(-at+range*.657-camera.position.z)*w
       const yaw=Math.atan((chase.road(s+7)-center(s))/7)
       const angle=yaw+(side*.854-yaw-.08*approach)*w
       const pitch=-.088*(1-w)+w*(level(at)+1.09-camera.position.y)/range
       camera.lookAt(camera.position.x+Math.sin(angle),camera.position.y+pitch,camera.position.z-Math.cos(angle))
     }
   }else if(g.promenade&&motion){
     let dx=0,aim=0
     for(const [j,at] of promenade.stops.entries()){
       const d=at-s,side=j===1?1:-1
       const weight=ease(d,12,6)*(1-ease(d,1.8,-3))
       const lateral=side*(j===0?3.74:j===1?3.48:3.85)
       dx-=side*weight*(portrait?1.33:.53)
       aim+=weight*((center(at)+lateral-camera.position.x+side*(portrait?1.33:.53))/(Math.max(1.7,d)+z)-
         (chase.road(s+7)-camera.position.x)/(7+z))
     }
     const target=(chase.road(s+7)-camera.position.x)/(7+z)
     camera.position.x+=dx
     camera.lookAt(camera.position.x+(target+aim*(portrait?.78:.54))*10,1.21,-s+z-10)
   }
   camera.rotateZ(-bank*(portrait?.012:.022))
   if(menu){
     camera.position.set(portrait?-.65:-1.64,1.72,portrait?3.4:4.08)
     camera.lookAt(portrait?1.24:-.92,portrait?2.54:1.75,-10)
   }
   dome.position.copy(camera.position)
   boats.reflect(renderer,camera)
   renderer.render(scene,camera)
 }
 return {draw,resize,metrics:()=>({...renderer.info.render})}
}
