import {installAncients} from './ancients'
import {buttress,morpho,garden} from './garden'
import {deckHeight,deflection} from './response'
import {daylightSky,flight,splash} from './seasons'
import {atmosphere} from './motion'
import {passageStart,spanLength} from '../sim/course'
import {banks} from '../sim/relief'
import {neckAt} from '../sim/narrow'
import {solarLoop,loopLength,loopWidth} from './loop'
import {installDivide,flyingBoards,trap} from './divide'
import {breakWidth,sideOffset,pathHeight,splitEnd} from '../sim/divide'
import {refuges,tidalRise} from '../sim/tides'
import {lagoonFloor,tidalPool,tideSurface,waveFront,waveSide,wavePower,Wake,whitewater,gorgeRiver,valleyPool} from './water'
import * as T from 'three/webgpu'
import type {Transfer} from '../sim/transfer'
import {horizon,frondShade,rosette,swifts} from './valley'
import {Guardians,attack,installGuardians} from './guardians'
import {collapse,remaining} from '../sim/tempest'
import {hazard,type Sim} from '../sim'
import {installExpeditions,animatedTerrain,specialObject} from './expeditions'
import {installCrossings,movingCrossings} from './crossings'
import {settings,quality,touch} from '../config'
import type {Assets} from './assets'
import {Canopy} from './canopy'
import {Batch,Track} from './track'
import {mask,water,haze,lagoon,ripples} from './light'
import {populate,rearView,type Torch} from './layout'
import {drawPrize} from './pickups'
import {bankedCurve,causeway,escarpment,lamp,ledge,spillway} from './terrain'

const pi=Math.PI
const colors={coin:0xffae29,shield:0x28ddff,magnet:0xff5e37,double:0xd08bff,boost:0xff660f,star:0xf9cd3a,gem:0x25ffcf}
export class World {
  reduceEffects=false
  readonly root=new T.Group()
  readonly track:Track
  readonly fixed:Batch
  readonly actors:Batch
  shade=0
  segments=0
  private last=Infinity
  private vault=-100
  private branch=0
  private fires:Torch[]=[]
  private wake=new Wake()
  private guardians:Guardians
  private canopy:Canopy
  private panorama=horizon()
  private rays=new T.Group()
  private dust:T.InstancedMesh
  private centre=new T.Vector3()
  private sprite=new T.Object3D()
  readonly contact:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>
  readonly footContacts=[new T.Vector3(),new T.Vector3()]
  private soles:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[]=[]
  private orbs=new T.Group()
  constructor(scene:T.Scene,readonly assets:Assets,readonly sim:Sim){
    this.canopy=new Canopy(assets,scene)
    this.track=new Track(sim)
    const b=this.fixed=new Batch(this.root,this.track),dynamic=this.actors=new Batch(this.root,this.track)
    const gl=assets.gltf
    this.guardians=new Guardians(this.root,gl)
    scene.add(this.root,this.rays,this.orbs,this.panorama)
    b.add('roots',buttress(),24,false)
    dynamic.add('morpho',morpho(),24,false,false)
    b.add('bloom',rosette(),52,false)
    b.add('shade',frondShade(),24,false,false)
    dynamic.add('swifts',swifts(),26,false,false)
    dynamic.add('spray',new T.Mesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xc2faff})),48,false,false)
    const soft=mask('disc'),flame=mask('fire'),shaft=mask('ray')
    dynamic.add('jadeLight',haze(soft,0x4effe3,.84),14,false,false)
    this.contact=new T.Mesh(new T.PlaneGeometry(1.8,2.1),new T.MeshBasicMaterial({map:mask('contact'),color:0x0b1612,transparent:true,opacity:.85,depthWrite:false}))
    this.contact.rotation.x=-pi/2;scene.add(this.contact)
    for(let i=0;i<2;i++){
      const sole=new T.Mesh(this.contact.geometry,this.contact.material.clone())
      this.soles.push(sole)
      scene.add(sole)
    }
    for(const name of ['gate','idol','temple','pillar','palm','tree','fern','plant','vine','flowers']){
      b.add(name,gl[name].scene,name==='fern'?140:78,!['temple','tree','vine','flowers','fern','plant'].includes(name))
    }
    for(const [name,group] of Object.entries(assets.distant))b.add(name+'Far',group,24,false,false)
    for(const name of ['tree','palm','plant','fern']){
      const low=gl.flora_lod.scene.getObjectByName(name)!
      low.children.forEach((m,i)=>{(m as T.Mesh).material=(gl[name].scene.children[i] as T.Mesh).material})
      b.add(name+'LOD',low,120,false,false)
    }
    for(const group of ['obstacles','pickups'])for(const o of gl[group].scene.children){
      dynamic.add('item_'+o.name,o,o.name==='coin'?80:o.name==='gem'?48:16,group==='obstacles')
    }
    for(const [name,col] of Object.entries(colors))dynamic.add('glow_'+name,haze(soft,col,name==='coin'?.56:.7),name==='coin'?80:64,false,false)
    for(let i=0;i<3;i++)b.add('road'+i,causeway(assets,9+i*147,'flat'),20,false)
    for(const dir of [-1,1])for(const degrees of banks)
      b.add('curve'+dir+'_'+degrees,bankedCurve(assets,dir,degrees),1,false)
    installGuardians(dynamic)
    installCrossings(b,dynamic,assets)
    installDivide(b,dynamic,assets)
    installAncients(b,assets)
    // A darker, smoother waterline on the submerged part of the old causeway.
    const wetRoad=causeway(assets,731,'flat')
    const paving=wetRoad.children[1] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
    const stone=paving.material=paving.material.clone()
    stone.roughness=.29
    stone.color.setHex(0x779699)
    b.add('wetRoad',wetRoad,22,false)
    b.add('tidalPool',tidalPool(assets),16,false,false)
    b.add('lagoonFloor',lagoonFloor(assets),16,false,false)
    dynamic.add('tidalWave',tideSurface(assets),1,false,false)
    dynamic.add("curtain",water(assets,true),4,false,false)
    b.add('solarLoop',solarLoop(assets),1,false)
    installExpeditions(b,dynamic,assets)
    const bridge=causeway(assets,7979,'bridge')
    b.add('bridge',bridge,40,false)
    dynamic.add('column',gl.pillar.scene,12,false)
    dynamic.add('breaking',bridge,4,false)
    dynamic.add('debris',new T.Mesh(new T.DodecahedronGeometry(1),new T.MeshLambertMaterial({color:0x92745b})),52,false)
    dynamic.add('warning',haze(soft,0xff4816,.86),12,false,false)
    b.add('ledge',ledge(assets),42,false)
    b.add('rampIn',ledge(assets,.77,1),2,false)
    b.add('rampMerge',ledge(assets,0,.77),2,false)
    b.add('neckIn',ledge(assets,0,1),10,false)
    b.add('neckOut',ledge(assets,1,0),10,false)
    b.add('taper0',ledge(assets,0,.5),8,false)
    b.add('taper1',ledge(assets,.5,1),8,false)
    b.add('taper4',ledge(assets,1,.5),8,false)
    b.add('taper5',ledge(assets,.5,0),8,false)
    b.add('spillway',spillway(assets),18,false)
    b.add('chute',lagoon(assets,true),10,false,false)
    b.add('ripples',ripples(),32,false,false)
    dynamic.add('ripples',ripples(),12,false,false)
    b.add('lake',lagoon(assets,false),14,false,false)
    b.add('steps',causeway(assets,311,'stairs'),34,false)
    const light=touch&&settings.auto&&settings.profile<2
    b.add('rock',escarpment(assets,714,light?16:32),90,false)
    b.add('bank',escarpment(assets,437,light?18:32),84,false)
    b.add('ruinBank',escarpment(assets,437,light?18:32,12),16,false)
    b.add('river',water(assets,false),16,false,false)
    b.add('valleyPool',valleyPool(assets),1,false,false)
    b.add('gorgeRiver',gorgeRiver(assets),1,false,false)
    b.add('ringBasin',gorgeRiver(assets,true),1,false,false)
    b.add('fall',water(assets,true),40,false,false)
    b.add('whitewater',whitewater(assets),24,false,false)
    dynamic.add('seaMist',haze(soft,0xe6ffff,.58),2,false,false)
    b.add('mist',haze(soft,0xace9ef,.5),48,false,false)
    b.add('lamp',lamp(assets),24,true)
    dynamic.add('ember',haze(soft,0xff8829,.97),120,false,false)
    dynamic.add('fire',haze(flame,0xff8821,1),44,false,false)
    dynamic.add('core',haze(flame,0xffef84,1),44,false,false)
    dynamic.add('aura',haze(soft,0xff952d,.96),44,false,false)
    for(let i=0;i<8;i++){
      const ray=haze(shaft,0xffdf8c,.115)
      // Taper the shafts towards canopy gaps and give them a curved cross section.
      const grid=new T.PlaneGeometry(1,1,6,1)
      const pos=grid.attributes.position
      for(let j=0;j<pos.count;j++){
        const x=pos.getX(j)
        pos.setXYZ(j,x*(1-pos.getY(j)),pos.getY(j),x*x*2)
      }
      ray.geometry.dispose();ray.geometry=grid
      ray.scale.set(i%2?1.8:4.7,30,1)
      ray.rotation.z=-.57;this.rays.add(ray)
    }
    const motes=haze(soft,0xffdf76,.87)
    this.dust=new T.InstancedMesh(motes.geometry,motes.material,195);this.dust.frustumCulled=false
    scene.add(this.dust)
    for(let i=0;i<2;i++){
      const l=new T.PointLight(0xff8727,6,6)
      this.orbs.add(l)
    }
  }
  invalidate(){
    this.last=Infinity
    // Keep the light count stable during temporary HD slowdowns. We can
    // turn off the torch intensities without rebuilding all lit pipelines.
    this.orbs.visible=settings.fx&&settings.profile>0
  }
  update(time:number,menu:boolean,vehicle:Transfer,feet:T.Object3D[],load=0){
    const {sim,actors:d,root,track}=this
    const anchor=Math.floor(sim.s/3)*3
    if(anchor!==this.last||sim.vault!==this.vault||this.branch!==sim.branch){
      this.branch=sim.branch
      this.vault=sim.vault
      this.fixed.farCutoff=[23,31,53,Infinity][settings.profile]
      this.segments=populate(anchor,sim,track,this.fixed,settings.profile,this.fires)
      this.last=anchor
    }
    const sag=deckHeight(sim,load)
    this.fixed.respond(sim.s,sim.x,time,load,settings.fx&&!this.reduceEffects&&settings.motion)
    const a=track.angle(sim.s)+sim.heading(sim.s),p=track.at(sim.s,0,0,this.centre)
    const tilt=track.pitch(sim.s)
    root.rotation.set(-tilt,a,0,'XYZ')
    root.position.copy(p).applyQuaternion(root.quaternion).negate()
    const fx=settings.fx&&!this.reduceEffects,far=quality[settings.profile].far
    const zone=sim.biome(sim.s)
    this.panorama.rotation.set(-tilt,a,0,'XYZ')
    const {shade,fire,daylight}=atmosphere(sim)
    this.shade=shade
    if(this.assets.jade)this.assets.jade.emissiveIntensity=.24*shade
    daylightSky(this.panorama.material.color,shade,fire)
    this.canopy.update(sim,time)
    this.rays.visible=daylight>.001&&fx
    if(this.rays.visible)this.rays.children.forEach((r,i)=>{
      const depth=(i*13+9612-sim.s%36)%36
      r.visible=(settings.profile>0||i<3)&&depth>6
      r.position.set((i*113%19)-6+Math.sin(time*.15+i)*.37,7,4-depth)
      ;((r as T.Mesh).material as T.Material).opacity=.148*daylight*(.88+.12*Math.sin(time*.93+i))*Math.min(1,Math.max(0,(depth-6)/7),(36-depth)/6)
    })
    d.begin()
    const tidal=sim.s-sim.tideStart
    if(tidal>=-30&&tidal<450){
      for(const start of refuges){
        const delta=tidal-start
        if(delta< -82||delta>62)continue
        const at=sim.tideStart+start+13.5
        const n=refuges.indexOf(start),side=(n===1?-1:1)*(sim.seed&1?1:-1)
        const front=(delta-10)*.94
        waveFront.value=front
        waveSide.value=side
        wavePower.value=.67+n*.43
        d.put('tidalWave',at,0,-1.59-tidalRise(start+13.5),0,84,86,1,-Math.PI/2)
        if(fx&&Math.abs(front)<22){
          const impact=1-T.MathUtils.smoothstep(Math.abs(Math.abs(front)-6),0,4)
          if(impact>0){
            const sign=side*Math.sign(front)
            for(const z of [start-12,start+12]){
              const at=sim.tideStart+z
              d.put('seaMist',at,sign*6,sim.height(sim.tideStart)-sim.height(at)+1.2,0,5*impact,3.8*impact,1)
            }
          }
          for(let j=0;j<(settings.profile===0?18:36);j++){
            const phase=(time*1.45+j*.618)%1
            const z=at+13*Math.sin(j*47)
            const x=side*(front+phase*2+Math.sin(j*8))
            const wall=T.MathUtils.smoothstep(Math.abs(x),3,10)
            const size=.055*Math.sin(phase*Math.PI)*wall
            const height=sim.height(sim.tideStart)-sim.height(z)+.88+wall*wavePower.value*3.25
            d.put('spray',z,x,height+phase*(1-phase)*5.5,0,size,size*1.8,size)
          }
        }
      }
    }
    if(fx&&!sim.arena&&settings.motion)garden(sim,d,time,settings.profile===0)
    if(daylight>.001&&fx&&!sim.arena){
      for(let i=0;i<5;i++){
        const v=flight(sim.s,i)
        if(!v.size||menu)continue
        const flap=.22+.89*Math.sin(time*16+i*7)
        for(const side of [-1,1])d.put('swifts',v.at,v.x,v.y,Math.sign(v.x)*.55,v.size*.52*daylight,.5*daylight*v.size,.59*daylight*v.size,.35,side>0?flap:Math.PI-flap)
      }
      const x=(time*4.2+20)%86-43
      for(let i=0;i<6;i++){
        const flap=.16+.5*Math.sin(time*5.2+i*11)*Math.max(0,Math.sin(time*1.6+i))
        const size=daylight*(.49+.16*Math.cos(i))
        for(const side of [-1,1])d.put('swifts',sim.s+26+i*1.2,x-i*1.6,8.5+Math.cos(i*5)+Math.sin(time*1.42+i)*.34,1.26,size,size,size,0,side>0?flap:Math.PI-flap)
      }
    }
    // Separate the two halves before contact to keep hazards visible.
    const passage=sim.place(sim.s)
    if(passage?.index===2)for(const at of [78,174]){
      const delta=at-passage.offset
      if(delta< -10||delta>far)continue
      const open=1-T.MathUtils.smoothstep(delta,9,29)
      for(const sign of [-1,1]){
        d.put('curtain',sim.s+delta,sign*(1.9+open*4.6),4,0,6.2,17,1)
        if(fx&&Math.abs(delta)<4)for(let j=0;j<12;j++){
          const u=(time*2+j*.618)%1
          const size=.064*Math.sin(u*pi)*(1-Math.abs(delta)/4)
          d.put('spray',sim.s+delta-u*2,sign*(3-1.6*u),3*u*(1-u),0,size,size*2,size)
        }
      }
    }
    const arc=sim.s-sim.loopStart
    if(fx&&arc>-6&&arc<loopLength+5){
      // A local trail of light follows the carved diamonds through inversion.
      for(let j=Math.floor(arc/1.6)-3;j<=Math.floor(arc/1.6)+3;j++){
        const at=j*1.6+.4
        if(at<=0||at>=loopLength)continue
        const glow=1-T.MathUtils.smoothstep(Math.abs(arc-at),.35,4.2)
        if(glow<=0)continue
        for(const side of [-1,1]){
          const x=side*2.99*loopWidth(at)
          d.put('jadeLight',sim.loopStart+at,x,.13,0,glow*.94,glow*1.3,1,-Math.PI/2)
          const phase=(time*.89+at*.31)%1
          const size=glow*.23*Math.sin(phase*Math.PI)
          d.put('glow_coin',sim.loopStart+at,x,.15+phase*.93,0,size)
        }
      }
    }
    this.wake.update(sim,vehicle,menu)
    const raft=vehicle?.kind==='rapids'
    const wet=raft?vehicle.onboard*(1-T.MathUtils.smoothstep(vehicle.y,.12,.46)):sim.gliding?T.MathUtils.smoothstep(96-sim.section,0,3):0
    if(fx&&wet&&!menu&&!sim.dead){
      const count=[16,26,38,48][settings.profile]
      for(let i=0;i<count;i++){
        const drop=splash(time,i,sim.speed,raft)
        const force=1+Math.max(0,Math.sign(drop.x)*sim.lean)*.57
        const scale=drop.size*wet*force
        d.put('spray',sim.s-drop.z,sim.x+drop.x*force,drop.y*force,0,scale,scale*1.72,scale,.65)
      }
    }
    this.guardians.update(track,sim,menu)
    animatedTerrain(sim,d,time,far,menu,fx,vehicle)
    if(!menu){
      for(let s=anchor-1.5;s>anchor-11;s-=3){
        if(sim.biome(s)!=='bridge'||neckAt(sim.items,s)||sim.items.some(o=>o.kind==='gap'&&o.s===s||
          o.passage!==undefined&&s>=passageStart(o.s)&&s<passageStart(o.s)+spanLength))continue
        const age=Math.max(0,sim.s-s-1.65)/sim.speed
        const spin=s%6>3?1:-1
        const back=deflection(s-1.5-sim.s,load),front=deflection(s+1.5-sim.s,load)
        d.put('breaking',s,0,(front+back)*.5-age*(3+11*age),0,1,1,1,-age*1.6,spin*age*.9)
        d.slope('breaking',(sim.height(s+1.5)-sim.height(s-1.5)+front-back)/3,(track.offset(s+1.5)-track.offset(s-1.5))/3)
      }
      // A crumbling colonnade beyond the rapids. The stone falls outwards.
      const temple=sim.escapeStart
      if(!sim.arena&&sim.s>=temple-far&&sim.s<temple+58){
        for(let i=4;i<48;i+=8){
          const at=temple+i,age=(sim.s-at)/sim.speed
          if(sim.s-at>rearView||at-sim.s>far)continue
          for(const side of [-1,1]){
            const a=Math.max(0,age-.05)*1.6
            d.put('column',at,side*4.25,-a*a*2,0,.8,1.3,.8,0,-side*a)
            if(fx&&a>0)for(let j=0;j<4;j++){
              d.put('debris',at+j*.58,side*(3.7+a*j),5+j*.7-9*a*a,j,.35,.42,.43,a*5)
            }
          }
        }
      }
      if(sim.gliding&&sim.section<60&&fx)for(let i=0;i<20;i++){
        const f=(time*1.8+i*.27)%1
        d.put('glow_shield',sim.s-sim.section+48+f*3,Math.sin(i*12.23)*3,.1+f*(1-f)*3,0,.54*(1-f))
      }
    }
    if(!menu){
      movingCrossings(sim,d,far,load)
      flyingBoards(sim,d,far,load)
    }
    // Keep both trails through the entire merge. A fast run can advance
    // several metres between rendered frames, especially on mobile.
    const prizeRear=rearView+3
    if(!menu)for(const o of sim.items){
      const z=o.s-sim.s,k=o.kind
      if(o.taken||k==='gap'||k==='breach'||z>far)continue
      // An overhead barrier must clear the camera after it passes the runner.
      if(hazard(k)?z< (k==='pendulum'?-4:-2.2)||z>50:z< -prizeRear)continue
      if(trap(sim,d,o))continue
      if(o.id<0&&hazard(k)){attack(d,sim,o);continue}
      if(specialObject(sim,d,o,time,fx))continue
      if(hazard(k)){
        const across=sim.biome(o.s)==='ridge'?.36:1
        const falling=collapse(sim,o)
        if(falling){
          const t=remaining(sim,o.s)
          const u=T.MathUtils.clamp((t-1)/1.12,0,1)
          const side=o.x<0?-1:o.x>0?1:(sim.seed+o.id)%2?1:-1
          if(t>0&&t<2.8){
            const width=falling==='tree'?7:2.6
            d.put('warning',o.s,o.x,.07,0,width,2.1,1,-pi/2)
          }
          if(falling==='tree'){
            const angle=1.48*(2*u-u*u)
            d.put('item_'+k,o.s,side*3*(1-Math.cos(angle)),3*Math.sin(angle),0,1,1,1,0,-side*angle)
          }else{
            d.put('item_rock',o.s,o.x+side*u*6,Math.max(o.y,6*u*u+1.3*u),-.66,1,1,1,0,side*u*6)
          }
          const age=1-t
          if(fx&&age>0&&age<.78)for(let i=0;i<11;i++){
            const size=(.78-age)*(.09+i%4*.04)
            d.put('debris',o.s+age*Math.cos(i*13)*2,o.x+(falling==='tree'?2.9:1)*Math.sin(i*11.3)*(age+.6),age*(3+i%5-9*age),i,size,size,size,age*9)
          }
        }else d.put('item_'+k,o.s,o.x,o.y,k==='rock'?-.66+o.y*.14:0,across,1,1)
        if(k==='gate'){
          for(let index=-1;index<=1;index++){
            d.put('item_wheel',o.s-.5,index*1.05,1.81+o.y,0,1,1,1,0,
              index===0?time*1.75:-time*1.75+.26)
          }
        }
      }else drawPrize(d,sim,o,time,fx,vehicle)
    }
    // The unused trail is scenery only, independent of pickups and magnet range.
    if(!menu&&sim.s>=sim.divideStart-far&&sim.s<sim.divideStart+splitEnd+prizeRear){
      const side=sim.branch===1?-1:1
      for(const o of sim.otherTrail){
        const z=o.s-sim.s
        if(z< -prizeRear||z>far)continue
        const along=o.s-sim.divideStart
        const x=o.x+sideOffset(along,side)-track.offset(o.s)
        const y=o.y+pathHeight(along,side)-sim.height(o.s)+sim.height(sim.divideStart)
        drawPrize(d,sim,o,time,fx,null,x,y)
      }
    }
    let lights=0
    for(const {s,x,y} of this.fires){
      const diff=s-sim.s
      if(diff< -rearView||diff>far)continue
      const f=1+.09*Math.sin(time*16+x)+.11*Math.sin(time*24+s)
      const yaw=-Math.sign(x)*.55
      d.put('fire',s,x,y+2.05,yaw,.89,1.56*f,1)
      d.put('core',s-.06,x,y+1.92,yaw,.57,.97*f,1)
      if(fx)d.put('aura',s,x,y+2,yaw,4*f,4*f,1)
      if(diff<23&&fx&&settings.profile>0){
        for(let i=0;i<8;i++){
          const a=(i*.373+time*(.57+i*.025)+s*.82)%1
          const ember=.105*(1-a)
          d.put('ember',s-.06+Math.cos(i*811+time)*a*.31,
            x+Math.sin(i*17+time*3)*a*.4,y+2.08+1.6*a,yaw,ember,ember*1.6,ember)
        }
      }
      if(lights<2){
        const l=this.orbs.children[lights++] as T.PointLight
        track.at(s,x,y+2.21,l.position,0).applyQuaternion(root.quaternion).add(root.position)
        l.intensity=diff<21&&fx?9*f:0
      }
    }
    for(;lights<2;lights++)(this.orbs.children[lights] as T.PointLight).intensity=0
    d.end()
    this.dust.visible=fx
    if(fx){
      ;(this.dust.material as T.MeshBasicMaterial).color.setHex(zone==='crystal'?0x71fdff:sim.zone==='volcano'?0xff8234:0xffe6a8)
      this.dust.count=[36,80,132,195][settings.profile]
      for(let i=0;i<this.dust.count;i++){
        const m=this.sprite
        m.position.set(Math.sin(216.49*i)*8+Math.sin(time*.76+i)*.53,(i*17.03%9)+.55*Math.cos(time*.7+i),3-(1932+i*7.93-sim.s%28-time*.34%28)%28)
        m.scale.setScalar(.044+.165*(.5+.5*Math.sin(i+time*2.3)))
        m.updateMatrix();this.dust.setMatrixAt(i,m.matrix)
      }
      this.dust.instanceMatrix.needsUpdate=true
    }
    const slope=tilt?0:(sim.height(sim.s+.5)-sim.height(sim.s-.5))
    const height=Math.max(0,sim.y)
    const flat=sim.pose==='slide'||sim.pose==='roll'
    const roll=sim.bank,c=Math.cos(roll),sn=Math.sin(roll)
    this.contact.position.set(c*sim.x-.056*sn,sn*sim.x+.056*c+sag,0)
    this.contact.rotation.set(-pi/2+Math.atan(slope),0,roll,'ZXY')
    this.contact.visible=!vehicle?.flight&&!vehicle?.onboard&&sim.zone!=='rapids'&&!sim.onRope&&!sim.gliding&&sim.y>-.11&&!sim.items.some(o=>o.kind==='gap'&&Math.abs(o.s-sim.s)<1.53||o.kind==='breach'&&Math.abs(o.s-sim.s)<breakWidth(o.s-sim.divideStart)/2)
    this.contact.scale.set(.74+height*.19,flat?1.26:.81+height*.16,1)
    this.contact.material.opacity=(flat?.85:.66)/(1+height*1.67)
    // Project the individual ankle joints onto the banked track.
    for(let i=0;i<2;i++){
      const sole=this.soles[i]
      sole.visible=this.contact.visible&&!flat&&!sim.dead&&height<.44
      if(!sole.visible)continue
      const p=sole.position.copy(feet[i].getWorldPosition(this.footContacts[i]))
      const gap=(p.y-sag)*c-p.x*sn+slope*p.z-.059
      const fade=1-T.MathUtils.smoothstep(gap,.05,.41)
      sole.visible=fade>.01
      p.x+=sn*gap
      p.y-=c*gap
      sole.rotation.copy(this.contact.rotation)
      sole.scale.set(.32-.09*fade,.44-.1*fade,1)
      sole.material.opacity=.72*fade
    }
  }
}
