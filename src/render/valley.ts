import * as T from 'three/webgpu'
import {random} from './terrain'

// A continuous horizon. The two ranges meet the mist below the tree line.
export function horizon(){
  const c=document.createElement('canvas')
  const w=c.width=2048,h=c.height=768
  const p=c.getContext('2d')!,r=random(417)
  const sky=p.createLinearGradient(0,0,0,h)
  for(const [t,col] of [[0,'#28769c'],[.29,'#73bdd2'],[.45,'#fce5b0'],[.55,'#b3dacc'],[1,'#53918f']] as const)sky.addColorStop(t,col)
  p.fillStyle=sky;p.fillRect(0,0,w,h)
  for(let i=0;i<170;i++){
    const x=r()*w,y=104+r()*223
    const width=15+r()*86
    for(const dx of [-w,0,w]){
      p.save();p.translate(x+dx,y);p.scale(1,.07+width*.0006)
      const glow=p.createRadialGradient(0,0,0,0,0,width)
      glow.addColorStop(0,'#fff6dd55');glow.addColorStop(1,'#ffecdb00')
      p.fillStyle=glow;p.fillRect(-width,-width,width*2,width*2);p.restore()
    }
  }
  for(const x of [1092]){
    const y=290
    const glow=p.createRadialGradient(x,y,0,x,y,174)
    glow.addColorStop(0,'#fffddf');glow.addColorStop(.12,'#ffefaca5');glow.addColorStop(1,'#ffcd7500')
    p.fillStyle=glow;p.fillRect(x-174,y-174,348,348)
    p.fillStyle='#fffef0';p.beginPath();p.arc(x,y,13,0,2*Math.PI);p.fill()
  }
  for(let j=0;j<3;j++){
    const fog=p.createLinearGradient(0,230+j*48,0,435)
    fog.addColorStop(0,['#97b6b8','#648f99','#306d7a'][j])
    fog.addColorStop(1,'#98c6ba')
    p.fillStyle=fog;p.beginPath();p.moveTo(0,h)
    for(let i=0;i<=w;i++){
      const a=i/w*2*Math.PI
      const peak=Math.pow(.5+.5*Math.sin((16+j*6)*a+j*3+1.24*Math.cos(a*9)),2)
      const y=342+j*26-(67-12*j)*peak+13*Math.cos(a*13)+6*Math.sin(a*55)+2.5*Math.cos(a*111)+r()*4
      p.lineTo(i,y)
    }
    p.lineTo(w,h);p.closePath();p.fill()
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  map.wrapS=T.RepeatWrapping
  const mat=new T.MeshBasicMaterial({map,side:T.BackSide,depthWrite:false,toneMapped:false,fog:false})
  // The loop exposes both poles. Preserve the cylindrical panorama near
  // the horizon, then stretch the solid sky and mist to the poles.
  const sphere=new T.SphereGeometry(82,96,48)
  const {uv,position}=sphere.attributes
  for(let i=0;i<uv.count;i++){
    const latitude=Math.asin(T.MathUtils.clamp(position.getY(i)/82,-1,1))
    uv.setXY(i,uv.getX(i)-.25,T.MathUtils.clamp(.5+Math.tan(latitude)*82/193,0,1))
  }
  const skyMesh=new T.Mesh(sphere,mat)
  skyMesh.renderOrder=-10
  return skyMesh
}

// Each leaf is drawn once at startup. The mask is reused along the stone road.
export function frondShade(){
  const c=document.createElement('canvas');c.width=512;c.height=256
  const p=c.getContext('2d')!,r=random(900)
  p.fillStyle='#142e38'
  for(let i=0;i<11;i++){
    p.save()
    p.translate(i%2?512:0,32+r()*192)
    p.scale(i%2?-1:1,1);p.rotate(r()*.98-.49)
    const l=67+r()*219
    for(let n=0;n<16;n++)for(const d of [-1,1]){
      const x=l*n/16,y=d*(16+37*Math.sin(n/16*Math.PI))
      p.beginPath();p.moveTo(x,0)
      p.quadraticCurveTo(x+7,y*.71,x+44,y)
      p.quadraticCurveTo(x+20,y*.94,x+8,0)
      p.fill()
    }
    p.restore()
  }
  p.globalCompositeOperation='destination-in'
  const fade=p.createLinearGradient(0,0,0,256)
  for(const [x,a] of [[0,0],[.18,1],[.82,1],[1,0]])fade.addColorStop(x,'rgba(0,0,0,'+a+')')
  p.fillStyle=fade;p.fillRect(0,0,512,256)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  return new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map,transparent:true,opacity:.27,depthWrite:false,toneMapped:false}))
}

// Folded petals and dark, waxy leaves in one shared mesh.
export function rosette(){
  const xyz:number[]=[],colors:number[]=[],ids:number[]=[]
  for(let row=0;row<4;row++){
    const n=10-row
    for(let j=0;j<n;j++){
      const a=2*Math.PI*j/n+row*1.93
      const base=xyz.length/3,reach=[.61,.39,.27,.12][row]
      const height=[.46,.65,.82,.94][row]+.08*Math.sin(13*a)
      const point=(u:number,v:number,y:number,color:number)=>{
        xyz.push(u*Math.cos(a)-v*Math.sin(a),y,u*Math.sin(a)+v*Math.cos(a))
        colors.push(...new T.Color(color).toArray())
      }
      const mid=[0x227e52,0xc61141,0xff4029,0xffad33][row]
      point(0,0,row*.135,row?0x78142c:0x0b4435)
      point(.4*reach,.11-row*.02,height*.81,mid)
      point(.39*reach,0,height*.68,row?0xff6532:0x5ca943)
      point(.4*reach,-.11+row*.02,height*.81,mid)
      point(reach,0,height,row===0?0xa9d74f:row===1?0xff4569:0xffe26b)
      for(const i of [0,1,2,0,2,3,1,4,2,2,4,3])ids.push(base+i)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(ids);g.computeVertexNormals()
  return new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
}

export function swifts(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([
    0,0,.2, .41,.08,.08, 1,0,-.31, .48,.035,-.14, 0,0,-.13, .095,0,-.38
  ],3))
  g.setIndex([0,1,3,1,2,3,0,3,4,0,4,5])
  g.computeVertexNormals()
  return new T.Mesh(g,new T.MeshBasicMaterial({color:0x203747,side:T.DoubleSide}))
}
