import {MathUtils} from 'three/webgpu'
import type {Sim} from '../sim'
import {constriction,passageStart} from '../sim/course'
import {loopSqueeze,neckStart,squeeze} from '../sim/narrow'
const {smoothstep,clamp}=MathUtils

// Reuse the collision envelopes so the arms open only on the actual ledges.
export function balance(sim:Sim){
  const passage=sim.passage,neck=sim.neck
  if(passage)return constriction(sim.s-passageStart(passage.s))
  if(neck)return squeeze(sim.s-neckStart(neck.s))
  if(sim.biome(sim.s)==='ridge')return clamp(Math.min(sim.section-9,87-sim.section)/3,0,1)
  return loopSqueeze(sim.s-sim.loopStart)
}

// Each 3 m panel uses the same displacement at its shared endpoints.
// Taper to zero at a stone abutment and unload the ropes as the runner jumps.
export function suspended(sim:Sim,at:number){
  const d=at-sim.divideStart
  return sim.branch===1&&d>72&&d<168||sim.path==='bridge'&&sim.biome(at)==='fork'
}
export function bridgeLoad(sim:Sim){
  const load=(.092+.019*Math.sin(sim.time*24))*(1-smoothstep(sim.y,0,.42))
  if(suspended(sim,sim.s)){
    const p=sim.s-sim.divideStart
    const edge=sim.biome(sim.s)==='fork'?Math.min(sim.progress-12,87-sim.progress):Math.min(p-72,168-p)
    return load*smoothstep(edge,0,5.7)
  }
  if(sim.biome(sim.s)!=='bridge'||sim.neck||sim.passage)return 0
  const phase=sim.s%48
  const toLand=phase<6&&sim.biome(sim.s-phase-1)!=='bridge'?phase:
    phase>42&&sim.biome(sim.s-phase+48)!=='bridge'?48-phase:6
  return smoothstep(toLand,0,5.7)*load
}
export function deflection(distance:number,load:number){
  return -load*(1-smoothstep(Math.abs(distance),0,5.7))
}
export function deckHeight(sim:Sim,load:number){
  if(!load)return 0
  if(suspended(sim,sim.s))return -load
  const s=sim.s
  const p=s-3*Math.floor(s/3)
  return MathUtils.lerp(deflection(-p,load),deflection(3-p,load),p/3)
}
export function brush(distance:number,x:number,lane:number,time:number){
  const wake=smoothstep(distance,-2,.35)*(1-smoothstep(distance,.35,5))
  const proximity=1-smoothstep(Math.abs(x-lane),1.6,4.6)
  return Math.sign(x)*wake*proximity*.53+.055*Math.sin(time*2.7+x*3)
}
