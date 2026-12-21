import {loopSqueeze} from '../sim/narrow'
import * as T from 'three/webgpu'
import {Surface,random} from "./terrain"
import type {Assets} from "./assets"

// An open helix separates the entry and exit decks. The climb follows the
// existing staircase's 10% grade and eases to a horizontal tangent at each end.
export const loopLength=72
export const archStations=[13,36,59] as const
export const gorgeTail=48
const tau=2*Math.PI,radius=loopLength/tau
export function loopFrame(d:number){
  const u=Math.max(0,Math.min(1,d/loopLength))
  const a=u*tau,s=Math.sin(a),c=Math.cos(a),ease=u*u*(3-2*u)
  const angle=Math.atan2(s+.6*u*(1-u),c)
  const pitch=angle<0?angle+tau:angle
  return {x:12*ease,y:radius*(1-c)+7.2*ease,z:-radius*s,pitch}
}

// Lay out chipped blocks on a straight work surface, then bend each vertex
// using the exact same helix as the avatar, pickups and camera.
export function loopWidth(d:number){return 1-.615*loopSqueeze(d)}
type Tint=[number,number,number]
const gold:Tint=[2.6,1.52,.39],jade:Tint=[.09,.77,.59],deep:Tint=[.18,.51,.43]

function bend(g:Surface){
  for(let i=0;i<g.p.length;i+=3){
    const d=-g.p[i+2],h=g.p[i+1],f=loopFrame(d)
    g.p[i]=f.x+g.p[i]*loopWidth(d)
    g.p[i+1]=f.y+h*Math.cos(f.pitch)
    g.p[i+2]=f.z+h*Math.sin(f.pitch)
  }
}

export function solarLoop(assets?:Pick<Assets,'surface'>){
  const rnd=random(181),deck=new Surface(),stone=new Surface(),trim=new Surface()
  // Continuous dark mortar below the joints. Close the underside as the
  // approach and the return leg are visible through the ring.
  for(let j=0;j<=144;j++){
    const d=j/2,i=stone.p.length/3
    for(const [x,y] of [[-3.23,-.074],[3.23,-.074],[3.23,-.88],[-3.23,-.88]])
      stone.vertex([x,y,-d],(x+y)/3,d/3,.43)
    if(j)for(let k=0;k<4;k++){
      const a=i+k,b=i+(k+1)%4
      stone.i.push(a-4,b-4,a,a,b-4,b)
    }
  }
  for(let row=0;row<90;row++){
    const d=(row+.5)*.8,z=-d,n=loopWidth(d)<.62?2:3+row%2
    let x=-2.68
    for(let j=1;j<=n;j++){
      const end=j===n?2.68:-2.68+5.36*j/n+(rnd()-.5)*.68
      const t=1.02+.32*rnd()
      deck.block((x+end)/2,z,end-x-.015,.786,.009-rnd()*.012,-.19,[t,t*1.04,t*1.03],rnd,.026)
      x=end
    }
    for(const side of [-1,1]){
      const mid=side*2.99
      stone.block(mid,z,.62,.795,.069,-.46,deep,rnd,.023)
      stone.block(side*3.22,z,.23,.797,.145,-.93,[.71,.85,.67],rnd,.025)
      trim.block(side*2.715,z,.075,.8,.046,-.06,gold,rnd,.009)
      trim.block(side*3.22,z,.14,.785,.161,.095,row%5?jade:gold,rnd,.009)
      // Nested lozenges are raised above the bevel, never coplanar.
      for(const [w,l,h,col] of [[.174,.326,.081,gold],[.12,.238,.089,jade],[.046,.102,.097,gold]] as const){
        const index=trim.p.length/3
        for(const [a,b] of [[-w,0],[0,l],[w,0],[0,-l]])trim.vertex([mid+a,h,z+b],.5+a,.5+b,col)
        trim.i.push(index,index+1,index+2,index,index+2,index+3)
      }
    }
  }
  for(const g of [deck,stone,trim])bend(g)
  const wall=assets?.surface.wall??new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})
  const road=deck.mesh(assets?.surface.slate??wall)
  // Corbelled towers reach from below the water to the two vertical
  // tangents. The outside faces carry the weight, leaving the inside clear.
  for(const side of [-1,1]){
    const f=loopFrame(side<0?18:54)
    const z=f.z+side*2.15,x=f.x,top=f.y
    for(let j=0;j<20;j++){
      const h=(top+15)/20
      const w=j<3?5.4:j>16?3.6+(j-16)*.44:3.38
      stone.block(x,z,w,3.55,top-j*h,top-(j+1)*h-.02,[.7,.78,.62],rnd,.08)
      if(j%5===0){
        stone.block(x,z,w+.38,3.85,top-j*h+.1,top-j*h-.33,deep,rnd)
        trim.block(x,z,w+.43,3.9,top-j*h,top-j*h-.08,gold,rnd,.012)
      }
    }
    for(let j=0;j<5;j++){
      stone.block(x,z+side*.4,4.7-j*.6,3.4-j*.4,top+j*.55+.6,top+j*.55-.05,j%2?deep:.9,rnd)
    }
  }
  // Three concentric stone portals. Transform each voussoir in a rigid
  // tangent frame, so the arch keeps its radius above the narrowest slabs.
  for(const at of archStations){
    const f=loopFrame(at),cs=Math.cos(f.pitch),sn=Math.sin(f.pitch)
    function block(g:Surface,x:number,y:number,w:number,h:number,depth:number,tint:Tint|number,angle=0){
      const start=g.p.length
      g.block(0,0,w,depth,h/2,-h/2,tint,rnd,.027)
      for(let i=start;i<g.p.length;i+=3){
        const u=g.p[i],v=g.p[i+1],z=g.p[i+2]
        const rise=y+u*Math.sin(angle)+v*Math.cos(angle)
        g.p[i]=f.x+x+u*Math.cos(angle)-v*Math.sin(angle)
        g.p[i+1]=f.y+rise*cs-z*sn
        g.p[i+2]=f.z+rise*sn+z*cs
      }
    }
    block(stone,0,-.8,8.35,.86,1.91,.73)
    block(trim,0,-1.15,8.45,.12,1.99,gold)
    for(const side of [-1,1]){
      block(stone,side*3.35,-.19,1.55,.61,1.65,deep)
      block(trim,side*3.35,.12,1.62,.085,1.72,gold)
    }
    for(let i=-9;i<=9;i++){
      const a=i*Math.PI/19,x=-Math.sin(a),y=Math.cos(a)
      block(stone,x*3.35,3.98+y*3.35,.565,i===0?1.14:.81,1.05,i%2?1.2:.88,a)
      block(trim,x*3.05,3.98+y*3.05,.51,.077,1.11,gold,a)
      block(trim,x*3.51,3.98+y*3.51,.59,.14,1.12,deep,a)
      block(trim,x*3.31,3.98+y*3.31,.245,.245,1.13,i%3?jade:gold,a+Math.PI/4)
    }
  }
  road.add(stone.mesh(wall),trim.mesh(wall))
  return road
}
