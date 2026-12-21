import * as T from 'three/webgpu'
import {random} from './terrain'
import type {Batch} from './track'
import type {Sim} from '../sim'

function colored(points:number[],colors:number[],indices:number[]){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices);g.computeVertexNormals()
  return g
}

// Five-sided buttress roots with lichen on the upper ridges. Each strand
// emerges from the pillar and sinks into the adjoining bank.
export function buttress(){
  const p:number[]=[],c:number[]=[],ids:number[]=[],rand=random(843)
  for(let strand=0;strand<6;strand++){
    const angle=strand*2.4,h=2.8+rand()*2.2
    const base=p.length/3
    for(let i=0;i<=10;i++){
      const u=i/10,a=angle+u*1.72+.21*Math.sin(u*11+strand)
      const r=.29+.58*Math.sin(Math.PI*u*.83)+.9*u**6
      const y=h*(1-u)**1.64-.2*u**9
      const width=(.08+.105*Math.sin(Math.PI*u))*(strand%2?.59:1)
      for(let j=0;j<5;j++){
        const t=j*2*Math.PI/5,v=width*Math.cos(t),w=width*Math.sin(t)
        p.push((r+v)*Math.cos(a)-w*Math.sin(a),y+v*u,(r+v)*Math.sin(a)+w*Math.cos(a))
        c.push(...new T.Color(j===0&&i>4?0x799639:j===1?0x9a6f42:j===4?0x69412a:0x492c1c).toArray())
        const k=base+i*5+j,n=base+i*5+(j+1)%5
        if(i)ids.push(k-5,n-5,k,k,n-5,n)
      }
    }
  }
  return new T.Mesh(colored(p,c,ids),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
}

export function morpho(){
  const p:number[]=[],c:number[]=[],ids:number[]=[]
  // Two lobes with a dark margin, turquoise centre and pale tips.
  for(const rear of [false,true]){
    const start=p.length/3
    const outline=rear?[[0,0],[.7,-.15],[.78,.23],[.5,.65],[.23,.57],[0,.16]]:
      [[0,0],[.37,-.58],[.94,-.85],[1,-.38],[.81,.06],[.24,.15]]
    for(const scale of [1,.77]){
      for(const [x,z] of outline){
        p.push(.43+(x-.43)*scale,.09*x,z*scale)
        c.push(...new T.Color(scale===1?0x101833:x>.9?0xffefb8:rear?0x1571df:0x18fff2).toArray())
      }
    }
    for(let j=0;j<6;j++){
      const k=start+j,n=start+(j+1)%6
      ids.push(k,n,n+6,k,n+6,k+6)
      if(j>0&&j<5)ids.push(start+6,k+6,n+6)
    }
  }
  return new T.Mesh(colored(p,c,ids),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
}

const {smoothstep}=T.MathUtils
export function garden(sim:Sim,b:Pick<Batch,'put'>,time:number,low:boolean){
  const first=Math.floor((sim.s-6)/12)*12
  for(let i=first;i<sim.s+24;i+=12){
    const at=i+5,d=sim.s-at
    if(i<0||d>6||d< -18)continue
    const zone=sim.biome(at)
    const side=(i/12%2?1:-1)
    if(zone==='ridge'||zone==='cliff'){
      // Chips drop away from the parapet into the mist, always off the lane.
      for(let j=0;j<(low?3:6);j++){
        const t=(d+8-j*.65)/14
        if(t<=0||t>=1)continue
        const size=(.07+.024*(j%4))*Math.sin(Math.PI*t)
        const sign=zone==='ridge'?side:1
        b.put('debris',at+j*.22,sign*((zone==='ridge'?1.1:3.3)+2.5*t),.06+t*(1.3-8*t),j+t*8,size,size*.74,size*1.32,t*12)
      }
    }
    if(!['jungle','falls','temple','hill','grove','wild'].includes(zone))continue
    for(let j=0;j<(low?2:4);j++){
      const u=smoothstep(d-j*.65,-8,5)
      const phase=time*3.4+i+j*2
      const scale=(.15+j*.014)*smoothstep(d,-18,-11)*(1-smoothstep(d,2,6))
      if(!scale)continue
      const x=side*(3.46+.33*Math.sin(phase)+u*(j*.78-.55))
      const y=1.07+.18*Math.cos(phase)+.16*j+u*(1.9+.38*j)
      const flap=.49+.88*Math.sin(phase*8)
      for(const wing of [-1,1])b.put('morpho',at+.42*j+u*3,x,y,side*.6,scale,scale,scale,.41,wing===1?flap:Math.PI-flap)
    }
  }
}
