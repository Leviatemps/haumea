import * as T from 'three/webgpu'
import {uv,sin} from 'three/tsl'
import {wind} from './assets'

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
    if(kind==='contact')a=.62*Math.max(0,1-dist)**2+.38*Math.exp(-12*dist)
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
export {water,lagoon} from './water'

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
