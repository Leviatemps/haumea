import * as T from 'three/webgpu'
import {uv,vec3,vec2,sin,texture,positionLocal} from 'three/tsl'
import {wind,type Assets} from './assets'

// Soft light and smoke masks are confined to optical effects.
export function mask(kind:'ray'|'disc'|'fire'|'contact'){
  const c=document.createElement('canvas');c.width=c.height=128
  const ctx=c.getContext('2d')!
  const pix=ctx.createImageData(128,128)
  for(let i=0;i<16384;i++){
    const x=(i%128-64)/64,y=(Math.floor(i/128)-64)/64
    const dist=x*x+y*y
    let a=Math.pow(Math.max(0,1-Math.sqrt(dist)),2.75)
    if(kind==='fire'){
      const d=Math.hypot((x+.08*Math.sin(6*y))*(1.9-y),y)
      a=Math.pow(Math.max(0,1-d),.75)
    }
    if(kind==='contact')a=Math.max(0,1-dist)**3
    if(kind==='ray')a=(1-y*y)*Math.pow(1-Math.abs(x),1.5)*(.76+.15*Math.sin(33*x)+.07*Math.sin(69*x))
    pix.data.set([255,255,255,a*255],i*4)
  }
  ctx.putImageData(pix,0,0)
  return new T.CanvasTexture(c)
}
export function haze(map:T.Texture,color:number,opacity:number){
  const m=new T.MeshBasicMaterial({map,color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false,toneMapped:false})
  m.forceSinglePass=true
  return new T.Mesh(new T.PlaneGeometry(1,1),m)
}
export function water(a:Assets,waterfall:boolean){
  const node=new T.MeshStandardNodeMaterial({roughness:.24,metalness:.22,transparent:waterfall,opacity:waterfall?.87:1,side:T.DoubleSide})
  const w=wind.mul(waterfall?.86:.023)
  const p=uv().mul(vec2(waterfall?3:12,waterfall?1:26))
  const noise=texture(a.surface.slate.normalMap!,p.add(vec2(w.mul(.09),w))).r
  const grain=texture(a.surface.cliff.normalMap!,p.mul(2).add(vec2(w.mul(.25),w.mul(1.47)))).g
  const white=grain.add(noise).sub(.79).mul(.87).clamp()
  node.colorNode=white.add(waterfall?vec3(.11,.42,.49):vec3(.001,.21,.21))
  node.emissiveNode=white.mul(waterfall?vec3(.55,.82,.95):vec3(.03,.19,.155))
  node.positionNode=positionLocal.add(vec3(0,0,sin(positionLocal.x.mul(3).add(wind)).mul(.029)))
  if(waterfall){
    const border=uv().x.sub(.5).abs().mul(2)
    const stream=sin(uv().x.mul(61).add(noise.mul(2))).mul(.17)
    const density=white.mul(1.7).add(.11).add(stream)
    const edge=border.smoothstep(.57,1).oneMinus().mul(uv().y.smoothstep(.05,.24)).mul(uv().y.smoothstep(.84,1).oneMinus())
    node.opacityNode=density.mul(edge).clamp()
    node.positionNode=positionLocal.add(vec3(sin(uv().y.mul(4.5).add(white)).mul(.028),0,
      sin(uv().x.mul(24).add(white)).mul(.27).add(uv().y.oneMinus().pow(2).mul(1.4))))
  }
  node.forceSinglePass=true
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1,36,16),node)
  return mesh
}

// Both surfaces use the existing tiling stone normals as independent noise
// fields. The chute has fast, longitudinal streaks and foam along each wall.
export function lagoon(a:Assets,chute:boolean){
  const mat=new T.MeshStandardNodeMaterial({roughness:.36,metalness:.08,side:T.DoubleSide})
  const t=wind.mul(chute?.68:.037)
  const p=uv().mul(vec2(chute?4:20,chute?1.35:9))
  const n=texture(a.surface.slate.normalMap!,p.add(vec2(t.mul(.18),t))).r
  const swirl=texture(a.surface.cliff.normalMap!,p.mul(2.5).sub(vec2(t.mul(.12),t.mul(-1.6)))).g
  const edge=uv().x.sub(.5).abs().mul(2)
  const chop=n.add(swirl).sub(1).mul(1.7)
  const surf=chop.add(edge.smoothstep(.72,1).mul(chute?.97:.24)).smoothstep(.15,.83)
  const color=chute?vec3(.008,.33,.41):vec3(.003,.21,.29)
  const wave=sin(p.y.mul(6).add(t).add(n.mul(3))).mul(.5).add(.5)
  const glint=wave.mul(swirl.smoothstep(.51,.68))
  mat.colorNode=color.add(chop.mul(vec3(.032,.15,.13))).add(surf.mul(vec3(.64,.85,.89)))
    .add(glint.mul(vec3(.11,.23,.26)))
  mat.emissiveNode=vec3(.005,.065,.09).add(surf.mul(.3))
  mat.forceSinglePass=true
  return new T.Mesh(new T.PlaneGeometry(1,1),mat)
}

// A pair of broken foam rings at the waterline of each stone.
export function ripples(){
  const ring=new T.PlaneGeometry(1,1)
  const m=new T.MeshBasicNodeMaterial({color:0xb3ffff,transparent:true,depthWrite:false,side:T.DoubleSide})
  const q=uv().sub(.5)
  const t=wind.mul(2.2)
  const noise=sin(q.x.mul(41).add(t)).mul(sin(q.y.mul(37).sub(t))).mul(.03)
  const r=q.length().add(noise)
  const ripple=sin(r.mul(64).sub(t)).smoothstep(.42,.97)
  m.opacityNode=ripple.mul(r.smoothstep(.18,.28)).mul(r.smoothstep(.28,.48).oneMinus()).mul(.72)
  m.forceSinglePass=true
  return new T.Mesh(ring,m)
}
