import {squeeze} from '../sim/narrow'
import * as T from 'three/webgpu'
import type {Item,Sim} from '../sim'
import {boardAge,breaks,downhillEnd,pathHeight,sideOffset,splitEnd,type Path} from '../sim/divide'
import type {Assets} from './assets'
import type {Batch,Track} from './track'
import {Fittings} from './crossings'
import {random} from './terrain'

const brass=0xe7a542,gold=0xffdb79,cedar=0x6a3620,hemp=0xd5ac70,iron=0x344040
const jade=0x1aa994,fire=0xf4582c,pi=Math.PI
type Route=Pick<Sim,'divideStart'|'height'|'seed'>
type Draw=Pick<Batch,'put'|'slope'>

// Preassemble the carved stones, fittings and moving components once.
// All repeated elements use instancing, including the individual falling boards.
export function installDivide(fixed:Batch,moving:Batch,assets:Assets){
  const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.7,metalness:.18})
  const plank=new Fittings()
  plank.box([0,-.116,0],[6.38,.222,.7],0xffdaba)
  for(const k of [-1,1]){
    plank.box([k*2.83,.009,0],[.12,.025,.69],0x41e0c3)
    plank.box([k*3,.025,0],[.1,.04,.14],0x705543)
  }
  moving.add('spanBoard',plank.build(assets.surface.planks),128,false)
  const railing=new Fittings()
  for(const side of [-1,1]){
    const x=side*3.13
    railing.rod([x,-.4,1.5],[x,1.16,1.5],.1,cedar)
    railing.rod([x,.92,1.5],[x,1.15,1.5],.115,brass)
    for(const y of [1,-.23])railing.cord([[x,y,1.5],[x,y-.095,0],[x,y,-1.5]],.056,hemp)
  }
  fixed.add('spanRail',railing.build(paint),32,false)
  const trim=new Fittings()
  for(const sign of [-1,1]){
    trim.box([sign*1.14,.055,0],[.09,.1,3],gold)
    trim.box([sign*1.14,.2,0],[.11,.25,.13],brass)
  }
  fixed.add('narrowRail',trim.build(paint),5,false)
  const rig=new Fittings()
  for(const sign of [-1,1]){
    const x=sign*3.28
    const points:[number,number,number][]=[]
    for(let i=0;i<=16;i++){
      const d=72+i*6,y=1.86+6.6*((d-120)/48)**2
      points.push([x,y,120-d])
      rig.rod([x*(1-.63*squeeze(d-120)),pathHeight(d,1)-.24,120-d],[x,y,120-d],i%16?.052:.22,i%16?hemp:cedar)
      if(i%16===0){
        rig.rod([x,7.36,120-d],[x,8.93,120-d],.26,brass)
        const anchor=d===72?51:180
        const base=sideOffset(anchor,1)-11.5+sign*(d===72?1.46:2.99)
        rig.rod([x,8.46,120-d],[base,0,120-anchor],.1,hemp)
        rig.rod([base,-.6,120-anchor],[base,.44,120-anchor],.18,brass)
        if(sign===1)rig.box([0,7.38,120-d],[7.12,.36,.38],cedar)
      }
    }
    rig.cord(points,.106,hemp)
  }
  fixed.add('suspension',rig.build(paint),1,false)
  const pier=new Fittings()
  pier.box([0,-27,0],[6.68,52,3.8],0x9caea1)
  pier.box([0,-1.47,0],[8.48,1.15,4.1],0xc8d4c3)
  pier.box([0,-.85,0],[10.5,.43,4.48],0xb2b59c)
  pier.box([0,-.63,0],[10.6,.096,4.55],gold)
  // Recessed joints break up the wide exposed caps beside a narrow deck.
  for(let col=-3;col<=3;col++)for(let row=-1;row<=1;row++){
    pier.box([col*1.5,-.555,row*1.49],[1.468,.12,1.463],(col+row)%2?0xa9b8a2:0xbfc6b2)
  }
  for(const y of [-3.6,-7.2,-14.4,-21.6,-28.8,-36])
    pier.box([0,y,0],[6.95,.37,4.1],0xc8d4c3)
  const masonry=pier.build(assets.surface.wall)
  // Keep the blocks to scale even on the tall faces over the ravine.
  const {position,normal,uv}=masonry.geometry.attributes
  for(let i=0;i<position.count;i++){
    const u=normal.getX(i)?-position.getZ(i):position.getX(i)
    const v=normal.getY(i)?-position.getZ(i):position.getY(i)
    uv.setXY(i,u/3.5,v/3.5)
  }
  fixed.add('pier',masonry,16,false)
  const frame=new Fittings()
  for(const side of [-1,1]){
    frame.box([side*3.71,2.52,0],[.85,6.48,1.22],0x46534a)
    frame.box([side*3.71,2.55,.62],[.14,5.1,.07],brass)
    for(const y of [.35,5.31])frame.box([side*3.71,y,0],[1,.68,1.42],0x8a7456)
  }
  for(const z of [-.54,.54]){
    frame.box([0,6.38,z],[8.8,1.6,.56],0x46534a)
    frame.box([0,5.78,z],[8.9,.13,.62],brass)
  }
  frame.box([0,6.5,.89],[.97,.97,.18],brass,pi/4)
  frame.box([0,6.5,1.02],[.64,.64,.14],jade,pi/4)
  fixed.add('lintel',frame.build(paint),2,false)
  const port=new Fittings()
  for(const y of [1.52,3.98]){
    port.box([0,y,0],[7.18,.39,.45],iron)
    port.box([0,y,.24],[7.19,.093,.05],brass)
  }
  for(let n=-6;n<=6;n++){
    const x=n*.512
    port.rod([x,1.48,0],[x,5.17,0],.084,iron)
    port.rod([x,1.5,0],[x,1.09,0],.148,brass,.012)
    port.box([x,1.52,.28],[.15,.15,.043],fire,pi/4)
  }
  port.box([0,2.7,.1],[1.16,1.16,.22],brass,pi/4)
  port.box([0,2.7,.23],[.88,.88,.12],iron,pi/4)
  for(const s of [-1,1])port.box([s*.21,2.61,.32],[.56,.127,.05],gold,s*pi/5)
  moving.add('grate',port.build(paint),2,false)

  const weight=new Fittings()
  for(let n=0;n<11;n++){
    const y=-n*.41
    weight.rod([0,y,0],[0,y-.42,0],n%2?.083:.11,n%2?iron:brass)
  }
  for(const s of [-1,1]){
    weight.rod([0,-4.88,0],[0,-4.88+s*1.04,0],.98,iron,.25)
    weight.rod([0,-4.88,0],[0,-4.88+s*.16,0],1.01,brass,.95)
    weight.rod([s*.79,-4.88,0],[s*1.24,-4.88,0],.22,gold,.012)
  }
  weight.box([0,-4.88,.99],[.42,.42,.13],fire,pi/4)
  moving.add('pendulum',weight.build(paint),1,false)

  const roll=new Fittings()
  roll.rod([-3.12,0,0],[3.12,0,0],.417,cedar)
  for(const x of [-2.94,-2.62,-1.4,0,1.4,2.62,2.94]){
    roll.rod([x-.088,0,0],[x+.088,0,0],.462,brass)
    for(let i=0;i<6;i++)roll.box([x,.444*Math.cos(i*pi/3),.444*Math.sin(i*pi/3)],[.12,.102,.102],iron)
  }
  for(let i=0;i<6;i++)roll.box([0,.409*Math.cos(i*pi/3),.409*Math.sin(i*pi/3)],[5.8,.051,.056],i%2?gold:fire)
  moving.add('roller',roll.build(paint),2,false)
  const mark=new Fittings()
  for(const sign of [-1,1]){
    for(const x of [-1.94,0,1.94])for(const z of [-.7,.4]){
      mark.rod([x,.065,z-.29],[x+.56*sign,.065,z+.29],.087,gold)
    }
    mark.box([sign*2.87,.063,0],[.15,.1,3],fire)
  }
  fixed.add('takeoff',mark.build(paint),6,false)
  for(const [id,color] of [['sunPennant',brass],['tidePennant',jade]] as const){
    const flag=new Fittings()
    flag.rod([0,-1,0],[0,4.52,0],.091,cedar)
    flag.rod([-.57,4.15,0],[.57,4.15,0],.065,gold)
    flag.box([0,3.37,0],[.93,1.56,.06],color)
    flag.box([0,2.59,0],[.66,.66,.054],color,pi/4)
    for(const z of [-1,1]){
      flag.box([0,3.45,z*.045],[.55,.55,.054],gold,pi/4)
      flag.box([0,3.45,z*.083],[.31,.31,.05],iron,pi/4)
    }
    fixed.add(id,flag.build(paint),18,false)
  }
}

// Track adds the active route's centre and altitude. Subtract them again
// here so the parallel route stays fixed even during a late change of mind.
export function splitRoad(sim:Route,track:Track,b:Draw,i:number){
  const start=sim.divideStart,d=i-start,s=i+1.5
  const road='road'+Math.abs(i/3)%3
  const base=sim.height(start)
  const put=(id:string,x:number,y:number,grade:number,cross:number,w=1)=>{
    b.put(id,s,x-track.offset(s),y-sim.height(s),0,w,1,1)
    if(grade||cross)b.slope(id,grade,cross)
  }
  if(d>=42&&d<198){
    for(const sign of [-1,1] as const){
      if(sign===1&&d>=72&&d<168)continue
      const x=sideOffset(d,sign),next=sideOffset(d+3,sign)
      const y=pathHeight(d,sign),end=pathHeight(d+3,sign)
      if(d>=54&&d<69){
        put(d===54?'rampIn':d===66?'neckOut':'ledge',(x+next)*.5,base+(y+end)*.5,(end-y)/3,(next-x)/3)
        continue
      }
      if(sign===-1&&d>=120&&d<135){
        const lane=sim.seed&32?1.95:-1.95
        const left=lane*squeeze(d-120),right=lane*squeeze(d+3-120)
        put(d===120?'neckIn':d===132?'neckOut':'ledge',x+(left+right)/2,base+y,0,(right-left)/3)
        continue
      }
      const narrow=d<54||d>=186
      put(d===183?'rampMerge':road,(x+next)*.5,base+(y+end)*.5,(end-y)/3,(next-x)/3,narrow?.5:1)
    }
    if(d>=72&&d<168){
      const y=pathHeight(d,1),end=pathHeight(d+3,1)
      if(d<120||d>=135)put('spanRail',11.5,base+(y+end)*.5,(end-y)/3,0)
      else put('narrowRail',11.5,base+(y+end)*.5,(end-y)/3,0)
    }
    return
  }
  if(breaks.some(g=>g.at>=splitEnd&&Math.abs(d+1.5-g.at)<g.width*.5))return
  const y=sim.height(i),end=sim.height(i+3)
  put(road,0,(y+end)*.5,(end-y)/3,0)
  if(breaks.some(g=>g.at>=splitEnd&&d+3===g.at-g.width/2))put('takeoff',0,(y+end)*.5,(end-y)/3,0)
}

export function splitScenery(sim:Route,track:Track,b:Draw,s:number,low:boolean,fires:{s:number,x:number}[]){
  const start=sim.divideStart,d=s-start,base=sim.height(start)
  const rand=random(sim.seed^Math.imul(s,12347))
  const place=(id:string,at:number,x:number,y:number,yaw=0,w=1,h=w,z=w,pitch=0,roll=0)=>
    b.put(id,start+at,x-track.offset(start+at),base+y-sim.height(start+at),yaw,w,h,z,pitch,roll)
  const height=sim.height(s)-base
  const water=-48
  place('river',d,0,water,0,98,12.05,1,-pi/2)
  for(const sign of [-1,1] as const){
    const wide=d>36&&d<204,wall=(wide?38:29)+rand()*5
    const high=height+8+rand()*19
    place('rock',d,sign*wall,water,sign*.15,12,high-water,13)
    if(d%24===6&&(!low||sign===-1))place('temple',d,sign*wall,high-5,-sign*1.4,.48)
    if(d%72===(sign>0?30:54)){
      place('fall',d,sign*(wall-10),.5*(high+water),-sign*1.37,11,high-water+3,1,-.08)
      place('mist',d,sign*(wall-12),height-6,-sign*1.15,19,12,1)
    }
    if((d<42||d>198)&&d!==282&&d!==342){
      place('pillar',d,sign*4.32,height-5,0,.98,1.13,.98)
      place('plantLOD',d,sign*4.28,height-.63,sign*.47,1.23)
      if(d<36||d>366)place('palmLOD',d,sign*6.8,height-1,rand()*6.2,1.25)
    }
    if(d===30||d===54){
      const x=d===30?3.5:Math.abs(sideOffset(d,1))+3.18
      place(sign<0?'sunPennant':'tidePennant',d,sign*x,pathHeight(d,sign))
    }
    if(d>60&&d<180){
      // A broken colonnade, overgrown altar and a partially intact roof.
      const x=-11.5+sign*4.41,y=4.2
      const fallen=(d===102&&sign<0)||(d===138&&sign>0)
      place('pillar',d,x,y-(fallen?3.2:.69),sign*.09,1.04,fallen?.83:1.55,1.04,0,fallen?-.49*sign:0)
      place('vine',d,x,y+(fallen?1.27:6.25),sign*.65,1.36)
      place('bank',d,-11.5+sign*6.83,y-6,sign*.11,3.85,5.94,9)
      place('plantLOD',d-2,x,y-.22,rand()*6,1.57)
      if(d===90||d===150)place('idol',d-3,-11.5+sign*6.5,y-.56,-sign*1.4,1.52)
      if(!fallen&&d%24===6){
        const at=start+d-1.6,lx=-11.5+sign*3.32-track.offset(at)
        b.put('lamp',at,lx,base+y-sim.height(at))
        fires.push({s:at,x:lx})
      }
      if(!low)place('bloom',d+1,x,y-.09,rand()*6,1.29)
    }
    if(d>=splitEnd){
      if(d===270||d===330)place('sunPennant',d,sign*3.28,height)
      if(d%36===6){
        place('rock',d,sign*15,water,sign*.08,6,height-water-2,9)
        place('palmLOD',d,sign*14,height-3,sign*1.12,1.23)
      }
    }
  }
  // Keep the drop visible between the lips of each jump.
  if((d<42||d>198)&&d!==282&&d!==342){
    const slope=(sim.height(s+2.25)-sim.height(s-2.25))/4.5
    place('pier',d,0,height-.15,0,d<36||d>366?1.39:1,1,1)
    if(slope)b.slope('pier',slope)
  }
  if(d>=78&&d<=162)place('pier',d,-11.5,4.2)
  if(d===90||d===150)place('lintel',d===90?87:153,-11.5,4.2)
  if(d===66||d===174||d===114){
    const at=d===114?120:d===66?72:168
    place('gate',at,-11.5,4.2)
    if(d===114){
      place('pier',at,-26,2.4,0,1.8,1,3.8)
      place('temple',at,-26,2,1.3,.73)
    }
    for(let n=0;n<5;n++)place('vine',at-.74,-15.5+n*2,10.96,.28,.59+rand()*.45)
  }
  if(d===114)place('mist',d,6,-14,0,50,21,1)
  if(d===222)place('gate',d,0,0)
}

export function spanRig(sim:Route,track:Track,b:Draw,anchor:number,far:number){
  const start=sim.divideStart
  if(anchor+far<start+72||anchor>start+177)return
  const s=start+120
  b.put('suspension',s,11.5-track.offset(s),sim.height(start)-sim.height(s))
}
export function flyingBoards(sim:Sim,b:Batch,far:number){
  const start=sim.divideStart,d=sim.s-start
  if(d+far<72||d>180)return
  const ageAlong=sim.branch===1?d:0
  const x=11.5-sim.winding(start+120),base=sim.height(start)
  for(let n=0;n<128;n++){
    const at=72+(n+.5)*.75
    if(at-d>far+1||at-d< -11)continue
    const age=boardAge(ageAlong,at,sim.speed),t=Math.max(0,age)
    if(t>1.12)continue
    const spin=n%2?1:-1
    const weak=breaks.some(g=>Math.abs(at-g.at)<g.width/2)
    const sag=pathHeight(at,1)
    const pitch=Math.atan((pathHeight(at+.375,1)-pathHeight(at-.375,1))/.75)
    const y=base+sag-sim.height(start+at)-t*(2.5+8*t)
    b.put('spanBoard',start+at,x+t*spin*.62,y,spin*t*.33,1-.615*squeeze(at-120),1,1,pitch+t*spin*3.6,spin*(t*2+(weak?.048:0)))
    if(weak&&age<0&&sim.branch===1)b.put('warning',start+at,x,y+.071,0,6.1,.81,1,-pi/2+pitch)
  }
}

export function trap(sim:Sim,b:Batch,o:Item){
  const k=o.kind
  if(k!=='grate'&&k!=='roller'&&k!=='pendulum')return false
  const eta=(o.s-sim.s)/sim.speed
  // The moving part settles at the marked obstacle before the collision.
  const u=T.MathUtils.smoothstep(eta,.43,1.8)
  if(k==='grate'){
    const bounce=Math.max(0,1-Math.abs(eta-.57)/.14)
    b.put('grate',o.s,0,3.92*u*u+.13*bounce)
  }else if(k==='pendulum'){
    const swing=(sim.seed&2?1:-1)*1.09*Math.sin(u*pi*.79)
    b.put('pendulum',o.s,0,5.97,0,1,1,1,0,swing)
  }else{
    const z=o.s+u*5.2
    b.put('roller',z,0,.47,0,1,1,1,(o.s-z)/.45)
  }
  if(eta>0&&eta<2.1)b.put('warning',o.s,0,.078,0,k==='pendulum'?2.18:6.12,1.64,1,-pi/2)
  return true
}
