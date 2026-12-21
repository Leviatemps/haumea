import * as T from 'three/webgpu'
import {random} from './terrain'
const {smoothstep}=T.MathUtils
// Only local terrain affects the sky. Open air stays in daylight for the entire run.
export function daylightSky(color:T.Color,shade:number,fire:number){
  return color.setRGB(1-.86*shade,1-.8*shade-.59*fire,1-.66*shade-.81*fire)
}

// A flock flushes from the verge. The nearest wing stays outside the lanes.
export function flight(s:number,i:number){
  const post=Math.floor((s+45)/96)*96+23
  const side=(Math.floor(post/96)%2?1:-1)
  const u=T.MathUtils.clamp((s-post+20-i*1.1)/24,0,1)
  return {at:post+u*12+i*.68,x:side*(3.92+i*.47+6*u*u),y:.85+i*.16+6*u*u+u*1.7,
    size:smoothstep(u,0,.1)*(1-smoothstep(u,.75,1))}
}

export function splash(time:number,i:number,speed:number,raft:boolean){
  const t=(time*(2.45+i%5*.12)+i*.618034)%1
  const side=i%2?1:-1
  return {x:side*((raft?.7:.17)+t*(.4+i%7*.116)),z:t*speed*.27,
    y:.045+t*(1-t)*(1.26+i%6*.45),size:(.021+i%4*.009)*Math.sin(t*Math.PI)}
}

// Bake weathering once into the limestone atlas. Gold, jade and the original
// normal and roughness maps stay independent of this colour layer.
export function weathered(map:T.Texture){
  const c=document.createElement('canvas'),rnd=random(8102)
  const w=c.width=map.image.width,h=c.height=map.image.height
  const p=c.getContext('2d')!
  p.drawImage(map.image,0,0)
  p.scale(w/1024,h/1024)
  for(let i=0;i<58;i++){
    const x=rnd()*1024,y=rnd()*1024,r=12+rnd()*63
    for(let n=0;n<115;n++){
      const a=rnd()*Math.PI*2,l=rnd()*r
      const u=x+Math.sin(a)*l,v=y+Math.cos(a)*l*.52
      p.fillStyle=n%4?'rgba(42,65,21,.24)':'rgba(139,158,58,.28)'
      p.beginPath();p.arc(u,v,1+rnd()*7,0,2*Math.PI);p.fill()
    }
  }
  for(let i=0;i<26;i++){
    let x=rnd()*1024,y=rnd()*1024
    const dx=rnd()*10-5
    p.beginPath();p.moveTo(x,y)
    for(let j=0;j<14;j++){
      x+=dx+rnd()*13-6.5;y+=rnd()*8
      p.lineTo(x,y)
      if(j===6){p.lineTo(x-dx*5,y+18);p.moveTo(x,y)}
    }
    p.strokeStyle='rgba(29,23,17,.62)';p.lineWidth=1.1+rnd()*1.7;p.stroke()
  }
  const out=new T.CanvasTexture(c)
  out.colorSpace=map.colorSpace;out.flipY=map.flipY
  out.wrapS=map.wrapS;out.wrapT=map.wrapT;out.anisotropy=map.anisotropy
  out.repeat.copy(map.repeat);out.offset.copy(map.offset)
  return out
}
