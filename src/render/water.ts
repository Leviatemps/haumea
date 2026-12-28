import * as T from 'three/webgpu'
import {mix,normalMap,positionLocal,positionWorld,positionView,positionViewDirection,uniform,uv,vec2,vec3,sin,texture} from 'three/tsl'
import {wind,type Assets} from './assets'
import type {Sim} from '../sim'
import type {Transfer} from '../sim/transfer'

// The world rebases every three metres. Restore longitudinal distance for
// continuous sampling, wrapping at a common multiple of the wave periods.
const reflectedSky=uniform(new T.Color(0x80b9ce))
const wrap=1200
const streakRate=2*Math.PI*325/wrap
const distance=uniform(0)
const trail=uniform(new T.Vector4())
const contact=uniform(new T.Vector2())
export class Wake {
  private last=-Infinity
  private samples=new Float32Array(14)
  private cursor=0
  update(sim:Sim,vehicle:Transfer,menu:boolean){
    distance.value=sim.s%wrap
    const raft=vehicle?.kind==='rapids'
    const x=raft?vehicle.x:sim.x
    const speed=sim.speed
    const strength=menu||sim.dead?0:raft?vehicle.onboard*(1-T.MathUtils.smoothstep(vehicle.y,.12,.48)):
      sim.gliding?T.MathUtils.smoothstep(96-sim.section,0,3):0
    contact.value.set(raft?.74:.18,strength*T.MathUtils.clamp(speed/13,.55,1))
    const sample=Math.floor(sim.s*2)
    if(sample<this.last||sample-this.last>=this.samples.length||!strength){
      this.samples.fill(x)
    }else if(sample>this.last){
      const from=this.samples[this.cursor]
      for(let j=1;j<=sample-this.last;j++){
        this.cursor=(this.cursor+1)%this.samples.length
        this.samples[this.cursor]=T.MathUtils.lerp(from,x,j/(sample-this.last))
      }
    }
    this.last=sample
    const past=(i:number)=>this.samples[(this.cursor+14-i)%14]
    trail.value.set(x,past(3),past(6),past(10))
    return trail.value
  }
}

export const waveFront=uniform(0)
export const waveSide=uniform(1)
export const wavePower=uniform(1)
// The inside of a banked turn reveals the side of the lagoon. Fade
// the bottom and surface together into the water beyond the bend.
const coastFade=()=>uv().x.sub(.5).abs().smoothstep(.31,.5).oneMinus()
export function lagoonFloor(a:Assets){
  const mat=new T.MeshStandardNodeMaterial({map:a.surface.slate.map,color:0x589583,transparent:true,depthWrite:false})
  mat.opacityNode=coastFade()
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1),mat)
  mesh.renderOrder=-3
  return mesh
}
export function tidalPool(a:Assets){return surface(a,'river',false,true)}
export function tideSurface(a:Assets){return surface(a,'river',true)}
function surface(a:Assets,kind:'lake'|'river'|'rapids',tide=false,pool=false){
  const fast=kind==='rapids',wide=kind==='river'
  const mat=new T.MeshStandardNodeMaterial({metalness:0,side:T.DoubleSide})
  const z=positionWorld.z
  const p=vec2(positionWorld.x,distance.sub(z))
  const flow=wind.mul(fast?2.45:wide?.54:.17)
  const base=texture(a.waves,p.sub(vec2(wind.mul(.16),flow)).mul(vec2(.19,fast?.125:.25)))
  const fine=texture(a.waves,p.add(vec2(wind.mul(.25),flow.mul(-1.5))).mul(vec2(.46,fast?.25:.5)))
  const slopes=base.rg.sub(.5).add(fine.gr.sub(.5).mul(.53))
  const edge=uv().x.sub(.5).abs().mul(2)
  const crest=base.b.mul(.68).add(fine.b.mul(.32))
  const cells=base.a.mul(.6).add(fine.a.mul(.4))
  const shore=edge.add(crest.sub(.5).mul(.19)).smoothstep(fast?.65:.55,1)
  let coverage=crest.smoothstep(fast?.69:.88,.99).mul(fast?.68:.17)
    .add(shore.mul(fast?.8:.25)).mul(cells.add(.38))
  // The crest crosses the causeway sideways. Its foamy lip breaks
  // against the raised stones while the water drains behind it.
  const across=uv().x.sub(.5).mul(84).mul(waveSide)
  const long=uv().y.sub(.5).mul(86)
  const front=across.sub(waveFront).add(sin(long.mul(.22).add(wind.mul(.75))).mul(1.13))
    .add(sin(long.mul(.61).sub(wind.mul(1.1))).mul(.38)).add(long.mul(.13))
  const ocean=sin(across.mul(.55).sub(wind.mul(1.3)).add(long.mul(.17))).mul(.18)
    .add(sin(across.mul(.29).add(long.mul(.45)).sub(wind.mul(.73))).mul(.12))
    .add(sin(long.mul(.87).sub(wind.mul(1.63))).mul(.055))
  const lip=front.smoothstep(-10,0).mul(front.smoothstep(0,4).oneMinus())
  const envelope=long.abs().smoothstep(9,37).oneMinus()
  if(tide){
    const surf=front.add(base.r.sub(.5).mul(1.7)).abs().smoothstep(.2,2.85).oneMinus()
    const bubbles=cells.mul(.78).add(fine.b.mul(.48)).smoothstep(.38,.82)
    const lace=front.smoothstep(-14,-3).mul(front.smoothstep(-3,1).oneMinus()).mul(bubbles.pow(3))
    coverage=coverage.mul(.2).add(surf.mul(envelope).mul(bubbles.mul(.83).add(.15))).add(lace.mul(envelope))
  }
  if(!wide){
    const aft=z.add(contact.x.mul(.88))
    const center=mix(mix(mix(trail.x,trail.y,z.smoothstep(0,1.5)),trail.z,z.smoothstep(1.5,3)),trail.w,z.smoothstep(3,5))
    const span=positionWorld.x.sub(center).abs()
    const width=contact.x.add(aft.mul(.28)).add(crest.sub(.5).mul(.44))
    const bow=span.sub(width).abs().smoothstep(.03,.28).oneMinus()
    const wash=span.smoothstep(0,width.max(.05)).oneMinus().mul(.48)
    const wake=bow.add(wash).mul(aft.smoothstep(-.32,.22)).mul(aft.smoothstep(.35,5).oneMinus())
      .mul(contact.y).mul(cells.add(crest.mul(.6)))
    coverage=coverage.add(wake)
  }
  // The foam separates into streaks along the current and gathers on crests.
  const streak=sin(p.x.mul(11).add(slopes.x.mul(7)).add(p.y.sub(flow).mul(streakRate))).smoothstep(.42,.98)
  const foam=coverage.add(streak.mul(crest.smoothstep(.48,.85)).mul(fast?.38:.085)).clamp()
  // The HDR environment and scene lights reflect off animated tangent normals.
  // A soft sky tint also keeps grazing angles readable on the low profile.
  const normals=vec3(slopes.mul(fast?.72:tide||pool?.26:.42).add(.5),1)
  const waveNormal=normalMap(normals)
  mat.normalNode=waveNormal
  // Use the same wave normals for sky reflections and direct sunlight.
  const grazing=waveNormal.dot(positionViewDirection).abs().clamp().oneMinus().pow(5).mul(.96).add(.04)
  const deep=fast?vec3(.006,.16,.19):wide?vec3(.004,.086,.102):vec3(.003,.121,.157)
  const shallow=fast?vec3(.043,.46,.39):vec3(.014,.34,.29)
  const body=mix(deep,shallow,shore.mul(.63).add(crest.mul(.37)))
  const depthTint=mix(vec3(.006,.32,.28),vec3(.002,.047,.115),positionWorld.x.abs().smoothstep(3,24))
  const sea=tide?mix(depthTint,vec3(.012,.49,.42),lip.mul(envelope).mul(.9)):pool?depthTint:body
  mat.colorNode=mix(sea,vec3(.73,.89,.87),foam)
  mat.roughnessNode=mix(crest.mul(.105).add(fast?.19:.092),.75,foam)
  const glint=slopes.x.add(slopes.y.mul(.6)).smoothstep(.22,.53).mul(crest).mul(.64)
  const reflection=reflectedSky.mul(grazing.add(glint.mul(tide||pool?.3:.58)).mul(foam.oneMinus()))
  mat.emissiveNode=reflection.add(foam.mul(.13)).add(body.mul(.08))
  // Fade displacement at panel ends so even differently pitched sections meet.
  const fade=uv().y.mul(Math.PI).sin()
  const swell=sin(uv().x.mul(fast?14:82).add(uv().y.mul(8)).sub(wind.mul(2.1)))
  const chop=sin(uv().x.mul(fast?27:128).sub(uv().y.mul(11)).add(wind.mul(3.1)))
  mat.positionNode=positionLocal.add(vec3(0,0,swell.add(chop.mul(.44)).mul(fade).mul(fast?.044:.025)))
  if(tide||pool){
    mat.transparent=true
    mat.forceSinglePass=true
    mat.depthWrite=false
    const alpha=positionWorld.x.abs().smoothstep(4,21).mul(.36).add(.59)
    mat.opacityNode=tide?envelope.mul(across.abs().smoothstep(29,40).oneMinus()).mul(front.abs().smoothstep(15,27).oneMinus()).mul(foam.add(.84).clamp()):alpha.mul(coastFade())
  }
  if(tide){
    const flood=front.smoothstep(-24,-8).mul(front.smoothstep(0,7).oneMinus())
    const offshore=across.abs().smoothstep(3.35,10)
    const swellHeight=lip.mul(offshore.mul(wavePower).mul(3.8).add(.62))
    const rise=flood.mul(2.08).add(swellHeight).add(ocean.mul(.75)).mul(envelope)
    const curl=lip.pow(2).mul(offshore).mul(waveSide).mul(wavePower).mul(.024)
    mat.positionNode=positionLocal.add(vec3(curl,0,rise))
    const mesh=new T.Mesh(new T.PlaneGeometry(1,1,98,48),mat)
    // Transparent batches change centre when the scenery streams. Draw
    // the sea before the moving wave, then the foam and spray on top.
    mesh.renderOrder=-1
    mesh.geometry.boundingSphere=new T.Sphere(new T.Vector3(),.81)
    return mesh
  }
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1,fast?12:48,fast?6:9),mat)
  if(pool)mesh.renderOrder=-2
  return mesh
}

export function lagoon(a:Assets,chute:boolean){
  return surface(a,chute?'rapids':'lake')
}

// The upstream pool ends inside the rocky sill before the first turn.
// Narrow the actual mesh so even an opaque surface has no overhang.
export const valleyEnd=144
export const valleyLength=174
export const valleyWidth=88
export function valleyPool(a:Assets){
  const mesh=gorgeRiver(a)
  // Keep the water opaque at the foot of the falls until it meets rock.
  mesh.material.opacityNode=coastFade()
  const {position,uv}=mesh.geometry.attributes
  for(let i=0;i<position.count;i++){
    const u=uv.getY(i)
    const width=T.MathUtils.lerp(valleyWidth,28,T.MathUtils.smoothstep(u,.76,1))
    position.setX(i,position.getX(i)*width/valleyWidth)
  }
  return mesh
}

// From high above the fork, the sky can be seen between the cliffs.
// Blend the river into that backdrop before the camera's far clip plane.
export function gorgeRiver(a:Assets,ring=false){
  const mesh=surface(a,'river')
  const mat=mesh.material
  mesh.renderOrder=-2
  mat.transparent=true
  mat.depthWrite=false
  mat.forceSinglePass=true
  const sides=coastFade()
  // At the apex the camera sees the entire basin, including its near edge.
  const end=ring?uv().y.sub(.5).abs().smoothstep(.14,.46).oneMinus():uv().y.smoothstep(.88,1).oneMinus()
  const depth=positionView.z.negate().smoothstep(ring?24:75,ring?58:182)
  mat.opacityNode=depth.oneMinus().mul(sides).mul(end)
  return mesh
}

export function water(a:Assets,waterfall:boolean){
  if(!waterfall)return surface(a,'river')
  const mat=new T.MeshStandardNodeMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,roughness:.31})
  const q=uv()
  // Accelerating streams stretch downwards. Flow broadens into aerated spray.
  const drop=q.y.oneMinus()
  const t=wind.mul(.83)
  const depth=drop.mul(1.48).sub(drop.mul(drop).mul(.48))
  const sheet=texture(a.waves,vec2(q.x.mul(2.8),depth.mul(.42).sub(t)))
  const threads=texture(a.waves,vec2(q.x.mul(6.7).add(sheet.r.mul(.042)),depth.mul(.84).sub(t.mul(1.69))))
  const cloud=sheet.b.mul(.56).add(threads.b.mul(.44)).add(drop.mul(.23))
  const froth=cloud.add(threads.a.mul(.24)).smoothstep(.42,.93)
  const edge=q.x.sub(.5).abs().mul(2).add(sheet.g.sub(.5).mul(.3))
  mat.colorNode=mix(vec3(.022,.24,.28),vec3(.78,.93,.97),froth)
  mat.emissiveNode=froth.mul(vec3(.21,.32,.36))
  mat.normalNode=normalMap(vec3(sheet.r,threads.g,1),vec2(.52,.21))
  mat.opacityNode=edge.smoothstep(.53,1).oneMinus().mul(q.y.smoothstep(0,.15))
    .mul(drop.smoothstep(0,.09)).mul(cloud.mul(1.3).add(threads.a.mul(.13)).clamp())
  const billow=sin(q.x.mul(22).add(q.y.mul(6)).add(wind.mul(2)))
  mat.positionNode=positionLocal.add(vec3(billow.mul(.014).mul(drop),0,billow.mul(.18).add(drop.pow(2).mul(1.32))))
  mat.forceSinglePass=true
  return new T.Mesh(new T.PlaneGeometry(1,1,36,16),mat)
}

// Broken concentric fronts expand from the impact zone and dissolve into foam.
export function whitewater(a:Assets){
  const mat=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:T.DoubleSide})
  const q=uv().sub(.5)
  const t=wind.mul(.29)
  const bubbles=texture(a.waves,q.mul(2.4).add(vec2(t,t.mul(-.53))))
  const r=q.length().add(bubbles.b.sub(.5).mul(.18))
  const pulse=sin(r.mul(54).sub(wind.mul(4.6))).mul(.5).add(.5)
  const froth=bubbles.a.add(bubbles.b.mul(.47)).add(pulse.mul(.32))
  mat.colorNode=mix(vec3(.24,.69,.66),vec3(.92,.99,1),froth.clamp())
  mat.opacityNode=r.smoothstep(.09,.49).oneMinus().mul(froth.smoothstep(.19,.97))
  mat.forceSinglePass=true
  return new T.Mesh(new T.PlaneGeometry(1,1),mat)
}
