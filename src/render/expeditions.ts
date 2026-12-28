import {neckAt,neckStart,squeeze} from '../sim/narrow'
import type {Item} from '../sim'
import type {Transfer} from '../sim/transfer'
import * as T from 'three/webgpu'
import {sin,uv,vec2,vec3,texture,positionLocal} from 'three/tsl'
import type {Batch} from './track'
import {Fittings} from './crossings'
import {wind,type Assets} from './assets'
import {lagoon,mask,haze} from './light'
import {region,waterline} from '../sim/expedition'
import {RULES,type Sim} from '../sim'

const wood=0x9b542b, oak=0xde9749, brass=0xfebd50, dark=0x222029, steel=0x476879, pearl=0xfff3cf
const pi=Math.PI, lane=RULES.lane
type Layout=Pick<Batch,'put'|'slope'>
type Route=Pick<Sim,'items'|'biome'|'height'|'seed'>
function lava(a:Assets,front=false){
  const m=new T.MeshBasicNodeMaterial({side:T.DoubleSide,toneMapped:false})
  const p=uv().mul(vec2(9,3)),t=wind.mul(.082)
  const n=texture(a.surface.cliff.normalMap!,p.add(vec2(t,t))).r
  const n2=texture(a.surface.slate.normalMap!,p.mul(1.7).sub(vec2(t,t.mul(2)))).g
  const cracks=sin(p.y.mul(6).add(n.mul(7)).add(n2.mul(2)).add(wind)).mul(.5).add(.5)
  m.colorNode=vec3(.39,.012,.001).add(cracks.mul(vec3(.71,.16,.002))).add(cracks.smoothstep(.86,1).mul(vec3(.15,.55,.067)))
  if(front){
    // Break the advancing edge into low, moving tongues of lava.
    const swell=sin(uv().x.mul(70).add(wind.mul(3))).add(sin(uv().x.mul(21).sub(wind.mul(2))))
    m.positionNode=positionLocal.add(vec3(0,swell.mul(.019),swell.mul(.058)))
    return new T.Mesh(new T.PlaneGeometry(1,1,80,2),m)
  }
  return new T.Mesh(new T.PlaneGeometry(),m)
}
export function installExpeditions(b:Batch,d:Batch,a:Assets){
  const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const shine=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  const cart=new Fittings(),axle=new Fittings(),raft=new Fittings()
  cart.box([0,.36,0],[1.2,.22,1.56],dark)
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      cart.box([s*(.55+i*.046),.52+i*.174,0],[.105,.167,1.56+i*.05],i%2?steel:0x355261)
      cart.box([0,.52+i*.174,s*(.76+i*.031)],[1.16+i*.09,.165,.105],i%2?0x884023:wood)
    }
    cart.box([s*.7,1.17,0],[.16,.11,1.94],brass)
    cart.box([0,1.17,s*.89],[1.55,.11,.14],brass)
    cart.box([s*.48,.81,.95],[.105,.78,.062],dark)
    for(const h of [.56,.85,1.08])cart.box([s*.48,h,.99],[.066,.066,.05],brass)
    axle.rod([s*.52,0,0],[s*.73,0,0],.256,dark)
    axle.rod([s*.73,0,0],[s*.76,0,0],.212,steel)
    for(let n=0;n<3;n++)axle.rod([s*.77,0,0],[s*.77,.19*Math.cos(n*2*pi/3),.19*Math.sin(n*2*pi/3)],.025,brass)
    axle.rod([s*.76,0,0],[s*.81,0,0],.069,brass)
  }
  cart.box([0,.8,.972],[.44,.44,.07],brass,pi/4)
  cart.box([0,.8,1.015],[.29,.29,.035],dark,pi/4)
  cart.box([0,.8,1.04],[.15,.15,.035],0x57f9eb,pi/4)
  d.add('cart',cart.build(paint),1,true)
  d.add('axle',axle.build(paint),2,false)

  for(let n=-3;n<=3;n++){
    const x=n*.252,z=1.38-Math.abs(n)*.086
    raft.rod([x,.054,-z],[x,.054,z],.135,n%2?oak:wood)
    for(const end of [-1,1])raft.rod([x,.054,z*end],[x,.054,(z+.036)*end],.113,0xf5c777)
  }
  for(const s of [-1,1]){
    raft.rod([-.92,.21,.76*s],[.92,.21,.76*s],.078,wood)
    for(const x of [-.74,.74])for(let n=0;n<3;n++)raft.rod([x,.04,.76*s+n*.06],[x,.34,.76*s+n*.06],.043,0xf1dfae)
    raft.rod([s*.76,.16,-1.13],[s*.76,.54,-1.61],.15,oak,.082)
    raft.box([s*.76,.45,-1.55],[.23,.154,.21],0xb43516)
  }
  raft.box([0,.2,0],[.9,.05,1.25],0xc74a1c)
  for(const x of [-.39,.39])raft.box([x,.235,0],[.04,.015,1.24],brass)
  d.add('raft',raft.build(paint),1,true)

  const track=new Fittings(),junction=new Fittings(),frame=new Fittings()
  for(const x of [-lane,0,lane]){
    for(let k=0;k<4;k++)track.box([x,-.15,-1.125+k*.75],[1.78,.17,.22],wood)
    for(const s of [-1,1]){
      track.box([x+s*.614,-.044,0],[.105,.087,3.01],0x9fbccb)
      track.box([x+s*.61,-.3,0],[.19,.25,3],0x493235)
    }
  }
  for(const s of [-1,1]){
    for(const x of [-.614,.614])junction.rod([x,.01,2.86],[s*lane+x,.01,-2.86],.05,brass)
    frame.box([s*3.59,2.25,0],[.39,5.3,.51],wood)
    frame.rod([s*3.58,3.12,0],[s*2.03,4.92,0],.23,wood)
    for(const y of [.6,3.24,4.7])frame.box([s*3.59,y,0],[.44,.2,.56],brass)
  }
  frame.box([0,4.96,0],[8.8,.38,.54],wood)
  frame.box([0,4.61,0],[.42,.36,.37],brass)
  b.add('railway',track.build(paint),48,false)
  const single=new Fittings(),wall=new Fittings()
  for(let j=0;j<4;j++)single.box([0,-.15,-1.125+j*.75],[2.12,.17,.22],wood)
  for(const sign of [-1,1]){
    single.box([sign*.614,-.044,0],[.105,.087,3.01],0x9fbccb)
    single.box([sign*.61,-.3,0],[.19,.25,3],0x493235)
    single.box([sign*.99,-.015,0],[.095,.12,3],brass)
  }
  b.add('singleRail',single.build(paint),24,false)
  // Low masonry breakwaters bound the navigable channel, with gold caps.
  wall.box([0,-.47,0],[1.04,1.54,3],0x345759)
  for(let j=-1;j<=1;j++){
    wall.box([0,.31,j],[1.11,.22,.955],0x667772)
    for(const sign of [-1,1])wall.box([sign*.47,.431,j],[.094,.04,.94],brass)
  }
  wall.box([0,.57,0],[.45,.34,.45],0x1d4843)
  wall.box([0,.78,0],[.5,.09,.5],0xffcc48)
  b.add('breakwater',wall.build(paint),48,false)
  b.add('switch',junction.build(paint),10,false)
  b.add('timber',frame.build(paint),26,false)
  const beam=new Fittings(),barrier=new Fittings()
  beam.box([0,1.69,0],[8,.43,.48],wood)
  for(let i=-6;i<=6;i++)beam.box([i*.6,1.68,.251],[.22,.47,.03],0xffcc53,-.42)
  for(const s of [-1,1]){
    barrier.box([s*.61,.67,0],[.18,1.5,.4],wood)
    barrier.box([s*.61,1.41,0],[.23,.16,.41],brass)
    barrier.box([0,.72,.24],[1.57,.14,.12],0xf05122,s*.7)
    barrier.box([0,.72,.31],[1.54,.035,.02],pearl,s*.7)
  }
  d.add('lowBeam',beam.build(paint),4,false)
  d.add('barricade',barrier.build(paint),8,false)
  const gem=new Fittings()
  for(let n=0;n<5;n++){
    const x=(n-2)*.24,y=.52+(n*13%5)*.24
    gem.rod([x,0,0],[x*1.6,y,.19],.18,n%2?0x258fef:0x794add,.26)
    gem.rod([x*1.6,y,.19],[x*2,y+.68,.26],.26,n%2?0x72fff4:0xd9a5ff,.006)
  }
  b.add('seam',gem.build(shine),96,false)
  b.add('glimmer',haze(mask('disc'),0x409aff,.86),86,false,false)
  // Brass viaduct and quartz lintel at the mouth of the geode.
  const quay=new Fittings(),arch=new Fittings(),shard=new Fittings()
  for(let i=0;i<8;i++){
    quay.box([0,-.061,1.31-.375*i],[6.58,.18,.359],i%2?oak:wood)
  }
  for(const s of [-1,1]){
    quay.box([s*3.23,.12,0],[.155,.24,3],brass)
    for(const z of [-1.25,1.25]){
      quay.rod([s*3.34,-1.7,z],[s*3.34,.9,z],.17,dark)
      quay.rod([s*3.34,.7,z],[s*3.34,.84,z],.186,brass)
      quay.rod([s*3.34,.84,z],[s*3.34,1.02,z],.12,pearl,.024)
    }
    arch.box([s*3.76,2,0],[.56,5.3,.82],steel)
    arch.rod([s*3.76,3.8,0],[s*2.7,5.58,0],.36,brass)
    for(const h of [.48,1.37,3.54,4.14])arch.box([s*3.76,h,0],[.67,.2,.96],brass)
    for(let i=0;i<4;i++){
      const x=s*(.39+i*.65)
      arch.rod([x,5.85,-.13],[x*1.22,5.07-i*.07,.32],.32,i%2?0x99deff:0x7056aa,.02)
    }
  }
  arch.box([0,5.7,0],[6.62,.49,.79],dark)
  arch.box([0,5.76,.46],[6.82,.108,.13],brass)
  arch.box([0,5.43,.57],[.9,.9,.29],brass,pi/4)
  arch.box([0,5.43,.77],[.68,.68,.18],0x18e8f7,pi/4)
  shard.rod([0,-.54,0],[0,.12,0],.016,0x24cce2,.295)
  shard.rod([0,.12,0],[0,.54,0],.295,0xb7ffff,.013)
  for(const s of [-1,1])shard.rod([0,-.48,0],[s*.18,.12,.19],.021,0xdfffff,.038)
  for(let i=0;i<4;i++){
    const a=pi*.5*i
    shard.rod([.48*Math.sin(a),.68*Math.cos(a),0],[.48*Math.cos(a),-.68*Math.sin(a),0],.026,0xffcb50)
  }
  b.add('quay',quay.build(paint),8,false)
  b.add('gallery',arch.build(paint),6,false)
  d.add('shard',shard.build(shine),4,false)
  d.add('glint',haze(mask('disc'),0x40faff,.88),24,false,false)
  const key=new Fittings()
  for(let i=0;i<10;i++){
    const u=i*pi/5,v=u+pi/5
    key.rod([.25*Math.cos(u),.28+.25*Math.sin(u),0],[.25*Math.cos(v),.28+.25*Math.sin(v),0],.057,0xffdc57)
  }
  key.box([0,-.24,0],[.104,.61,.09],0xffe576)
  for(const y of [-.48,-.29])key.box([.092,y,0],[.22,.089,.095],0xffb12c)
  d.add('sunKey',key.build(shine),2,false)
  const heap=new Fittings()
  for(let i=0;i<24;i++){
    const x=Math.sin(4*i)*.94,z=Math.cos(5*i)*.8
    heap.rod([x,0,z],[x,.24+(i*7%11)*.043,z],.24,i%2?0xffbe28:0xd0770e)
  }
  d.add('hoard',heap.build(paint),12,false)
  const stone=new Fittings()
  stone.box([0,-.52,0],[6.3,1,2.96],0x392937)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    stone.box([i*2.14,-.143,j],[2.07,.3,.945],(i+j)%2?0x635059:0x514450)
  }
  for(const side of [-1,1])stone.box([side*3.12,.021,0],[.083,.062,2.99],0xff681e)
  const basalt=stone.build(paint)
  d.add('basalt',basalt,44,false)
  for(const [name,dir] of [['lavaIn',1],['lavaOut',-1]] as const){
    const g=basalt.geometry.clone(),pos=g.attributes.position
    for(let i=0;i<pos.count;i++)pos.setX(i,pos.getX(i)*(1-.63*(.5-dir*pos.getZ(i)/3)))
    g.computeVertexNormals()
    d.add(name,new T.Mesh(g,paint),8,false)
  }
  b.add('magma',lava(a),44,false,false)
  b.add('fissure',haze(mask('disc'),0xff4205,1.15),40,false,false)
  d.add('emberRock',new T.Mesh(new T.DodecahedronGeometry(.72),new T.MeshStandardMaterial({color:0x42242a,roughness:.89,emissive:0x651001,flatShading:true})),10,true)
  const cracks=new Fittings()
  for(let i=0;i<8;i++){
    const u=i*pi/4
    cracks.rod([.68*Math.cos(u),0,.68*Math.sin(u)],[.38*Math.cos(u+.54),.54,.38*Math.sin(u+.54)],.048,0xff7a13)
    cracks.rod([.68*Math.cos(u),0,.68*Math.sin(u)],[.28*Math.cos(u-.5),-.62,.28*Math.sin(u-.5)],.04,0xff4013)
  }
  d.add('fireVein',cracks.build(shine),10,false)
  d.add('ash',new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({color:0x88251b,map:mask('disc'),transparent:true,depthWrite:false,opacity:.83})),60,false,false)
  d.add('spark',new T.Mesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xff9a27,toneMapped:false})),96,false)
  d.add('surge',lava(a,true),2,false,false)
  b.add('fastWater',lagoon(a,true),48,false,false)
  const jump=new Fittings()
  for(let k=0;k<6;k++)jump.box([0,.04+k*.105,1.25-k*.5],[6.5,.16,.49],k%2?wood:oak)
  for(let n=-1;n<=1;n++)for(const s of [-1,1])jump.rod([n*lane+s*.45,.45,.26],[n*lane,.63,-.74],.07,0xffdd3e)
  b.add('launch',jump.build(paint),6,false)
}

export function terrainSegment(sim:Route,b:Layout,s:number,gap:boolean,neck?:Item){
  const area=region(sim.biome(s))
  if(area==='mine'){
    if(!gap){
      if(neck)b.put('singleRail',s,neck.neck!*lane)
      else b.put('railway',s)
    }
    return true
  }
  if(neck&&(area==='rapids'||sim.biome(s)==='lake')){
    const depth=s-1.5-neckStart(neck.s)
    const y0=sim.height(s-1.5),y1=sim.height(s+1.5)
    for(const sign of [-1,1]){
      const edge=(z:number)=>sign*4.05+(neck.neck!*lane-sign*2.08)*squeeze(z)
      const x0=edge(depth),x1=edge(depth+3)
      b.put('breakwater',s,(x0+x1)/2,(y0+y1)/2-sim.height(s))
      b.slope('breakwater',(y1-y0)/3,(x1-x0)/3)
    }
  }
  if(area==='rapids'){
    const phase=(s%48+48)%48
    b.put('fastWater',s,0,waterline(phase),0,11,3,1,-pi/2)
    if(phase===31.5){
      const edge=s+1.5
      b.put('fastWater',edge,0,waterline(33)+1.2,0,11,2.44,1)
      b.put('fall',edge,0,waterline(33)+1.22,pi,15,4.4,.4)
      b.put('mist',edge-.2,0,waterline(32.8),0,10,1.3,1)
      b.put('whitewater',edge+1.5,0,waterline(34.5)+.055,0,12,4.7,1,-pi/2)
      b.put('mist',edge+1,0,waterline(34)+.25,0,11,2.6,1)
    }
    return true
  }
  return area==='volcano'
}

export function landscape(sim:Route,b:Layout,s:number,low:boolean,firstVisible:boolean){
  const kind=sim.biome(s),area=region(kind),phase=(s%48+48)%48
  const next=region(sim.biome(s+6))
  const previous=region(sim.biome(s-6.1))
  if(!area&&(next==='mine'||next==='rapids')){
    b.put('quay',s+4.5)
    for(const sign of [-1,1]){
      if(next==='mine'){
        b.put('seam',s+4,sign*4.12,-.04,sign*.15,1.17)
        b.put('glimmer',s+4,sign*4.12,1,0,4,4)
      }else b.put('mist',s+6,sign*4,.3,0,6,2)
    }
  }
  if(!area&&(previous==='mine'||previous==='rapids')){
    b.put('quay',s-4.5)
  }
  // Keep the entire hall visible before the key is collected. Only the
  // treasure itself appears on unlocking it, so walls never pop into view.
  const approach=sim.biome(s-phase-1)
  const second=kind===approach
  const hall=kind==='vault'||(!area&&(approach==='crystal'||approach==='torrent'||approach==='eruption'))
  if(!area&&!hall)return false
  if(area==='mine'){
    if(!second&&phase===6)b.put('gallery',s-5)
    if(second&&phase===18)b.put('gallery',s,0,0,0,1.08,1.23,1.08)
    if(kind==='crystal'){
      b.put('seam',s+2,0,8.35,.2,1.78,1.5,1.82,0,pi)
      b.put('glimmer',s+2,0,5.8,0,7,5)
    }
    b.put('timber',s-4)
    if(!low)b.put('timber',s+2)
    b.put('rock',s,0,10,.18,12,4.6,13)
    b.put('river',s,0,-6,0,31,12,1,-pi/2)
    if(sim.items.some(o=>o.s>=s-6&&o.s<s+6&&(o.kind==='pillar'||o.kind==='rock')))b.put('switch',s-9)
    b.put('glimmer',s-4,0,4.45,0,2.4,2.4)
  }
  if(area==='volcano')b.put('magma',s,0,-1.62,0,66,12.02,1,-pi/2)
  if(area==='rapids'&&phase===30)b.put('launch',s+1.5,0,waterline(31.5))
  if(hall){
    if(phase===6||phase===42)b.put('gate',s)
    if(approach==='torrent'){
      // A single basin under the banked turn. Four tangent rectangles
      // left wedges of sky on the outside and overlapped on the inside.
      if(phase===6||firstVisible)b.put('river',s-phase+24,0,-6,0,78,78,1,-pi/2)
    }
    else if(approach==='eruption')b.put('magma',s,0,-4,0,62,12.02,1,-pi/2)
    else b.put('rock',s,0,13,.4,14,5,14)
  }
  for(const sign of [-1,1]){
    if(area==='mine'){
      b.put('rock',s,sign*10.4,-1,sign*.15,5,10,10)
      b.put('bank',s,sign*6.86,-3,sign*.18,2,4,8)
      if(kind==='crystal'){
        b.put('seam',s,sign*5.64,-.91,-sign*.69,1.74,2.52,1.85,0,sign*.19)
        b.put('glimmer',s,sign*4.72,2.45,0,8,7)
        b.put('seam',s-3,sign*4.94,6.6,sign*.48,1.38,1.45,1.7,0,pi)
      }
      for(const z of [-3,3]){
        const size=(kind==='crystal'?1:.45)+.21*Math.cos(s+z*sign)
        b.put('seam',s+z,sign*4.55,.02,-sign*.4,size,1.35*size,size)
        b.put('glimmer',s+z-.3,sign*4.32,.93,0,5,4)
      }
    }else if(area==='volcano'){
      const h=12+7*Math.sin(s*sign*.46)
      b.put('rock',s,sign*17,-4,sign*.27,8,h+4,10)
      b.put('rock',s+2,sign*7,-4,0,2.5,h*.38,3)
      b.put('magma',s,sign*9,h*.25,-sign*1.36,2,h*.85+5,1,-.15)
      b.put('fissure',s,sign*6,.3,0,14,12)
      if(kind==='eruption'&&second)b.put('fissure',s+4,sign*8,6,0,14,15)
      if(phase===(second?30:18)&&sign===(kind==='eruption'?1:-1)){
        b.put('rock',s,sign*16,-3,sign*.15,9,h*.7+2,9)
        b.put('temple',s,sign*16,h*.64-3,-sign*.78,.37)
      }
    }else if(area==='rapids'){
      // Four reaches: forest, carved banks, a gorge and a flooded colonnade.
      const reach=(kind==='torrent'?2:0)+(second?1:0)
      b.put('bank',s,sign*8.15,-3,0,4.1,4,8.5)
      b.put('rock',s,sign*18,-6,.24,10,(reach===2?27:15)+4*Math.sin(s*.42),12)
      if(reach<2){
        b.put('palmLOD',s+1,sign*7,.04,sign*.75,1.23)
        for(let j=0;j<3;j++)b.put('plantLOD',s-4+j*3,sign*5.49,-.13,sign*j,1.33)
        if(reach===1&&phase===18)b.put('idol',s,sign*6.72,-.34,-sign*1.17,1.62)
      }else if(reach===2){
        b.put('rock',s,sign*11.8,-2,sign*.12,5.3,18,8)
        b.put('vine',s,sign*6.3,8.5,.4*sign,1.55)
      }else{
        b.put('pillar',s,sign*5.54,-1,sign*.09,.95,1.45,.95)
        b.put('vine',s,sign*5.32,6.6,sign*.42,1.27)
        if(phase===6)b.put('temple',s,sign*15,6,-sign*1.4,.51)
      }
      if(phase===(sign>0?[18,42,6,30]:[30,6,42,18])[reach]){
        b.put('fall',s,sign*7.68,4,-sign*1.38,8,19,1,-.17)
        b.put('mist',s,sign*5,.43,-sign*.62,8,6,1)
      }
    }else{
      // Keep the treasure and the columns upright on stone balconies,
      // outside the space swept by the banked deck.
      b.put('pier',s+1.2,sign*5.42,.49,0,.37,1,2.1)
      b.put('pillar',s+3,sign*5.42,-.16,sign*.14,1.09)
      if(approach==='torrent'){
        b.put('fall',s,sign*8,1,-sign*1.35,8,17,1,-.12)
        b.put('mist',s,sign*6,-1,0,9,6)
      }else if(approach==='eruption')b.put('fissure',s,sign*6,1,0,11,11)
      else{
        if(approach==='crystal')b.put('seam',s-3,sign*5.2,-1,-sign*.32,1.74,2.52,1.85)
        else b.put('idol',s-2,sign*5.6,-.42,-sign*1.32,1.34)
        b.put('glimmer',s,sign*4,1,0,6,6)
      }
    }
  }
  return true
}

export function animatedTerrain(sim:Sim,b:Batch,t:number,range:number,menu:boolean,fx:boolean,vehicle:Transfer){
  const area=sim.zone
  if(vehicle){
    const {at,x,y,onboard,kind}=vehicle
    const roll=-sim.lean*.12*onboard
    if(kind==='mine'){
      b.put('cart',at,x,y,0,1,1,1,0,roll)
      for(const z of [-.54,.54])b.put('axle',at+z,x,y+.256,0,1,1,1,-at/.256,roll)
    }else{
      const a=sim.s%48
      const angle=(a>=30&&a<35?.15:Math.atan((sim.height(at+1)-sim.height(at-1))*.35))*onboard
      b.put('raft',at,x,y,sim.lean*.25*onboard,1,1,1,angle,roll+.046*Math.sin(t*6))
    }
  }
  for(let i=Math.floor((sim.s-9)/3)*3;i<sim.s+range+3;i+=3){
    const s=i+1.5
    if(region(sim.biome(s))!=='volcano')continue
    const hole=sim.items.some(o=>o.s===s&&o.kind==='gap')
    const age=hole?(sim.s-s)/sim.speed+1.24:(sim.s-s-1.67)/sim.speed
    if(age<.64){
      const f=Math.max(0,age)
      const neck=neckAt(sim.items,s)
      if(neck){
        const depth=i-neckStart(neck.s),x=neck.neck!*lane
        const x0=x*squeeze(depth),x1=x*squeeze(depth+3)
        const id=depth===0?'lavaIn':depth===12?'lavaOut':'basalt'
        b.put(id,s,(x0+x1)/2,-6*f*f,0,id==='basalt'?.37:1,1,1,f*1.23,f*Math.sin(i)*1.6)
        if(x0!==x1)b.slope(id,0,(x1-x0)/3)
      }else b.put('basalt',s,0,-6*f*f,0,1,1,1,f*1.23,f*Math.sin(i)*1.6)
    }
  }
  if(sim.vault>=0&&sim.s<sim.vault+56){
    for(let i=6;i<48;i+=12){
      const f=T.MathUtils.smoothstep(sim.s-sim.vault,-3+i*.085,1+i*.085)
      if(!f)continue
      for(const sign of [-1,1]){
        b.put('hoard',sim.vault+i,sign*5.3,0,0,1,f,1)
        if(fx)b.put('ember',sim.vault+i,sign*5.3,1,0,8*f,8*f)
      }
    }
  }
  if(fx&&area==='mine'&&!menu){
    const dist=vehicle?.d??0
    const light=Math.max(0,Math.min(1,(dist-35)/17,(vehicle!.length-dist)/10))
    if(light)for(let i=0;i<20;i++){
      const f=(t*.35+i*.3819)%1
      const x=(i%2?1:-1)*(2.94+.72*Math.sin(t+i*4))
      const size=.44*light*Math.sin(f*pi)
      b.put('glint',sim.s+1+(i*7.33+45-sim.s%26)%26,x,.36+4.54*f,0,size,size)
    }
  }
  if(area==='volcano'&&!menu){
    const portrait=Math.min(1,Math.max(0,(1.22-innerWidth/innerHeight)*1.82))
    const z=4.14+1.59*portrait-(sim.biome(sim.s)==='eruption'?.39:0)+.1*Math.sin(t*4.4)
    const edge=sim.biome(sim.s)==='volcano'?sim.section:96-sim.section
    const rise=Math.min(1,edge/9)
    if(!sim.dead)b.put('surge',sim.s-z,0,.1+.052*Math.sin(t*3)-1.4*(1-rise)**2,0,14,3.8,1,-1.36)
    if(fx)for(let j=0;j<42;j++){
      const sign=j%2?1:-1,f=(t*.55+j*.33)%1
      const x=sign*(3.74+1.6*Math.cos(j*.8)+f)
      const s=sim.s-3+(j*11.87+51-sim.s%38)%38
      b.put('spark',s,x,-.54+9*f-4.8*f*f,0,.033,.12,.034)
      if(j<20)b.put('ash',s,sign*(6+f*3),-1+10*f,0,9*f+4,6*f+5,1,0,j+t*.1)
    }
  }
}

export function specialObject(sim:Sim,d:Batch,o:Sim['items'][number],time:number,fx:boolean){
  const zone=region(sim.biome(o.s))
  if(o.shard){
    const y=o.y+.22+.07*Math.sin(time*4)
    d.put('shard',o.s,o.x,y,.65*Math.sin(time*2.6))
    if(fx)d.put('glint',o.s+.1,o.x,y,0,2.45,2.45)
    return true
  }
  if(o.key){
    d.put('sunKey',o.s,o.x,1.22,.55*Math.sin(time*4),1,1,1,0,.44)
    if(fx)d.put('glow_coin',o.s+.01,o.x,1.29,0,2.64,2.64)
    return true
  }
  if(!zone)return false
  if(o.kind==='branch'&&zone==='mine'){
    d.put('lowBeam',o.s)
    return true
  }
  if(o.kind==='rock'||o.kind==='pillar'){
    if(zone==='mine')d.put('barricade',o.s,o.x)
    if(zone==='volcano'){
      for(const id of ['emberRock','fireVein'])d.put(id,o.s,o.x,o.y+.64,o.id,1,1,1,o.y*.23)
      if(fx){
        d.put('aura',o.s,o.x,o.y+.71,0,3.75,3.75)
        if(o.y>.15)d.put('fire',o.s,o.x,o.y+1.47,0,2.56,4.55)
        d.put('ember',o.s,o.x,.13,0,3.35,3.35,1,-pi/2)
      }
      d.put('ripples',o.s,o.x,.09,0,2.52,2.52,1,-pi/2)
    }
    return true
  }
  if(o.kind==='log'&&zone==='rapids'){
    d.put('item_log',o.s,0,waterline(o.s%48)+.035*Math.sin(time*5),.03*Math.sin(time*2))
    return true
  }
  return false
}
