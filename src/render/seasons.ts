import * as T from 'three/webgpu'
import {random} from './terrain'
const {smoothstep}=T.MathUtils
// Distance fixes the lighting at each landmark during pauses and replays.
export function sunlight(metres:number){
  const d=Math.max(0,metres)%2100
  const night=smoothstep(d,545,820)*(1-smoothstep(d,1150,1440))
  const sunset=smoothstep(d,350,565)*(1-smoothstep(d,565,810))
  const dawn=smoothstep(d,1130,1400)*(1-smoothstep(d,1400,1660))
  return {night,sunset,dawn,warm:sunset+dawn*.76}
}

export function stars(){
  const rnd=random(1845),points=[]
  for(let i=0;i<720;i++){
    const angle=rnd()*Math.PI*2,y=.14+.85*rnd(),r=Math.sqrt(1-y*y)
    points.push(74*r*Math.cos(angle),74*y,74*r*Math.sin(angle))
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  return new T.Points(geo,new T.PointsMaterial({color:0xc2eaff,size:1.55,sizeAttenuation:false,
    fog:false,depthWrite:false,transparent:true,blending:T.AdditiveBlending}))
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
