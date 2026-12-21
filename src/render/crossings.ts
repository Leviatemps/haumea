import {deflection} from './response'
import * as T from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RULES,type Sim} from '../sim'
import {handHeight,vineRadius,bridgeBreak,spanEnd,latch,suspension,vinePivot} from '../sim/crossing'
import type {Batch} from './track'
import type {Assets} from './assets'

const V=T.Vector3,pi=Math.PI,lane=RULES.lane
type Point=[number,number,number]

// Bake painted fittings into a single geometry per assembly. All spans share
// these meshes and the same two materials, even across restarts.
export class Fittings {
  private parts:T.BufferGeometry[]=[]
  private add(geo:T.BufferGeometry,hex:number){
    const c=new T.Color(hex),rgb=[]
    for(let i=0;i<geo.attributes.position.count;i++)rgb.push(c.r,c.g,c.b)
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    this.parts.push(geo)
  }
  box(pos:Point,size:Point,color:number,roll=0){
    this.add(new T.BoxGeometry(...size).rotateZ(roll).translate(...pos),color)
  }
  rod(a:Point,b:Point,r:number,color:number,r2=r){
    const u=new V(...a),v=new V(...b),dir=v.clone().sub(u)
    const geo=new T.CylinderGeometry(r2,r,dir.length(),8)
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),dir.normalize()))
    this.add(geo.translate(...u.lerp(v,.5).toArray()),color)
  }
  cord(points:Point[],r:number,color:number){
    const curve=new T.CatmullRomCurve3(points.map(p=>new V(...p)))
    this.add(new T.TubeGeometry(curve,points.length*3,r,6,false),color)
  }
  build(mat:T.Material){
    const merged=mergeGeometries(this.parts)
    return new T.Mesh(merged,mat)
  }
}
const gold=0xffbb4e,brass=0xb7641d,bark=0x5b301f,rope=0xce975a,jade=0x0d8575,ink=0x362624
function grip(g:Fittings,y:number){
  g.rod([-.46,y,0],[.46,y,0],.052,ink)
  for(const d of [-1,1]){
    g.rod([d*.39,y,0],[d*.47,y,0],.083,gold)
    g.rod([0,y+.29,0],[d*.33,y,0],.027,brass)
  }
  g.rod([0,y,0],[0,y+.4,0],.043,gold)
}
export function installCrossings(b:Batch,d:Batch,a:Assets){
  const mat=new T.MeshLambertMaterial({vertexColors:true})
  const plank=new Fittings()
  plank.box([0,-.093,0],[2.46,.185,.463],0xffdaae)
  for(const sign of [-1,1]){
    plank.box([sign*.96,.005,0],[.085,.019,.448],0xffc749)
    plank.box([sign*1.14,.015,0],[.077,.046,.084],0x725743)
  }
  d.add('board',plank.build(a.surface.planks),154,false)
  const rails=new Fittings()
  for(const sign of [-1,1]){
    const x=sign*1.23
    for(let j=0;j<=25;j++){
      const z=36-j*3
      rails.rod([x,-.4,z],[x,1.04,z],.085,bark)
      rails.rod([x,.81,z],[x,1.08,z],.097,j<11||j>13?rope:0xe94321)
      if(j===25)break
      for(const h of [-.21,.95])rails.cord([[x,h,z],[x,h-.13,z-1.5],[x,h,z-3]],h<0?.069:.042,rope)
      if(j>=11&&j<=13)rails.box([x,.57,z],[.06,.5,.24],0xff5726)
    }
  }
  b.add('rail',rails.build(mat),2,false)

  const cable=new Fittings(),line:Point[]=[]
  for(let p=12;p<=90;p+=3)line.push([0,suspension('zip',p)+handHeight+.41,48-p])
  cable.cord(line,.031,ink)
  cable.cord(line.map(([x,y,z])=>[x,y+.074,z] as Point),.017,rope)
  d.add('wire',cable.build(mat),2,false)
  for(const p of [12,90]){
    const cable=new Fittings()
    const h=suspension('zip',p)+handHeight+.41,z=48-p
    for(const sign of [-1,1]){
      const x=sign*1.17
      cable.rod([x,-1.2,z],[x,h+.55,z],.14,bark,.105)
      for(const r of [.22,h-.61,h+.24])cable.rod([x,r,z],[x,r+.22,z],.16,gold)
      cable.rod([x,h-.95,z],[x*.36,h,z],.078,rope)
      cable.box([x,h-.48,z],[.34,1.12,.15],jade)
      cable.box([x,h-.53,z+.082],[.22,.22,.025],gold,pi/4)
    }
    cable.box([0,h,z],[3.32,.19,.28],brass)
    cable.box([0,h+.14,z],[3.14,.075,.36],gold)
    cable.box([0,h+.27,z],[.58,.58,.25],jade,pi/4)
    cable.box([0,h+.27,z+.14],[.32,.32,.053],gold,pi/4)
    d.add('tower'+p,cable.build(mat),2,false)
  }
  const cart=new Fittings()
  grip(cart,0)
  cart.rod([-.12,.41,0],[.12,.41,0],.16,brass)
  cart.box([0,.42,0],[.32,.19,.44],gold)
  d.add('trolley',cart.build(mat),2,false)

  const cliff=new Fittings()
  cliff.box([0,-10,0],[6.36,18.36,3.8],0x765844)
  for(const x of [-2.84,-1.45,0,1.45,2.84]){
    cliff.box([x,-10,.14],[.84,18.98,4.52],0x789565)
    for(const y of [-1.4,-5.7,-9.6])cliff.box([x,y,.17],[1.04,.46,4.68],0x8c7555)
  }
  b.add('buttress',cliff.build(a.surface.wall),4,false)
  const arch=new Fittings()
  for(const side of [-1,1]){
    arch.rod([side*6.8,-13,0],[side*6.25,vinePivot-4.32,0],1.27,bark,.67)
    arch.rod([side*6.25,vinePivot-4.64,0],[side*4,vinePivot-.46,0],.71,bark,.51)
    arch.rod([side*4,vinePivot-.46,0],[0,vinePivot,0],.53,bark,.32)
    arch.rod([side*5,vinePivot-2.32,0],[side*8.6,vinePivot+1.68,1.5],.53,bark,.14)
    arch.cord([[side*6,vinePivot-5.32,0],[side*5.7,vinePivot-2.32,.5],[side*4,vinePivot-.02,.28],[0,vinePivot+.19,.2]],.14,0x43732e)
    for(let j=0;j<3;j++)arch.rod([side*(.06+j*.21),vinePivot-.5,0],[side*(.06+j*.21),vinePivot+.54,0],.108,rope)
  }
  b.add('bough',arch.build(mat),2,false)
  const vine=new Fittings()
  vine.rod([0,0,0],[0,.23-vineRadius,0],.078,0x506423,.054)
  const twist:Point[]=[]
  for(let n=0;n<(vineRadius-.23)/.205;n++)twist.push([.078*Math.sin(n),-.205*n,.078*Math.cos(n)])
  vine.cord(twist,.026,0x92752e)
  for(let n=0;n<(vineRadius-1)/.77;n++){
    const y=-n*.77-.39,side=n%2?1:-1
    vine.rod([0,y,0],[0,y-.12,0],.093,0x80952e)
    const hue=n%3?0x579d28:0xd9d84a
    vine.rod([0,y,0],[side*.14,y-.12,.06],.025,hue,.108)
    vine.rod([side*.14,y-.12,.06],[side*.28,y-.29,.12],.108,hue,.002)
  }
  grip(vine,-vineRadius)
  d.add('swingRope',vine.build(mat),2,false)
}

export function crossingScenery(b:Pick<Batch,'put'>,start:number,fork:boolean){
  b.put('buttress',start+(fork?10:31))
  b.put('buttress',start+(fork?89:68))
  for(const side of [-1,1]){
    b.put('bank',start+(fork?90:69),side*2.7,-9.6,.24*side,3.1,7.3,4.6)
    b.put('plantLOD',start+(fork?87.1:66.1),side*2.94,-.66,side*1.1,1.08)
    b.put('vine',start+(fork?86.65:65.65),side*1.6,-.13,side*.4,.65)
  }
  if(fork){
    b.put('rail',start+48,-lane)
  }else{
    b.put('bough',start+48)
    for(const side of [-1,1]){
      b.put('treeLOD',start+48,side*7.7,vinePivot-6,0,1.45)
      for(let j=0;j<3;j++)b.put('vine',start+48+j*.16,side*(3.25+j*1.2),vinePivot-.82,.4*side,1.22)
    }
  }
}

export function movingCrossings(sim:Sim,b:Batch,far:number,load=0){
  const range=far
  for(let start=Math.floor((sim.s-102)/48)*48;start<=sim.s+range;start+=48){
    const kind=sim.biome(start),p=sim.s-start
    if(p>102||sim.biome(start-1)===kind)continue
    if(kind==='fork'){
      // Keep posts out of the follow camera once the runner clears them.
      if(p<91)b.put('wire',start+48,lane)
      if(p<13)b.put('tower12',start+48,lane)
      if(p<91)b.put('tower90',start+48,lane)
      // Start the central break ahead of the runner. Every other board
      // breaks away only after both feet have cleared it.
      for(let n=0;n<150;n++){
        const at=12.25+n*.5
        if(at-p>range||at-p< -9)continue
        const weak=Math.abs(at-bridgeBreak)<1.5
        const age=sim.path==='zip'?-1:weak?(p-13-(at-bridgeBreak+1.5)*1.5)/sim.speed:(p-at-.45)/sim.speed
        const t=Math.max(0,age)
        if(t>1.15)continue
        const spin=n%2?1:-1
        const tilt=weak&&age<0?.092*spin:0
        b.put('board',start+at,-lane+t*spin*.61,deflection(at-p,load)-t*(3.1+9*t),spin*(.023+t*.37),1,1,1,spin*t*4.2,tilt+spin*t*2)
      }
      const pos=sim.path==='zip'&&sim.grabbed?Math.min(spanEnd('zip'),Math.max(latch('zip'),p)):latch('zip')
      if(p<87)b.put('trolley',start+pos,lane,suspension('zip',pos)+handHeight)
    }else if(kind==='swing'){
      const at=Math.min(spanEnd('vine'),Math.max(latch('vine'),p))
      const angle=Math.asin((at-48)/vineRadius)
      b.put('swingRope',start+48,0,vinePivot,0,1,1,1,angle)
    }
  }
}
