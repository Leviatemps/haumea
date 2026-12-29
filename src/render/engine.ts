import {prepareCourse} from './prepare'
import {HdPacing} from './pacing'
import {immersion} from '../sim/tides'
import {Visibility} from './visibility'
import {length as coilLength} from '../sim/spiral'
import {balance,bridgeLoad,deckHeight,suspended} from './response'
import {exitView,turnPreview,cameraBank,ground,loopCorrection,viewGrade} from './motion'
import {latch,spanEnd} from '../sim/crossing'
import * as T from 'three/webgpu'
import {transfer} from '../sim/transfer'
import {Sim} from '../sim'
import {Hero} from '../hero'
import {quality,settings,touch,type Mode} from '../config'
import {Assets,wind} from './assets'
import {Particles,type Burst} from './particles'
import {Lens} from './lens'
import {World} from './world'

function localStorageSafe(){
  try{return localStorage.getItem('echo_options')===null}catch{return true}
}
const {lerp,damp,clamp,smoothstep}=T.MathUtils
export class Engine{
  readonly scene=new T.Scene()
  readonly renderer:T.WebGPURenderer
  readonly camera=new T.PerspectiveCamera(54,1,.075,205)
  readonly sun=new T.DirectionalLight(0xffe6b2,3.8)
  private tint=new T.Color()
  private sky=new T.HemisphereLight(0xe4f6ff,0x958963,1.05)
  private fog=new T.Fog(0x7db6ab,4,65)
  private time=0
  private x=0
  private y=0
  private crouch=0
  private pitch=0
  private lift=0
  private sprint=0
  private transit=0
  private exposure=0
  private slope=0
  private gorge=0
  private duck=0
  private readonly loopAxis=new T.Vector3(1,0,0)
  private readonly bankAxis=new T.Vector3(0,0,1)
  private roll=0
  private impact=0
  private blend=1
  private hd=new HdPacing()
  private scale=1
  private headroom=0
  private pressure=0
  private fx!:Particles
  private lens!:Lens
  private hero!:Hero
  private assets!:Assets
  private ready=false
  private velocity=0
  private compact=new Map<T.Material,T.Material>()
  private original=new Map<T.Mesh,T.Material>()
  private software=false
  private guard!:T.Group
  private chase!:T.AnimationMixer
  private loss=0
  private flank=1
  private guardX=0
  private acceleration=0
  private aim=0
  private distance=7
  world!:World
  backend=''
  constructor(readonly sim:Sim,canvas:HTMLCanvasElement,forceGL=false){
    this.renderer=new T.WebGPURenderer({canvas,alpha:false,antialias:settings.profile===3||(!settings.auto&&settings.profile>=2),forceWebGL:forceGL||!navigator.gpu||new URLSearchParams(location.search).has('gl')})
  }
  async init(progress:(n:number)=>void){
    const {scene,renderer:r,sun,sim}=this
    await r.init()
    this.backend=r.coordinateSystem===T.WebGPUCoordinateSystem?'WebGPU':'WebGL 2'
    this.software=this.isSoftware()
    if(this.software&&localStorageSafe()){
      settings.profile=0
      settings.res=65
      settings.shadows=false
    }
    if(this.software&&settings.profile===0)r.samples=0
    r.onDeviceLost=info=>{
      if(!this.ready||this.backend!=='WebGPU')return
      this.ready=false
      console.warn('Périphérique WebGPU perdu',info.message)
      const next=new URL(location.href);next.searchParams.set('gl','1')
      location.replace(next)
    }
    this.ready=true
    progress(.04)
    const assets=this.assets=new Assets()
    await assets.load(r,p=>progress(.04+.81*p))
    if(this.software){
      for(const mat of Object.values(assets.surface)){
        for(const tex of [mat.map,mat.normalMap,mat.roughnessMap])if(tex)tex.anisotropy=1
      }
    }
    scene.environment=assets.environment;scene.environmentIntensity=.72
    scene.background=new T.Color(0x9bd3cc);scene.fog=this.fog
    r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap
    r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.04
    r.info.autoReset=false
    Object.assign(sun.shadow.camera,{left:-14,right:14,top:15,bottom:-15,near:.25,far:77})
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.normalBias=.028;sun.shadow.bias=-.00026
    sun.position.set(13,21,3);sun.target.position.set(0,0,-10)
    scene.add(sun,sun.target,this.sky)
    const rim=new T.DirectionalLight(0xffcd83,1.93)
    rim.position.set(0,6,-8);scene.add(rim)
    const fill=new T.DirectionalLight(0xc4e5ff,.94)
    fill.position.set(-2,3,7);scene.add(fill)
    this.world=new World(scene,assets,sim)
    this.hero=new Hero(assets.gltf.hero);scene.add(this.hero.root)
    const guard=assets.gltf.guardian
    this.guard=guard.scene
    this.guard.traverse(m=>{m.frustumCulled=false})
    this.chase=new T.AnimationMixer(this.guard)
    this.chase.clipAction(guard.animations[0]).play()
    scene.add(this.guard)
    this.fx=new Particles(scene,sim)
    this.lens=new Lens(r,scene,this.camera)
    scene.traverse(m=>{
      if(m instanceof T.Mesh&&!Array.isArray(m.material)&&m.material.isMeshStandardMaterial&&!m.material.colorNode){
        this.original.set(m,m.material)
      }
    })
    // A batch may have grown while a cheaper surface was active.
    this.world.fixed.onReplace=this.world.actors.onReplace=(old,next)=>{
      const source=this.original.get(old)
      if(source){
        this.original.delete(old)
        this.original.set(next,source)
      }
    }
    this.configure()
    this.reset(false)
    this.step('running',0)
    await this.prepare(f=>progress(.85+.1*f))
    if(touch)this.draw()
    this.reset(true)
    this.step('menu',0);progress(.96)
    await r.compileAsync(scene,this.camera)
    progress(.97);this.draw()
    progress(1)
  }
  private prepared=''
  private lighting(){
    return [settings.profile===0,settings.shadows,settings.profile>0&&settings.fx].join('/')
  }
  get needsPreparation(){return this.lighting()!==this.prepared}
  async prepare(progress:(fraction:number)=>void){
    const r=this.renderer
    // ACES renders to a linear HDR buffer first. Compiling against a bare
    // canvas instead creates incompatible WebGPU pipelines at first use.
    const target=new T.RenderTarget(4,4,{type:r.getColorBufferType(),colorSpace:T.LinearSRGBColorSpace,samples:r.samples})
    const previous=r.getRenderTarget()
    try{
      r.setRenderTarget(target)
      await prepareCourse(this.scene,this.guard,()=>r.compileAsync(this.scene,this.camera),progress)
      this.prepared=this.lighting()
    }finally{
      r.setRenderTarget(previous)
      target.dispose()
    }
  }
  private isSoftware(){
    if(this.backend==='WebGPU'){
      const backend=this.renderer.backend as unknown as {device?:GPUDevice}
      return !!backend.device?.adapterInfo?.isFallbackAdapter
    }
    const gl=this.renderer.getContext() as unknown as WebGL2RenderingContext
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    return !!ext&&/swiftshader|llvmpipe|software renderer/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
  }
  // The small profile reuses the albedo textures and mesh colors, but skips
  // image-based lighting and costly specular shading on non-metal surfaces.
  private surface(source:T.MeshStandardMaterial){
    if(source.metalness>.38||source.emissive.getHex()!==0)return source
    if(!this.compact.has(source)){
      const m=new T.MeshLambertNodeMaterial()
      m.color.copy(source.color).multiplyScalar(1.09)
      m.vertexColors=source.vertexColors
      m.map=source.map;m.side=source.side;m.alphaTest=source.alphaTest
      if(source===this.assets.surface.slate)m.normalMap=source.normalMap
      if(source instanceof T.MeshStandardNodeMaterial)m.positionNode=source.positionNode
      this.compact.set(source,m)
    }
    return this.compact.get(source)!
  }
  configure(){
    const cheap=settings.profile===0
    this.scene.environment=cheap?null:this.assets.environment
    this.original.forEach((v,m)=>{m.material=cheap?this.surface(v as T.MeshStandardMaterial):v})
    if(touch&&cheap)this.renderer.samples=0
    this.renderer.shadowMap.type=cheap?T.BasicShadowMap:T.PCFShadowMap
    const {sun}=this
    const px=settings.auto&&settings.profile===2?1024:quality[settings.profile].shadows
    if(sun.shadow.mapSize.x!==px){
      sun.shadow.mapSize.set(px,px)
      if(sun.shadow.map){sun.shadow.map.setSize(px,px)}
    }
    // Keep the shadow penumbra roughly constant in world space.
    sun.shadow.radius=Math.max(1.15,px/780)
    sun.shadow.normalBias=cheap?.045:.028
    sun.castShadow=settings.shadows
    this.world.fixed.visibility=touch?new Visibility():undefined
    this.world.fixed.shadows=settings.shadows
    this.world.invalidate()
    this.hd=new HdPacing()
    this.world.reduceEffects=false
    if(!this.software)for(const surface of [this.assets.surface.slate,this.assets.surface.planks]){
      const map=surface.map
      const samples=settings.hd?16:8
      if(map&&map.anisotropy!==samples){map.anisotropy=samples;map.needsUpdate=true}
    }
    this.headroom=this.pressure=0;this.scale=1;this.resize()
  }
  adapt(fps:number){
    if(!settings.auto)return
    const before=this.scale
    if(settings.hd){
      this.hd.sample(fps)
      this.world.reduceEffects=this.hd.level>0
      this.scale=this.hd.scale
      if(this.scale!==before)this.resize()
      return
    }
    // Mobile samples every half second. Ignore a single moderate dip,
    // react immediately to severe load and allow 6 s before scaling up.
    this.headroom=fps>=58?this.headroom+1:0
    this.pressure=fps<(touch?52:48)?this.pressure+1:0
    if(this.pressure>0&&(!touch||fps<36||this.pressure>=2)){
      this.scale=Math.max(.65,before-(touch?(fps<36?.16:.08):(fps<32?.18:.08)))
      this.pressure=0
    }else if(this.headroom>=(touch?12:4)){
      this.scale=Math.min(1,before+.05)
      this.headroom=0
    }
    if(before!==this.scale)this.resize()
  }
  resize(){
    this.camera.aspect=innerWidth/innerHeight
    const soft=this.software&&settings.auto&&settings.profile===0
    const ratio=settings.hd?devicePixelRatio:Math.min(quality[settings.profile].dpr,devicePixelRatio)*settings.res/100
    const budget=settings.hd?3600000:settings.auto&&settings.profile<3?(touch?[660000,970000,1550000]:[950000,1350000,2100000])[settings.profile]:Infinity
    const cap=soft?640/Math.max(innerWidth,innerHeight):Math.sqrt(budget/Math.max(1,innerWidth*innerHeight))
    const pixelRatio=Math.min(cap,ratio)*this.scale
    const canvas=this.renderer.domElement
    if(canvas.width!==Math.floor(innerWidth*pixelRatio)||canvas.height!==Math.floor(innerHeight*pixelRatio)||this.renderer.getPixelRatio()!==pixelRatio)
      this.renderer.setDrawingBufferSize(innerWidth,innerHeight,pixelRatio)
  }
  shake(){this.impact=.12;this.distance=1.77}
  reset(menu=false){
    this.lift=this.sprint=this.slope=this.pitch=this.transit=this.crouch=this.gorge=this.loss=this.x=this.y=this.roll=this.impact=this.duck=0
    this.exposure=this.guardX=this.acceleration=this.aim=0;this.flank=1;this.distance=6;this.fx.clear()
    this.blend=menu?1:0;this.world.invalidate()
  }
  step(mode:Mode,dt:number){
    const {sim,camera:c,world}=this
    const menu=mode==='menu'
    this.time+=dt
    wind.value=this.time
    if(sim.dead)this.loss+=dt
    const thrill=settings.motion?1:0
    const bank=sim.bank
    const danger=sim.danger
    if(this.distance>=5.4)this.flank=sim.x>0?-1:1
    this.guardX=damp(this.guardX,sim.x*.62,4,dt)
    const pursuit=lerp(7.6,2.1+.26*Math.sin(sim.time*4),danger)
    this.distance=damp(this.distance,sim.dead?.93:sim.time<.92?1.8:pursuit,sim.dead?5:danger?3.9:1.6,dt)
    this.guard.visible=!world.track.pitch(sim.s)&&!menu&&!sim.arena&&(sim.dead||this.distance<5.4)
    if(this.guard.visible){
      this.chase.update(dt)
      const side=sim.dead?(sim.x>0?-1:1):this.flank
      const retreat=smoothstep(this.distance,1.7,5.4)
      if(sim.dead){
        // The Keeper circles into view from the open side of the lane.
        // Leave the impact and the player's silhouette unobstructed.
        const swoop=smoothstep(this.loss,.11,.91)
        this.guard.position.set(sim.x+side*lerp(6.6,1.14,swoop),
          lerp(2.46,1.43,swoop)+Math.sin(this.time*5.2)*.11,.6)
        this.guard.rotation.set(.37,-side*lerp(1.46,.75,swoop),-.12*side,'YXZ')
        this.guard.scale.setScalar(.87)
      }else{
        const narrow=c.aspect<.82
        this.guard.position.set(this.guardX+side*((narrow?1.65:2.31)+retreat*1.8),
          1.86+Math.sin(this.time*5.2)*.19+retreat*1.9,.95+retreat*2.7)
        this.guard.rotation.set(.12,-side*1.36,-.16*side,'YXZ')
        this.guard.scale.setScalar(narrow?.58:.71)
      }
    }
    const glide=sim.gliding
    const vehicle=transfer(sim)
    const flight=vehicle?.flight&&!sim.dead
    const riding=!sim.dead&&vehicle?.onboard===1
    const crouch=sim.pose==='slide'||sim.pose==='roll'
    const board=vehicle?.onboard??0
    const pose=menu?'idle':flight?(vehicle.p<.52?'jump':'fall'):riding?'idle':sim.pose
    // Stand back up on the apron at the far end of the lake. Use seconds
    // to the shoreline so the last blend is independent of running speed.
    const shore=glide?(96-sim.section)/sim.speed:Infinity
    const elapsed=flight?vehicle.p*.78:glide?(shore<.19?.8:Math.min(.5,sim.elapsed)):sim.elapsed
    const spin=menu||riding||flight?0:sim.spinYaw
    this.hero.root.rotation.set(0,spin,bank,'ZXY')
    const ledge=pose==='run'?balance(sim):0
    const support=thrill&&!menu?bridgeLoad(sim):0
    const sag=deckHeight(sim,support)
    this.hero.update(dt,pose,pose==='run'?sim.strideSpeed:sim.speed,sim.lean,elapsed,spin,sim.dead?0:board,glide?shore:sim.slideRemaining,vehicle?.kind==='rapids',sim.time-sim.lastDoubleLanding<.14,ledge,flight?vehicle.arc:0)
    const pitch=(sim.height(sim.s+1)-sim.height(sim.s-1))*.5
    const floor=ground(sim)
    const planted=!menu&&!flight&&!sim.dead&&!sim.onRope&&!glide&&!riding
    const contact=planted?1-smoothstep(sim.y,0,.55):0
    const inclination=glide||riding?Math.atan(pitch):clamp(floor.pitch,-.39,.39)*contact
    this.pitch=damp(this.pitch,inclination,planted?22:11,dt)
    this.hero.root.rotation.x=this.pitch
    const boarding=flight?.24*vehicle.arc+.22*board*smoothstep(vehicle.p,.68,1):0
    const brace=riding?Math.min(.33,sim.y*.14+.22*Math.max(0,1-(vehicle.d-3)/2.3)):boarding
    this.crouch=damp(this.crouch,riding&&crouch?1:brace,23,dt)
    if(this.crouch>.001)this.hero.tuck(this.crouch)
    const deckRoll=-sim.lean*.12+(vehicle?.kind==='rapids'?.046*Math.sin(this.time*6):0)
    this.hero.root.rotation.z=lerp(bank,deckRoll,sim.dead?0:board)
    const altitude=flight?Math.max(sim.y,vehicle.jump):sim.y
    const feet=altitude+(vehicle?.seat??0)
    const sole=feet+sag+contact*floor.offset+.018-this.crouch*.51,cs=Math.cos(bank),sn=Math.sin(bank)
    this.hero.root.position.set(sim.x*cs-sole*sn,sim.x*sn+sole*cs,0)
    if(sim.onRope){
      const release=spanEnd(sim.onRope),attach=latch(sim.onRope)
      this.hero.grip(smoothstep(sim.progress,attach,attach+1.5)*(1-smoothstep(sim.progress,release-1.6,release)))
    }
    if(sim.reason==='miss'){
      const dir=world.track.turn?.dir??1
      const t=Math.min(1,this.loss*1.95)
      this.hero.root.position.set(lerp(sim.x,-dir*5.2,t),Math.min(0,sim.y+3.1),-.8*t)
    }
    world.update(this.time,menu,vehicle,this.hero.feet,support)
    this.fx.step(dt,mode==='running'&&!flight,this.world.footContacts)
    this.velocity=mode==='running'?sim.speed:0
    const body=sim.pose==='slide'||sim.pose==='roll'
    this.x=damp(this.x,sim.x,10,dt);this.y=damp(this.y,Math.max(0,feet),flight?5:7,dt)
    this.duck=damp(this.duck,body?smoothstep(shore,0,.24):0,10,dt)
    this.roll=damp(this.roll,-sim.lean*.025*thrill,7,dt)
    this.impact=damp(this.impact,0,6,dt)
    this.blend=clamp(this.blend+(menu?dt:-dt)*1.6,0,1)
    const k=smoothstep(this.blend,0,1),t=this.time
    const portrait=clamp((1.22-c.aspect)*1.82,0,1)
    const sprint=this.sprint=damp(this.sprint,clamp((sim.speed-9)/12,0,1.28),5,dt)
    const ahead=6+sprint*3+thrill*sprint*1.65
    const high=(at:number)=>suspended(sim,at)||sim.biome(at)==='bridge'||sim.biome(at)==='ridge'
    const vista=this.exposure=damp(this.exposure,thrill*(high(sim.s)?.67:0)+thrill*(high(sim.s+8)?.33:0),4,dt)
    const heading=world.track.angle(sim.s)+sim.heading(sim.s)
    const farAhead=ahead+3+sprint*2
    const curvature=turnPreview(world.track.angle(sim.s+ahead)+sim.heading(sim.s+ahead)-heading,
      world.track.angle(sim.s+farAhead)+sim.heading(sim.s+farAhead)-heading)
    // A tall viewport has little horizontal room. Ease the look-ahead
    // through the helix so even the outside lane remains on screen.
    const coil=sim.s-sim.spiralStart
    const winding=smoothstep(coil,-12,0)*(1-smoothstep(coil,coilLength-6,coilLength+4))
    this.aim=damp(this.aim,curvature*(1-.41*portrait*winding),8,dt)
    this.slope=damp(this.slope,viewGrade(sim,thrill*sprint),7.5,dt)
    const grade=this.slope
    const framing=vehicle?1-smoothstep(Math.min(Math.abs(vehicle.d),Math.abs(vehicle.d-vehicle.length)),1,10):0
    this.transit=damp(this.transit,framing,6,dt)
    const narrow=clamp((.64-c.aspect)*5,0,1)
    this.gorge=damp(this.gorge,sim.crossing||sim.biome(sim.s)==='descent'?.92:0,4,dt)
    const rush=clamp(-grade*2.9+danger*.45+(sim.buffs.boost>0?.6:0),0,1.3)
    this.acceleration=damp(this.acceleration,rush*thrill,4.2,dt)
    const ring=sim.s-sim.loopStart
    const exit=thrill*exitView(ring)
    const reveal=thrill*smoothstep(ring,-29,-12)*(1-smoothstep(ring,-7,9))
    const fov=lerp(56+exit*3+reveal*6+sprint*(settings.motion?11:4)+this.acceleration*5*thrill+portrait*11+narrow*6+this.gorge*5+this.transit*3,52+portrait*12,k)
    const posX=lerp(this.x*(.65+.21*this.gorge)+thrill*this.impact*Math.sin(t*82),-.59+.15*Math.sin(t*.28),k)
    // Lift the view before a crest so the landing remains in sight.
    const crest=sim.coaster?Math.max(0,2*sim.height(sim.s)-sim.height(sim.s-10)-sim.height(sim.s+10)):0
    const lift=this.lift=damp(this.lift,Math.min(1.65,crest*.4),10,dt)
    const posY=lerp(2.94+.29*exit+.49*vista+lift-.24*this.acceleration+this.y*(.29+this.gorge*.52)-this.duck*.38+thrill*(Math.sin(sim.time*18)*.019+this.impact*Math.cos(58*t))-grade*3,1.26+.039*Math.sin(t*.396)+portrait*.075+(riding?.34:0),k)
    const posZ=lerp(5.04+.48*exit+thrill*sprint*.46+vista*.21+reveal*1.12-.34*this.acceleration+.48*portrait+1.15*narrow+this.duck*.25+this.transit*.62,3.74+.12*Math.cos(t*.32)+.38*portrait,k)
    const side=sim.path==='zip'&&sim.grabbed?
      smoothstep(sim.progress,13,22)*(1-smoothstep(sim.progress,81,89))*2.4:0
    const dolly=side+thrill*(.89*this.transit*(1-this.gorge)+this.aim*.59)
    const panorama=immersion(sim.s-sim.tideStart)*thrill*(1-k)
    c.position.set(posX-dolly,posY+this.transit*.2+1.32*panorama,posZ+1.65*panorama)
    c.fov=fov
    c.setViewOffset(innerWidth,innerHeight,-innerWidth*(.178*(1-portrait))*k,innerHeight*(.016+.015*portrait)*k,innerWidth,innerHeight)
    c.rotation.set(lerp(-.232-.026*exit-.085*panorama-vista*.061+thrill*sprint*.017+reveal*.102-lift*.083+grade*.81+.02*this.duck+.011*this.y,.056-portrait*.037,k),
       lerp(-this.aim*.38-(sim.x-this.x*.65)*.049-Math.atan2(dolly,posZ),posX/6.7,k),this.roll*(1-k),'YXZ')
    const orbit=cameraBank(sim)*.31*thrill
    const correction=loopCorrection(sim.s-sim.loopStart)*thrill
    if(correction){
      c.position.y-=1
      c.position.applyAxisAngle(this.loopAxis,correction)
      c.position.y+=1
      c.rotateOnWorldAxis(this.loopAxis,correction)
    }
    if(bank||orbit){
      // Orbit about the runner's chest. Roll only partway with the road,
      // and leave the horizon level when reduced motion is selected.
      const relative=bank-orbit
      const h=feet+.87
      c.position.x+=sim.x*(Math.cos(relative)-1)-h*Math.sin(relative)
      c.position.y+=sim.x*Math.sin(relative)+h*(Math.cos(relative)-1)
      c.position.applyAxisAngle(this.bankAxis,orbit)
      c.rotateOnWorldAxis(this.bankAxis,orbit)
    }
    if(sim.dead&&sim.reason==='hit'){
      const u=smoothstep(this.loss,.03,1.47)
      // Remain behind the impact, with enough clearance for the arch.
      const dir=sim.x>0?-1:1
      c.position.set(lerp(posX,sim.x*.7-dir*1.39,u),lerp(posY,1.34,u),lerp(posZ,4.23,u))
      c.lookAt(lerp(this.x*.65,sim.x*.88+dir*.38,u),lerp(1.48,1.07,u),.12)
    }
    c.updateProjectionMatrix()
    // The ambient light reaches the next threshold before the runner does.
    const zone=sim.biome(sim.s+Math.min(7,sim.speed*.37))
    const fire=sim.arena?.boss===2||zone==='volcano'||zone==='eruption',mine=zone==='mine'||zone==='crystal'
    const shade=zone==='cave'||mine
    const style=sim.place(sim.s)?.style
    const warm=zone==='divide'&&sim.branch!==1||zone==='quarry'||zone==='temple'||zone==='stairs'||style==='Arcades'||style==='Terrasses'
    const cool=zone==='descent'||zone==='divide'&&sim.branch===1||zone==='reef'||style==='Gorges'||style==='Sources'||zone==='fork'||zone==='swing'||zone==='falls'||zone==='bridge'||zone==='lake'||zone==='ridge'
    const blend=1-Math.exp(-dt*2.05)
    const sky=this.scene.background as T.Color
    sky.lerp(this.tint.set(fire?0xff9749:zone==='crystal'?0x71e0ee:mine?0x443463:0x9bd3cc),blend)
    this.sun.color.lerp(this.tint.set(fire?0xff7835:zone==='crystal'?0x79ffff:mine?0xffbe72:warm?0xffcf97:cool?0xfff1de:0xffe6bd),blend)
    this.sky.intensity=damp(this.sky.intensity,1.14-world.shade*(mine?.3:.56),4,dt)
    const sunbreak=(.27*Math.sin(sim.s*.136)+.14*Math.sin(sim.s*.318))*(1-world.shade)
    this.sun.intensity=damp(this.sun.intensity,3.72+sunbreak-world.shade*(mine?2.58:3.48),4,dt)
    // Reach full fog before the leading edge of the rolling scenery.
    const horizon=quality[settings.profile].far
    this.fog.far=lerp(horizon,Math.min(horizon,90),k)
    this.fog.near=this.fog.far*(settings.profile<2?.16:.08)
    this.fog.color.lerp(this.tint.set(fire?0xbc371c:zone==='crystal'?0x2a267b:mine?0x292041:zone==='vault'?0xeac16a:sim.zone==='rapids'?0x7ccad0:shade?0x38666a:warm?0xd89c68:cool?0x68b9cd:zone==='cliff'?0xffc28a:0x8dbfb4),blend)
  }
  draw(){
    this.renderer.info.reset()
    this.world.fixed.visibility?.update(this.camera,this.world.root)
    if(!this.lens.draw(this.velocity))this.renderer.render(this.scene,this.camera)
  }
  sparks(kind:Burst,x?:number){this.fx.burst(kind,x)}
  dispose(){
    this.ready=false
    const geometry=new Set<T.BufferGeometry>()
    const materials=new Set<T.Material>([...this.original.values(),...this.compact.values()])
    this.scene.traverse(o=>{
      const m=o as T.Mesh
      if(m.geometry)geometry.add(m.geometry)
      if(m.material)for(const mat of [m.material].flat())materials.add(mat)
      if(m instanceof T.InstancedMesh)m.dispose()
      if(m instanceof T.SkinnedMesh)m.skeleton.dispose()
    })
    const maps=new Set<T.Texture>()
    geometry.forEach(g=>g.dispose())
    materials.forEach(m=>{
      for(const value of Object.values(m))if(value instanceof T.Texture)maps.add(value)
      m.dispose()
    })
    maps.forEach(t=>t.dispose())
    this.assets.environment.dispose();this.sun.shadow.dispose()
    this.lens.dispose()
    this.renderer.dispose()
  }
  stats(){
    const {info,domElement:c}=this.renderer
    const mem=(performance as Performance&{memory?:{usedJSHeapSize:number}}).memory
    return {backend:this.backend,triangles:Math.round(info.render.triangles),draws:info.render.drawCalls,instances:this.world.actors.count+this.world.fixed.count,segments:this.world.segments,resolution:c.width+' × '+c.height,profile:quality[settings.profile].title,textures:info.memory.textures,geometries:info.memory.geometries,heap:mem?Math.round(mem.usedJSHeapSize/1048576):null}
  }
}
