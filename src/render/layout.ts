import {tidalIndex,tidalRise} from '../sim/tides'
import {valleyEnd,valleyLength,valleyWidth} from './water'
import {tower,wonder,tile} from './ancients'
import {length as coilLength} from '../sim/spiral'
import {halfTurn} from '../sim/relief'
import {downhillEnd} from '../sim/divide'
import {neckAt,neckStart,squeeze} from '../sim/narrow'
import {archStations,gorgeTail,loopLength} from './loop'
import {spanRig,splitRoad,splitScenery} from './divide'
import type {Sim} from '../sim'
import type {Batch,Track} from './track'
import {random} from './terrain'
import {onLedge,sectionOffset,spanLength,passageStart,constriction,RULES} from '../sim/course'
import {crossingScenery} from './crossings'
import {landscape,terrainSegment} from './expeditions'
import {quality} from '../config'
const pi=Math.PI
// Keep the full follow-camera distance behind the runner.
export const rearView=9
export type Torch={s:number,x:number,y:number}

// This spatial pass is independent of the WebGPU device and can be verified in Node.
export function populate(
   anchor:number,sim:Pick<Sim,'items'|'biome'|'height'|'seed'|'place'|'divideStart'>&Partial<Pick<Sim,'tideStart'>>,track:Track,
   b:Pick<Batch,'put'|'begin'|'end'|'slope'>,
   profile:number,fires:Torch[]
){
    let segments=0
    const {far,density}=quality[profile]
    const low=profile===0
    track.set(anchor)
    fires.length=0;b.begin()
    const necks=sim.items.filter(o=>o.neck!==undefined)
    const passes=sim.items.filter(o=>o.passage!==undefined)
    const gaps=new Set(sim.items.filter(x=>x.kind==='gap').map(x=>x.s))
    for(let start=Math.floor((anchor-102)/48)*48;start<anchor+far+3;start+=48){
      const zone=sim.biome(start)
      if((zone==='fork'||zone==='swing')&&sim.biome(start-1)!==zone)crossingScenery(b,start,zone==='fork')
    }
    // Scenery is placed in 12 m blocks, paving in 3 m slabs. Complete
    // the last visible block so its flags and gates always have a floor.
    const sceneryEnd=Math.ceil((anchor+far+2)/12)*12
    const roadEnd=sceneryEnd>sim.divideStart&&sceneryEnd<=sim.divideStart+downhillEnd?sceneryEnd:anchor+far+3
    // A single level pool under the opening S bends. Following the road
    // height per block used to leave steps and overlapping strips of water.
    const valley=sim.divideStart===192&&sim.biome(0)==='jungle'
    const waterline=-5.4
    if(valley&&anchor<192){
      const center=valleyEnd-valleyLength/2
      b.put('valleyPool',center,-track.offset(center),waterline-sim.height(center),0,valleyWidth,valleyLength,1,-pi/2)
      // Close the entire downstream edge below the road. These deep
      // banks reach the gorge bed and do not depend on the secret hall.
      if(sceneryEnd>=valleyEnd-12){
        b.put('ruinBank',valleyEnd,0,-10,0,11,7.8,6,0,0,-1)
        for(const side of [-1,1])b.put('ruinBank',valleyEnd,side*11.5,-11.2,0,11,11.4,8)
      }
    }
    // Extend the lagoon along its own tangent through both quarter-turns.
    // Lower the water under the banked deck and keep it through the turn
    // even after the last straight tile is behind the follow camera.
    const tide=sim.tideStart??Infinity,turnMargin=48+rearView
    if(anchor+far+turnMargin>=tide&&anchor<=tide+480+turnMargin){
      for(const sign of [1,-1]){
        const edge=sign===1?tide:tide+480
        if(anchor+far+turnMargin<edge||anchor>edge+turnMargin)continue
        const reach=54,drop=reach*.15
        const length=Math.hypot(reach,drop),pitch=-pi/2+sign*Math.atan(drop/reach)
        b.put('lagoonFloor',edge,0,-3.5-drop/2,0,108,length,1,pitch,0,sign*reach/2)
        b.put('tidalPool',edge,0,-1.6-drop/2,0,108,length,1,pitch,0,sign*reach/2)
        // The inside bank separates the shallow lagoon from the deeper
        // valley beyond. Keep the rocks well inside the 26.7 m turn radius.
        const bend=track.turn
        if(bend&&bend.s===edge-sign*24){
          const side=bend.dir
          b.put('rock',edge,side*27,-10,.22,10,9,7,0,0,sign*17)
          b.put('rock',edge,side*20,-8.5,-.4,6,6,5,0,0,sign*21)
          b.put('rock',edge,side*33,-9,.45,6,8,5,0,0,sign*20)
        }
      }
    }
    const loop=sim.divideStart+444
    if(anchor+far+3>=loop&&anchor<=loop+loopLength+gorgeTail){
      b.put('solarLoop',loop)
      b.put('ringBasin',loop,6,-14,0,116,156,1,-pi/2)
      for(const at of archStations)for(const side of [-1,1]){
        b.put('pillar',loop+at,side*3.35,.32,-side*.12,.72,.49,.72)
        b.put('vine',loop+at-.49,side*3.21,3.83,-side*.4,.65,.71,.65)
        b.put('fernLOD',loop+at-.38,side*3.77,.14,side*at,.84)
        b.put('bloom',loop+at-.35,side*3.59,.17,side*1.6,.89)
      }
      // Build the gorge in the entry frame, not in the rotating road frame.
      for(const sign of [-1,1]){
        const x=6+sign*24
        for(const z of [-23,-5,14]){
          const crown=22+6*Math.cos(z*sign*.23)+sign*3
          const wall=x+sign*Math.sin(z)*2
          b.put('rock',loop,wall,-13,sign*.15,8.6,crown+13,15,0,0,z)
          b.put('rock',loop,wall-sign*4,-13,sign*.22,7,17,13,0,0,z)
          if(z===-5||z===14){
            b.put('temple',loop,wall,crown-4,-sign*1.5,.51,.51,.51,0,0,z)
            b.put('palmLOD',loop,wall-sign*5,crown-7,sign,1.3,1.3,1.3,0,0,z+2)
          }
          for(let k=0;k<(low?1:3);k++){
            const dz=z+k*2
            b.put('vine',loop,wall-sign*7.5,crown*.66,sign*.35,1.5,2.1,1.5,0,0,dz)
            b.put('plantLOD',loop,wall-sign*8,1.8,k*2,1.64,1.64,1.64,0,0,dz)
          }
        }
        const lip=x-sign*10,z=sign<0?-8:7
        b.put('rock',loop,x-sign*3,-12,.1,7,36,9,0,0,z)
        b.put('fall',loop,lip,4,-sign*1.43,10,35,1,-.09,0,z)
        b.put('mist',loop,lip-sign*2,-10,-sign*1.3,17,12,1,0,0,z)
        b.put('whitewater',loop,lip-sign*2,-12.86,0,8,14,1,-pi/2,0,z)
        // The guardian statues stand on stone plinths at the stair landing.
        b.put('pier',loop,sign*5.45,.08,0,.54,.93,1.35,0,0,5)
        b.put('idol',loop,sign*5.45,.12,-sign*.45,1.04,1.04,1.04,0,0,5)
        b.put('palmLOD',loop,sign*7.28,-.45,sign*2,1.19,1.19,1.19,0,0,3.6)
      }
    }
    spanRig(sim,track,b,anchor,far)
    const spiral=track.spiral
    if(anchor+far+12>=spiral&&anchor<spiral+coilLength+36)tower(b,spiral,low)
    const turn=track.turn
    if(turn&&turn.s+halfTurn>anchor-9&&turn.s-halfTurn<anchor+far+3)b.put('curve'+turn.dir+'_'+turn.degrees,turn.s)
    const nearTurn=(s:number)=>turn&&Math.abs(turn.s-s)<halfTurn
    for(let i=anchor-rearView;i<roadEnd;i+=3){
      const s=i+1.5
      const neck=neckAt(necks,s)
      if(terrainSegment(sim,b,s,gaps.has(s),neck)||gaps.has(s))continue
      const type=sim.biome(s),curve=nearTurn(s)
      if(i>=loop&&i<loop+loopLength)continue
      const pass=passes.find(o=>i>=passageStart(o.s)&&i<passageStart(o.s)+spanLength)
      if(i>=spiral&&i<spiral+coilLength){
        const d=pass?i-passageStart(pass.s):neck?i-neckStart(neck.s):0
        const width=pass?constriction:neck?squeeze:()=>0
        b.put(tile(width(d),width(d+3),pass?.passage??neck?.neck??0),s)
        continue
      }
      if(pass&&type==='wild'){
        const place=sim.place(s)
        if(place?.index===tidalIndex)b.put('wetRoad',s,0,-tidalRise(place.offset)-.1)
      }
      if(pass||(neck&&type!=='divide'&&type!=='lake')){
        const d=i-(pass?passageStart(pass.s):neckStart(neck!.s))
        const x=(pass?.passage??neck!.neck!)*RULES.lane
        const fraction=pass?constriction:squeeze
        const id=!pass?(d===0?'neckIn':d===12?'neckOut':'ledge'):d<6?'taper'+d/3:d<spanLength-6?'ledge':'taper'+(4+(d-spanLength+6)/3)
        const x0=track.offset(i)+x*fraction(d),x1=track.offset(i+3)+x*fraction(d+3)
        const y0=sim.height(i),y1=sim.height(i+3)
        b.put(id,s,(x0+x1)/2-track.offset(s),(y0+y1)/2-sim.height(s))
        b.slope(id,(y1-y0)/3,(x1-x0)/3)
        continue
      }
      if(type==='divide'||type==='descent'){
        splitRoad(sim,track,b,i)
        continue
      }
      const d=sectionOffset(sim,i)
      if(type==='fork'&&d>=12&&d<87){
        if(d===12)b.put('ledge',s,1.95)
        continue
      }
      if(type==='swing'&&d>=33&&d<66)continue
      if(type==='lake'){
        if(d<48){
          b.put('spillway',s)
          b.slope('spillway',(sim.height(i+3)-sim.height(i))/3)
        }
        continue
      }
      if(type==='ridge'&&onLedge(d+1.5)){
        b.put(d===9?'neckIn':d===84?'neckOut':'ledge',s)
        continue
      }
      if(curve)continue
      if(type==='bridge'&&i<anchor)continue
      const terrace=type==='wild'?sim.place(s):undefined
      const walkway=terrace?.index===0&&terrace.offset%24<12
      const staircase=terrace?.index===tidalIndex&&terrace.offset>=330&&terrace.offset<366
      const wetStone=terrace?.index===tidalIndex&&terrace.offset<330&&terrace.offset%150>=93&&terrace.offset%150<111
      const id=staircase?'steps':wetStone?'wetRoad':type==='bridge'||walkway?'bridge':type==='stairs'?'steps':'road'+Math.abs(i/3)%3
      const left=sim.height(i),right=sim.height(i+3)
      const grade=(right-left)/3
      const x0=track.offset(i),x1=track.offset(i+3)
      const cross=(x1-x0)/3
      b.put(id,s,(x0+x1)*.5-track.offset(s),(left+right)*.5-sim.height(s))
      // Shear the section to preserve its exact projection along the road.
      if(grade||cross)b.slope(id,grade,cross)
      if((type==='jungle'||type==='falls'||type==='temple'||type==='vault')&&i-anchor<36){
        // Apply the same shear as the paving, including the opening S bends.
        b.put('shade',s,(x0+x1)*.5-track.offset(s),(left+right)*.5-sim.height(s)+.022,0,5.34,1,2.99)
        b.slope('shade',grade*2.99,cross*2.99)
      }
    }
    // Anchor exposed columns in the same track frame as the post. The cap
    // of the shared masonry pier sits 0.495 m below its local origin.
    const support=(s:number,x:number,top:number,width=2.4)=>{
      b.put('pier',s,x,top+.495,0,width/10.6,1,width/4.55)
    }
    const torch=(s:number,x:number)=>{
      b.put('lamp',s,x,-.08)
      fires.push({s,x,y:-.08})
    }
    const gate=(s:number)=>{
      if(s<anchor-rearView)return
      b.put('gate',s)
      for(const d of [-1,1]){
        for(let i=0;i<4;i++)b.put('vine',s-1.6,d*(3.46+i*1.03),i<3?6.74:5.84,d*.24,.44+((i+1)*7%11)*.064)
        torch(s-3.25,d*3.23)
        b.put((low||s-anchor>21)?'plantLOD':'plant',s-3.33,d*5.25,-.28,d*1.4,1.3)
      }
    }
    // Large props can reach beyond the 12 m block that owns them.
    // Keep an extra block behind the camera through bends and steep drops.
    const sceneryStart=Math.max(-12,Math.floor((anchor-rearView)/12)*12-12)
    for(let i=sceneryStart;i<sceneryEnd;i+=12){
      segments++
      const s=i+6,t=sim.biome(s),dist=s-anchor
      // The final pool belongs to the exit block, not to the last block
      // of the crossing. Adjacent crossings already provide their own water.
      const previous=sim.biome(i-1)
      if((previous==='fork'||previous==='swing')&&t!=='fork'&&t!=='swing'){
        b.put('river',s,0,-13-sim.height(s)+sim.height(s-12),0,78,12,1,-pi/2)
      }
      if(t==='stairs'){
        if(s===loop-6||s===loop+loopLength+6){
          for(const sign of [-1,1]){
            support(s,sign*3.45,-.48,1.85)
            b.put('sunPennant',s,sign*3.45)
          }
        }
        continue
      }
      if(t==='divide'||t==='descent'){
        if(i+12<=anchor-rearView)continue
        splitScenery(sim,track,b,s,low,fires)
        continue
      }
      const furnished=landscape(sim,b,s,low,i===sceneryStart)
      // The secret jump unlocks the first vault in a visible bend. Preserve
      // the original cliffs and waterfall behind the newly opened hall.
      const firstVault=t==='vault'&&s>=sim.divideStart-48&&s<sim.divideStart
      if((!furnished&&t==='junction'||firstVault)&&turn){
        // Leave the inside of the sweeping turn open for the follow camera.
        const side=-turn.dir
        b.put('rock',s,side*21,-10,.12*side,9,22,12)
        b.put('rock',s,side*11,-10,.26*side,5,12,8)
        b.put('palmLOD',s,side*10,1,side*1.1,1.3)
        b.put('mist',s,0,-8,0,29,12,1)
        if(s<turn.s&&s>turn.s-12){
          b.put('fall',s,side*13,1,-side*1.32,8,26,1)
          b.put('temple',s,side*21,11,-side*1.43,.57)
        }
        continue
      }
      if(furnished)continue
      const seed=(i*1778189)^(i<144?12345:sim.seed),near=dist<Math.min(far-6,57),rich=dist<Math.min(far-15,45)
      // Leave the central silhouette clear for the guardian and its attack cues.
      if(t==='caldera'||t==='reef'||t==='quarry'||t==='grove'){
        const lava=t==='caldera',sea=t==='reef'
        if(lava||sea)b.put(lava?'magma':'river',s,0,lava?-2.4:-1.64,0,66,lava?12.02:12,1,-pi/2)
        for(const sign of [-1,1]){
          const rand=random(seed^sign*831)
          const h=12+12*rand()
          const near=4.8+1.6*rand()
          b.put('rock',s,sign*(18+5*rand()),-6,sign*.15,8,h,12)
          if(lava){
            b.put('rock',s,sign*(9+rand()*2),-4,sign*.28,3,h*.47,5)
            b.put('fissure',s,sign*8,h*.14,0,9,13)
            if(rand()<.38)b.put('magma',s,sign*11,2,-sign*1.41,3,14,1,-.15)
          }else if(sea){
            b.put('pillar',s,sign*near,-4,sign*.2,.78,.9+rand(),.78)
            b.put('whitewater',s,sign*near,-1.58,0,4,5,1,-pi/2)
            if(rand()<.47){
              b.put('fall',s,sign*12,4,-sign*1.34,10,17,1,-.12)
              b.put('mist',s,sign*10,0,0,11,6)
            }
          }else{
            b.put('bank',s,sign*7,-4,0,4.5,4,9)
            if(t==='grove'){
              b.put('treeLOD',s,sign*9,-.51,rand()*6,1.3+rand()*.63)
              b.put('palmLOD',s+4,sign*near,-.2,sign*rand(),1.1)
              for(let j=0;j<3;j++)b.put('plantLOD',s+j*3-4,sign*4.5,-.28,rand()*6,1+rand())
              if(rand()<.55)b.put('idol',s,sign*near,-.5,-sign*1.2,1.32)
            }else{
              b.put('rock',s,sign*13,-2,sign*.14,5,8+9*rand(),10)
              b.put('pillar',s,sign*near,-2,sign*.15,1.15,1+rand()*1.5,1.15)
              if(rand()<.49)torch(s-2,sign*3.92)
            }
          }
        }
        continue
      }
      const place=t==='wild'?sim.place(s):undefined
      if(place?.index===tidalIndex){
        const d=place.offset,y=-tidalRise(d)
        b.put('lagoonFloor',s,0,y-3.5,0,108,12,1,-pi/2)
        b.put('tidalPool',s,0,y-1.6,0,108,12,1,-pi/2)
        for(const side of [-1,1]){
          b.put('rock',s,side*(7+2*Math.cos(d)),y-6,d*.17,3,3.8,5)
          if(d>=396&&d<420)b.put('pier',s,side*5,.25,0,.62,.48,3)
        }
        for(const sign of [-1,1]){
          const side=d%48===6?1:-1
          b.put('rock',s,sign*26,y-10,sign*.2,9,13+5*Math.sin(d*.18+sign),16)
          if(d%24===6||d>=186&&d<=246){
            b.put('pier',s,sign*6,y+.12,0,.4,.32,1)
            b.put('pillar',s,sign*6,y-.54,sign*.3,1,sign===side?1.32:.72,1)
            b.put('vine',s,sign*5.7,y+3,sign,.95)
            if(!low||d%48===6)b.put('palm',s,sign*7,y-.6,d,1.15)
          }
          if(d%96===54&&sign===side)b.put('temple',s,sign*25,y-.7,-sign*1.52,.62)
          if(d%96===30)b.put('mist',s,sign*5,y+1.1,0,6,3,1)
        }
        if(d===126||d===282||d===402||d===414)b.put('gate',s)
        if(d===402)for(const side of [-1,1])b.put('idol',s,side*5,-.4,-side*1.35,1.24)
        continue
      }
      if(place&&place.index<3&&Number.isFinite(spiral)){
        wonder(b,s,place.index,place.offset,low)
        continue
      }
      const style=place?.style
      const bridge=t==='bridge',cave=t==='cave',temple=t==='temple'||style==='Arcades'
      const falls=t==='falls'||style==='Sources',cliff=t==='cliff'||style==='Gorges'
      if(place){
        const {variant,offset}=place
        const flank=(variant&1)?1:-1
        const landmark=54+12*((variant>>>3)%12)
        if(style==='Arcades'&&offset===landmark)gate(s)
        if(style==='Terrasses'){
          for(const sign of [-1,1]){
            const h=3+2*Math.cos(offset/34+sign)
            b.put('bank',s,sign*14,-2,0,6,h+2,9)
            b.put('pillar',s,sign*10,h-2,-sign*.3,.9,1.3,.9)
            if(Math.abs(landmark-offset)===24)b.put('temple',s,sign*14,h,-sign*1.35,.41)
          }
        }
        if(style==='Jardins'){
          for(const sign of [-1,1]){
            if(dist> -rearView-6&&(!low||near&&sign===flank))b.put('bloom',s,sign*4.12,-.07,sign*offset,1.54)
            b.put('treeLOD',s+3,sign*8,-.52,sign*offset,1.6)
          }
        }
        if(offset===landmark){
          b.put('idol',s,flank*5.7,-.5,-flank*1.19,1.88)
          torch(s-1.6,flank*3.47)
          torch(s+1.6,flank*3.47)
        }
      }
      if(t==='fork'||t==='swing'){
        const local=sectionOffset(sim,i)
        b.put('river',s,0,-13,0,78,12,1,-pi/2)
        if(local===84)b.put('mist',i,0,-9,0,26,10,1)
        for(const d of [-1,1]){
          const rand=random(seed^d*283)
          const height=12+rand()*18
          b.put('rock',s,d*23,-14,d*.31,11,height,13)
          b.put('rock',s-1,d*11,-14,d*.24,5,10+rand()*4,7)
          b.put('treeLOD',s-2,d*10,-3.6,d*.3,1.22)
          b.put('palmLOD',s+2,d*11,-2.8,d*1.3,1.18)
          if(local===0||local===84){
            const edge=i+(local===0?9:5)
            support(edge,d*3.86,-.22,2.85)
            b.put('pillar',edge,d*3.86,-2.6,.03,.87,1.1,.87)
            b.put('plantLOD',edge,d*3.39,-.27,.1,1.01)
            torch(edge-1,d*3.04)
          }
          if(local===(d>0?60:24)){
            b.put('fall',s,d*14,-4,-d*1.13,11,26,1,-.12)
            b.put('mist',s,d*11,-7,-d*.78,18,12,1)
          }
        }
        continue
      }
      if(t==='ridge'||t==='lake'){
        const local=sectionOffset(sim,i),high=t==='ridge',chute=!high&&local<48
        if(!high&&local===84){
          b.put('quay',i+10.5)
          for(const side of [-1,1])b.put('ripples',i+9,side*2,.03,0,3.8,2.4,1,-pi/2)
        }
        // The narrow ridge overlooks the same lake as the spillway. Use
        // its downstream elevation and width on both sides of the join.
        const lakeY=sim.height(i-local+(high?144:48))-sim.height(s)
        b.put('lake',s,0,lakeY+.001,0,82,12,1,-pi/2)
        if(chute){
          for(let j=i;j<i+12;j+=6){
            const grade=(sim.height(j)-sim.height(j+6))/6
            b.put('chute',j+3,0,.001,0,6.42,6*Math.hypot(1,grade),1,-pi/2-Math.atan(grade))
          }
          if(local===36)for(const side of [-1,1]){
            b.put('fall',i+11,side*4.8,-1,-side*1.35,5,12,1,-.12)
            b.put('mist',i+12,side*3,.32,0,5,2)
          }
        }
        for(const d of [-1,1]){
          const rand=random(seed^d*77)
          const base=high?-15:lakeY-.8
          const tall=high?11+rand()*12:9+rand()*17
          b.put('rock',s,d*(22+rand()*6),base,.3*d,10,tall,12)
          b.put('rock',s+3,d*(high?13:16),base,d*rand(),5,high?7+rand()*7:3+rand()*3,7)
          b.put('palmLOD',s+3,d*15,base+(high?7:3),d*rand(),1.21)
          if(high){
            if(local===0||local===84){
              const lip=i+(local===0?8:4)
              support(lip,d*2.34,-.32,1.85)
              b.put('pillar',lip,d*2.34,-2.14,0,.58,.68,.58)
              torch(lip-1.2,d*2.36)
            }
            if(local>0&&local<84){
              support(s,d*5.5,-8.8,3.1)
              b.put('pillar',s,d*5.5,-8.7,.15*d,1.24,1.5,1.24)
              b.put('vine',s,d*5.6,-1,.3*d,1.3)
            }
          }else{
            if(chute)torch(s,d*3.45)
            else {
              b.put('bank',s,d*10,-2.9,d*.15,4,3.54,4)
              b.put('palmLOD',s,d*9.7,.22,d*1.3,.8)
              b.put('plantLOD',s+1,d*8.46,.02,.4*d,1.37)
              if(local===(d>0?72:60)){
                // Keep the crown out of the sliding lanes, even with its tilt.
                b.put('idol',s-3,d*8.15,-7.2,-d*.91,1.72,1.72,1.72,-.09,d*.13)
                b.put('ripples',s-3,d*7.7,.032,0,8.4,6.6,1,-pi/2)
              }
              b.put('pillar',s,d*4.3,-2.32,0,.65,.83,.65)
              b.put('ripples',s,d*4.3,.025,0,2.95,3.35,1,-pi/2)
              if(local===48)b.put('ripples',i+12,d*1.95,.025,0,3.35,3.8,1,-pi/2)
            }
            if(local===(d>0?60:24)){
              b.put('fall',s,d*14,base+6,-d*1.3,10,19,1,-.12)
              b.put('whitewater',s,d*13,base+.86,0,6,12,1,-pi/2)
              b.put('mist',s,d*13,base+1,-d*.7,15,9,1)
              b.put('temple',s,d*22,base+tall-2,-d*1.45,.46)
            }
          }
        }
        continue
      }
      const opening=i===0||i===12
      if(i===12)gate(22)
      if((temple||cave)&&i%48===0&&(!place||place.offset%96===6))gate(i+3)
      if(t==='temple'&&i%48===36)gate(i+7)
      // Flat water remains below the rolling road, including at the lowest dip.
      const basin=valley&&i>=0&&i<144
      const hasRiver=bridge||falls||cliff||opening
      let level=waterline
      if(!basin&&hasRiver){
        // Road dips reach 4.2 m. All panels share a datum below the
        // lowest paving, independent of the height of their own station.
        const start=s-(place?.offset??sectionOffset(sim,s))
        level=sim.height(start)-(place?12:bridge?10:7)
        b.put('river',s,0,level-sim.height(s),0,68,12,1,-pi/2)
      }
      if(cave){
        // A wide overhang also covers the neighbouring uphill slabs. Anchor
        // its underside to the highest paving within its footprint.
        const level=sim.height(s)
        let crown=level
        for(let d=-18;d<=18;d+=3)crown=Math.max(crown,sim.height(s+d))
        b.put('rock',s,0,15+crown-level,.4,14,7.3,14)
      }
      for(const sign of [-1,1]){
        const rand=random(seed^(sign>0?0xfd6521:0))
        const empty=bridge||cliff&&sign===(place&&place.variant%2?-1:1)
        if(!empty){
          for(let n=0;n<2;n++){
            const ds=i+3+n*6
            b.put('bank',ds,sign*(6.81+rand()*.36),-3.77,(rand()-.5)*.24,4.4,3.85+rand()*.13,6.42)
          }
        }
        // Dressing belongs to the block, independent of which bend the
        // moving camera currently uses for the track transform.
        const arcInside=track.sim.turns.some(t=>Math.abs(t.s-s)<60&&t.dir===sign)
        if(!arcInside){
          const tall=9+rand()*19
          b.put('rock',s+rand()*4,sign*(bridge?33:24+rand()*6),bridge?-11:-5,(rand()-.5)*.8,11+rand()*3,bridge?tall+10:tall,17)
          if(!low&&!cave&&!bridge&&(i/12+sign)%3===0){
            b.put('rock',s,sign*26,-7,0,15,tall+2,18)
            b.put('temple',s,sign*26,tall-10,-sign*.23,.49)
          }
          if(cave)b.put('rock',s,sign*12.3,0,(rand()-.5)*.18,7.1,15,14)
          if((falls&&(!place||Math.floor((place.offset+place.variant%60)/48)%2===(sign>0?1:0)))||(bridge&&(i%48===12&&sign===-1||i%48===24&&sign===1))||(i===12&&sign===1)){
            const x=sign*(bridge?12.4:10.4)
            b.put('rock',s,x+sign*6,-7,.14,6,24,10)
            // Match both curtains to the same impact height, even where
            // the second one starts 3.1 m farther along the slope.
            const riverY=level-sim.height(s)
            const center=basin?level:level-riverY/2
            const span=26-(basin?0:riverY)
            b.put('fall',s,x,center-sim.height(s),-sign*1.16,9,span,1,-.11)
            b.put('fall',s+3.1,x*.97,center-sim.height(s+3.1),-sign*1.27,5.1,span,1,-.085)
            b.put('whitewater',s,x,riverY+.05,0,6,11,1,-pi/2)
            b.put('mist',s,x,riverY+1,-sign*1.1,21,14,1)
            b.put('mist',s-3,x,level+2-sim.height(s-3),-sign*.92,14,12,1)
          }
        }
        if(bridge){
          // A second ridge closes the skyline without a flat sky card.
          if(!arcInside)b.put('rock',s,sign*44,-7,rand()*.45,20,22+rand()*17,24)
          if(i%48===24&&sign===-1&&!arcInside){
            b.put('rock',s,sign*22,-11,.21,15,16,19)
            b.put('rock',s+5,sign*17,-7,0,9,10,13)
            b.put('temple',s,sign*22,1,-sign*1.35,.49)
          }
          b.put('rock',s,sign*19.5,-11,.1,8.5,8,14)
          b.put('palmLOD',s+2,sign*17.4,-5,rand()*5,1.3)
          b.put('palmLOD',s-3,sign*14.8,-6,1.6*sign,.76)
          for(let j=0;j<3;j++)b.put('plantLOD',s+5-j*4,sign*(14+rand()*2),-4.9,j*2.7,1.2)
          b.put('treeLOD',s+1.5,sign*21.2,-4,rand()*5,.89)
          if(i%48===0||i%48===36){
            const post=i+(i%48===0?.8:11.2)
            support(post,sign*3.91,-.44,2.7)
            b.put('pillar',post,sign*3.91,-2,0,1.12)
          }
          continue
        }
        if(temple||cave){
          for(const ds of [s-3,s+3]){
            if(i%48===0&&ds===s-3||i%48===36&&ds===s+3)continue
            b.put('pillar',ds,sign*4.68,-.29,-sign*.16,1.06,1.39+rand()*.54,1.06)
            if(near&&(!low||ds<s))b.put('roots',ds,sign*4.68,.04,ds,.94,1.31,.94)
            if(near)b.put('vine',ds-.8,sign*4.2,8.2,0,1.15)
          }
          if(i%48===24||cave)torch(s,sign*3.22)
          if(i%48===12)b.put('idol',s,sign*6.5,-.35,-sign*1.12,1.42)
        }else if(!empty){
          if(i===0&&sign===-1||(!opening&&i%24===0&&rand()<.41))b.put('idol',s+1.4,sign*6.28,-.26,-sign*.58,1.13)
          else if(!opening&&rand()<.54){
            b.put('pillar',s+2,sign*4.87,-1,rand()*2,.93)
            if(near)b.put('roots',s+2,sign*4.87,0,s,.93)
          }
        }
        if(empty)continue
        if(!cave&&(!temple||rand()>.58)){
          if(i%24===0||rand()<density)b.put((low||dist>(profile===1?12:21))?'treeLOD':'tree',s+(rand()-.5)*7,sign*(8.4+rand()*3),-.94,rand()*6.28,.75+rand()*.5)
          if(!opening||i===0||sign===-1)b.put((low||dist>(profile===1?12:21))?'palmLOD':'palm',s-2+rand()*4,sign*((i===0&&sign===-1?8:5.6)+rand()*2.2),-.53,rand()*6,.74+rand()*.46)
          if(near&&density>.66&&!arcInside)b.put((low||dist>(profile===1?12:21))?'palmLOD':'palm',s-5.67,sign*(9+rand()*4),-.62,rand()*6,.85+rand()*.6)
        }
        if(!near||dist<= -rearView-6)continue
        if(!cave&&rich){
          const flower=random(seed^sign*3141)
          const ds=s-4+flower()*6
          b.put('bloom',ds,sign*3.59,-.085,flower()*6,.91+flower()*.41)
          b.put('bloom',ds+.64,sign*3.48,-.08,flower()*6,.64)
          if(!low)b.put('bloom',ds-.53,sign*3.75,-.09,flower()*6,.77)
        }
        const nPlants=low?3:5
        for(let n=0;n<nPlants;n++){
          const rand=random(seed^Math.imul(n+1,79451)^(sign<0?450739:0))
          const ds=i+(n+rand())*12/nPlants
          if(ds+1<anchor-rearView||(!rich&&n%2))continue
          const rot=rand()*6.28
          if(n===0||rand()<density)b.put((low||dist>(profile===1?12:21))?'plantLOD':'plant',ds,sign*(4.67+rand()*1.35),-.38,rot,(cave?.42:.85)+rand()*.66)
          // Switching detail must not change the random values of the fern.
          if(rand()<.46){
            const x=sign*(3.63+rand()*.6),size=.87+rand()*.53
            if(rich)b.put('flowers',ds+1,x,-.21,rot,size)
          }
          b.put((low||dist>(profile===1?12:21))?'fernLOD':'fern',ds-.45,sign*(3.65+rand()*.63),-.2,rot,.82+rand()*.69)
        }
      }
    }
    
    b.end()
    return segments
  }
