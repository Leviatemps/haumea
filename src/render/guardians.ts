import * as T from 'three/webgpu'
import type {Sim,Item} from '../sim'
import {codes,telegraph} from '../sim/duels'
import type {Assets} from './assets'
import type {Batch,Track} from './track'
const palettes=[0x147f62,0x645b51,0xaa3021,0x1762a1]
const skins=['jade','granite','emberwing','marine']
const sparks=['venom','amber','flame','foam']
export function installGuardians(b:Batch){
  const sphere=new T.IcosahedronGeometry(1,1),block=new T.DodecahedronGeometry(1)
  b.add('tusk',new T.Mesh(new T.ConeGeometry(1,2,7),new T.MeshStandardMaterial({color:0xffda88})),48,false)
  for(let i=0;i<4;i++){
    b.add(skins[i],new T.Mesh(i===1?block:sphere,new T.MeshStandardMaterial({color:palettes[i],flatShading:true,roughness:.65})),86,false)
    b.add(sparks[i],new T.Mesh(sphere,new T.MeshBasicMaterial({color:[0xbfff56,0xffac20,0xff6226,0x80faff][i]})),80,false)
  }
}
const unit=(t:number)=>Math.max(0,Math.min(1,t))
export class Guardians {
  readonly models
  constructor(root:T.Group,assets:Assets['gltf']){
    this.models=codes.map(code=>{
      const {scene,animations}=assets[code]
      const mixer=new T.AnimationMixer(scene)
      mixer.clipAction(animations[0]).play()
      scene.visible=false
      scene.traverse(m=>{m.frustumCulled=false})
      root.add(scene)
      const bones=['Jaw','ShoulderL','ShoulderR'].map(name=>scene.getObjectByName(name)!)
      const eyes=['L','R'].map(side=>({
        lid:scene.getObjectByName('Eye'+side)!,
        pupil:scene.getObjectByName('Pupil'+side)!
      }))
      return {scene,mixer,bones,eyes,rest:bones.map(b=>b.quaternion.clone())}
    })
  }
  update(track:Track,g:Sim,menu:boolean){
    const a=menu?null:g.arena
    this.models.forEach(({scene},i)=>{scene.visible=i===a?.boss})
    if(!a)return
    const {scene,mixer,bones,eyes,rest}=this.models[a.boss]
    const move=g.strike,t=g.time
    const eta=move?(move.s-g.s)/g.speed:5
    const windup=Math.sin(Math.PI*unit(2.22-eta))
    const lift=7*(1-unit((g.s-a.start)/25))+8*(1-unit((a.end-g.s)/35))
    const z=g.s+12+lift-windup*2
    const x=Math.sin(t*1.6)*(a.boss===1?.4:1.55)
    track.at(z,x,3.15+lift+Math.sin(t*3)*.25-windup*.52,scene.position)
    scene.rotation.y=-track.angle(z)-x*.062
    const breath=Math.sin(t*(a.boss===1?2.1:3.3))
    scene.scale.set(1+.012*breath,1+.023*breath,1+.018*breath)
    // Keep the eyes open throughout the attack cue.
    const blink=1-T.MathUtils.smoothstep(Math.abs((t+a.boss*.53)%3.7-1.6),.012,.108)
    const gaze=Math.atan2(g.x-x,z-g.s)+x*.062
    for(const {lid,pupil} of eyes){
      lid.scale.y=1-.94*blink*unit((eta-2.25)*6)-.16*windup
      pupil.position.x=.28*gaze
      pupil.position.y=.018*(g.y-1)
    }
    // Restore the sampled pose before adding a strike, even on paused frames.
    bones.forEach((b,j)=>b.quaternion.copy(rest[j]))
    mixer.setTime(t)
    bones.forEach((b,j)=>rest[j].copy(b.quaternion))
    if(a.boss===1)bones[(move?.x??0)<0?1:2].rotateX(-windup*1.02)
    else bones[0].rotateX(windup*.32)
  }
}
export function attack(b:Batch,g:Sim,o:Item){
  const a=g.arena
  if(!a)return
  const i=a.boss,k=skins[i],lit=sparks[i],s=o.s,t=g.time
  const d=(s-g.s)/g.speed
  if(d>telegraph)return
  const lane=o.kind==='rock',high=o.kind==='branch'
  b.put('warning',s,o.x,.065,0,lane?2.32:7,3.8,1,-Math.PI/2)
  const flight=unit((d-.52)/1.45)
  const at=s-flight*(s-g.s-10)
  const h=high?1.64:lane?.92:.34
  if(lane&&i===1){
    b.put(k,at,o.x*(1-flight),h+flight*2+Math.sin(flight*Math.PI)*2,0,.96,.98,.91,t*4,t*3)
    b.put(lit,at,o.x*(1-flight),h+flight*2+Math.sin(flight*Math.PI)*2,0,1.01,.22,.97,t*4,t*3)
    return
  }
  const count=lane?5:17
  for(let j=0;j<count;j++){
    const u=j/(count-1)-.5
    const x=o.x+u*(lane?1.35:6.42)
    const y=h+flight*2.6+.065*Math.sin(t*7+j)
    const size=lane?.55:.39
    const pos=i===0?x+(o.x<0?-1:1)*flight*5:x*(1-flight)
    b.put(k,at,pos,y,0,size,size*(lane?1.63:1),size)
    b.put(lit,at-.14,pos,y+size*(lane?1.31:.68),0,size*.8,i===2?size*(1+.66*Math.sin(j+t*8)):.17,size*.71)
    if(i===2)b.put('fire',at-.37,pos,y+.19,0,.84,lane?2.35:.92,1)
    if(i===3)b.put('glow_shield',at,pos,y+.37,0,1.12)
    if(i===0&&j%3===0)b.put('tusk',at,pos,y+size,0,.12,.29,.13)
  }
}
