import {bank,halfTurn,turnRadius as radius,type BankAngle} from '../sim/relief'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three/webgpu'
import type {Assets,Stone} from './assets'

export function random(seed:number){
  let x=seed|0
  return ()=>{x=(Math.imul(x,1664525)+1013904223)|0;return (x>>>0)/4294967296}
}

type V=[number,number,number]
type Tint=number|V
// Extruded, chipped stone courses. A continuous road coordinate drives the UVs,
// the bend and the transition between the approach and the stairs.
export class Surface{
  p:number[]=[]; c:number[]=[]; uv:number[]=[]; i:number[]=[]
  constructor(readonly stairs=false,readonly bend=0,readonly degrees:BankAngle=42){}
  vertex([x,y,z]:V,u:number,v:number,tint:Tint){
    const id=this.p.length/3
    if(this.stairs)y+=z*.1
    if(this.bend){
      const a=-z*this.bend/radius,R=radius*this.bend
      const roll=bank(this.bend,-z,this.degrees),c=Math.cos(roll),sn=Math.sin(roll)
      const u=x
      x=u*c-y*sn
      y=u*sn+y*c
      this.p.push(R-(R-x)*Math.cos(a),y,-(R-x)*Math.sin(a))
    }else this.p.push(x,y,z)
    this.uv.push(u,v)
    if(typeof tint==='number')this.c.push(tint,tint,tint);else this.c.push(...tint)
    return id
  }
  block(x:number,z:number,w:number,d:number,top:number,base:number,c:Tint,rnd:()=>number,bevel=.04,stone=true){
    const bx=w/2,bz=d/2,b=Math.min(bevel,bx*.29,bz*.27),f=()=>b*(.5+rnd()*2.2)
    const shape=[[-bx,-bz+f()],[-bx,bz-f()],[-bx+f(),bz],[bx-f(),bz],[bx,bz-f()],[bx,-bz+f()],[bx-f(),-bz],[-bx+f(),-bz]]
    const start=this.p.length/3,du=rnd(),dv=rnd()
    for(let ring=0;ring<3;ring++){
      for(let j=0;j<8;j++){
        const [xx,zz]=shape[j],py=ring===0?top:ring===1?top-b:base
        const px=x+xx*(ring===0?1-b/bx:1), pz=z+zz*(ring===0?1-b/bz:1)
        this.vertex([px,py,pz],du+(stone?px/3.5:pz/1.5),dv+(stone?pz/3.5:px/4)+.43*(py-top),ring===2?.22:c)
        const a=start+ring*8+j,n=start+ring*8+(j+1)%8
        if(!ring&&j>0&&j<7)this.i.push(start,a,n)
        if(ring)this.i.push(a-8,a,n-8,a,n,n-8)
      }
    }
  }
  mesh(mat:T.Material){
    const g=new T.BufferGeometry()
    for(const [k,v,size] of [['position',this.p,3],['uv',this.uv,2],['color',this.c,3]] as const)g.setAttribute(k,new T.Float32BufferAttribute(v,size))
    g.setIndex(this.i);g.computeVertexNormals()
    const out=new T.Mesh(g,mat);out.receiveShadow=true;return out
  }
}
function rope(points:V[],thickness:number,m:T.MeshStandardMaterial){
  const geom=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),Math.max(4,points.length*2),thickness,6)
  const c=new Float32Array(geom.attributes.position.count*3)
  for(let i=0;i<c.length;i+=3)c.set([1,.76,.44],i)
  geom.setAttribute('color',new T.BufferAttribute(c,3))
  const mesh=new T.Mesh(geom,m);mesh.receiveShadow=mesh.castShadow=true;return mesh
}
export function causeway(a:Assets,seed:number,kind:'flat'|'stairs'|'bridge'){
  const rnd=random(seed),group=new T.Group(),stairs=kind==='stairs',bridge=kind==='bridge'
  const bed=new Surface(stairs),pave=new Surface(stairs),trim=new Surface(stairs)
  const mat=(s:Stone)=>a.surface[s]
  if(bridge){
    for(let row=0;row<10;row++){
      const tone=.79+rnd()*.55
      pave.block(rnd()*.18-.09,-1.35+.3*row,6.37+rnd()*.34,.285,.015-rnd()*.03,-.21,[tone,tone*.85,tone*.71],rnd,.026,false)
    }
    for(const side of [-1,1]){
      const x=side*3.06
      for(const h of [.48,1.08,-.24]){
        group.add(rope([[x,h,-1.5],[x,h-.085,0],[x,h,1.5]],h<0?.125:.05,mat('wall')))
      }
      for(let i=0;i<4;i++){
        const z=-1.5+i*.75
        group.add(rope([[x,-.28,z],[x+.017,.5,z],[x,1.03,z]],.022,mat('wall')))
      }
      trim.block(x,-1.5,.205,.226,1.22+rnd()*.08,-.46,1,rnd,.027,false)
      for(let k=0;k<4;k++)trim.block(x,-1.5,.24,.25,.96+k*.048,.91+k*.048,[1.6,1.16,.52],rnd,.011,false)
    }
    // All ropes share a material and are in bridge-local coordinates.
    const ropes=mergeGeometries(group.children.map(o=>(o as T.Mesh).geometry))
    group.clear().add(new T.Mesh(ropes,mat('wall')))
    group.add(pave.mesh(mat('planks')),trim.mesh(mat('planks')))
    return group
  }
  bed.block(0,0,6.51,3.015,-.115,-1.35,[.38,.35,.3],rnd)
  const rows=stairs?6:3
  for(let row=0;row<rows;row++){
    const d=3/rows,z=-1.5+d*(row+.5),split=stairs?2:row===1?4:3
    let x=-2.69
    for(let j=1;j<=split;j++){
      const end=j===split?2.69:-2.69+5.38*j/split+(rnd()-.5)*.49
      const tone=1+rnd()*.4
      pave.block((x+end)/2,z,end-x-.013,d-.018,.008-rnd()*.019-(stairs?z*.1:0),-.27,[tone,tone*1.04,tone*1.03],rnd,.032)
      x=end
    }
    for(const side of [-1,1]){
      trim.block(side*3.01,z,.56,d-.014,.065-(stairs?z*.1:0),-.32,[.87,1.03,.82],rnd,.036)
      trim.block(side*2.71,z,.064,d,.029-(stairs?z*.1:0),-.19,[2.8,1.95,.68],rnd,.008)
    }
  }
  // Gilt diamond borders share the wall material and its existing draw call.
  if(!stairs)for(const side of [-1,1]){
    for(const z of [-1,0,1]){
      const x=side*3.01
      for(const [w,d,y,col] of [[.205,.39,.069,[2.72,1.64,.42]],[.142,.29,.072,[.12,.54,.49]],[.058,.136,.075,[3,2.1,.64]]] as const){
        const index=trim.p.length/3
        for(const [u,v] of [[-w,0],[0,d],[w,0],[0,-d]]){
          trim.vertex([x+u,y,z+v],.4+u*.36,.5+v*.36,[col[0],col[1],col[2]])
        }
        trim.i.push(index,index+1,index+2,index,index+2,index+3)
      }
    }
  }
  group.add(bed.mesh(mat('moss')),pave.mesh(mat('slate')),trim.mesh(mat('wall')))
  return group
}
// A continuous half-metre sweep avoids splits at the high edge of the road.
// The jade parapet, gilded edges and arrows share the same curved frame.
export function bankedCurve(a:Assets,dir:number,degrees:BankAngle){
  const deck=new Surface(false,dir,degrees),stone=new Surface(false,dir,degrees)
  const trim=new Surface(false,dir,degrees)
  const gold:V=[1.6,.73,.11],jade:V=[.05,.74,.57],dark:V=[.17,.54,.48]
  function band(g:Surface,x:number,y:number,u:number,v:number,tint:Tint){
    for(let d=-halfTurn;d<=halfTurn;d+=.5){
      const i=g.vertex([x,y,-d],(x+y)/3.5,-d/3.5,tint)
      g.vertex([u,v,-d],(u+v)/3.5,-d/3.5,tint)
      if(d>-halfTurn)g.i.push(i-2,i-1,i,i,i-1,i+1)
    }
  }
  band(deck,-2.72,0,2.72,0,[1.15,1.19,1.13])
  band(stone,3.26,-.86,-3.26,-.86,.34)
  for(const side of [-1,1]){
    const x=(width:number)=>side*width
    band(stone,x(2.71),0,x(3.26),0,dark)
    band(stone,x(3.26),0,x(3.26),-.86,.68)
    band(trim,x(2.69),.014,x(2.765),.014,gold)
    band(trim,x(3.27),-.16,x(3.27),-.07,jade)
    band(stone,x(3.13),0,x(3.13),.18,dark)
    band(stone,x(3.26),.18,x(3.26),0,dark)
    band(trim,x(3.13),.18,x(3.26),.18,gold)
    // Each chevron points along the racing line, including in mirrored turns.
    for(let d=-18;d<=18;d+=3)for(const step of [0,.48]){
      const z=-(d+step),m=x(2.94)
      for(const wing of [-.155,.155]){
        const i=trim.vertex([m,.035,z-.27],0,0,gold)
        trim.vertex([m+wing,.035,z+.03],1,0,gold)
        trim.vertex([m+wing,.035,z+.18],1,1,gold)
        trim.vertex([m,.035,z-.12],0,1,gold)
        trim.i.push(i,i+1,i+2,i,i+2,i+3)
      }
    }
  }
  const inlay=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,toneMapped:false})
  return new T.Group().add(deck.mesh(a.surface.slate),stone.mesh(a.surface.wall),trim.mesh(inlay))
}
// Irregular stratified escarpment with buttresses, shelves, eroded rim and moss top.
export function escarpment(a:Assets,seed:number,count=32,depth=1){
  const rnd=random(seed),g=new Surface()
  const cols=Array.from({length:count},(_,i)=>.85+.13*Math.cos(i*1.7)+.18*rnd())
  const levels=[[-1,1.12],[-.65,1.04],[-.61,.98],[-.46,1],[-.43,1.08],[-.2,1.01],[-.18,.92],[0,.94],[.03,.9],[.16,.9],[.25,.84],[.28,.88],[.43,.85],[.62,.76],[.65,.72],[.87,.76],[.94,.69],[1,.54],[1.04,.17],[1.04,.001]]
  for(let j=0;j<levels.length;j++){
    const [h,r]=levels[j]
    for(let i=0;i<=count;i++){
      const k=i%count,ang=k*2*Math.PI/count,rad=r*cols[k]*(1+.045*Math.sin(j+1.6*k)),px=Math.sin(ang)*rad,pz=Math.cos(ang)*rad
      // Extend the buried face of a cliff without raising the mossy rim
      // into the route. Use the same height for the stone texture.
      const height=(h<0?h*depth:h)*(1+.08*Math.sin(ang*3+seed))+.011*Math.cos(k*11+j)+.071*px
      const tone=(.47+.47*rnd())*(.73+.26*h)
      const idx=g.vertex([px,height,pz],i/7+px*.17,height*2.6+pz*.25,h>.89?[tone*.45,tone*1.35,tone*.49]:[tone*.82,tone*1.16,tone*1.15])
      if(i&&j)g.i.push(idx-count-2,idx-count-1,idx,idx-count-2,idx,idx-1)
    }
  }
  return g.mesh(seed===437?a.surface.soil:a.surface.cliff)
}
export function lamp(a:Assets){
  const g=new Surface(),rnd=random(778)
  for(const [w,h,b] of [[.85,.19,-.4],[.65,.32,.19],[.48,1.17,.32],[.56,1.24,1.17],[.66,1.39,1.24],[.79,1.46,1.39],[.84,1.56,1.46]])
    g.block(0,0,w,w,h,b,h===1.46||h===.32?[2.3,1.6,.54]:1.04,rnd)
  return g.mesh(a.surface.wall)
}

// A single course of exposed stones over the gorge. The narrow gilded inlay
// marks the limit of safe footing even with shadows disabled.
export function ledge(a:Assets,entry=1,exit=1){
  const g=new Surface(),rnd=random(32711)
  g.block(0,0,2.14,3,-.08,-1.2,[.58,.65,.64],rnd)
  for(let i=0;i<3;i++){
    const z=i-1
    g.block(0,z,2.31,.99,.003,-.31,[.9,1.12,1],rnd)
    for(const d of [-1,1]){
      g.block(d*1.03,z,.14,.98,.038,-.16,[3.2,1.76,.25],rnd,.018)
      g.block(d*.88,z,.04,.98,.024,-.12,[1.65,1.35,.42],rnd,.007)
    }
  }
  // Deform each stone and its inlay together; local -Z points down the track.
  if(entry!==1||exit!==1){
    for(let i=0;i<g.p.length;i+=3){
      const taper=entry+(exit-entry)*(.5-g.p[i+2]/3)
      g.p[i]*=1+(1-taper)*(3.29/1.155-1)
    }
  }
  return g.mesh(a.surface.slate)
}

// Stone channel flanking the waterfall. The lake opens out beyond its lip.
export function spillway(a:Assets){
  const g=new Surface(),rnd=random(193)
  for(const d of [-1,1]){
    g.block(d*3.48,0,.79,3,.18,-1.58,[.51,.85,.82],rnd)
    for(let i=0;i<3;i++){
      g.block(d*3.41,i-1,.72,.99,.29,-.32,[1.1,1.23,.86],rnd)
      g.block(d*3.12,i-1,.09,.99,.314,.11,[2.8,1.88,.34],rnd,.009)
    }
  }
  return g.mesh(a.surface.wall)
}
