import {MathUtils} from 'three/webgpu'
import type {Sim} from '../sim'
import {loopFrame,loopLength} from './loop'
import {bank} from '../sim/relief'

type Route=Pick<Sim,'s'|'loopStart'|'height'|'turns'>
const {clamp,smoothstep}=MathUtils
// Work in continuous angles. The world already follows the local tangent,
// so only apply the difference between the smoothed and actual inclinations.
export function loopCorrection(d:number){
  if(d<=-4||d>=loopLength+4)return 0
  return (loopFrame(d-4).pitch+loopFrame(d+4).pitch-2*loopFrame(d).pitch)*.25
}
export function cameraBank(route:Route){
  for(const t of route.turns){
    const d=route.s-t.s
    if(Math.abs(d)>24)continue
    return .25*(bank(t.dir,d-3,t.degrees)+2*bank(t.dir,d,t.degrees)+bank(t.dir,d+3,t.degrees))
  }
  return 0
}
// The road is built from straight 3 m slabs. Sample their actual surface,
// retaining the continuous centreline as the moving world origin.
export function ground(route:Route){
  const s=route.s,d=s-route.loopStart
  if(d>=0&&d<=loopLength)return {pitch:0,offset:0}
  const i=Math.floor(s/3)*3
  const h=route.height(i),slope=(route.height(i+3)-h)/3
  const seam=smoothstep(Math.max(-d,d-loopLength),0,4)
  return {pitch:Math.atan(slope)*seam,offset:h+(s-i)*slope-route.height(s)}
}
export function viewGrade(route:Route,anticipation=0){
  const s=route.s,d=s-route.loopStart
  const seam=smoothstep(Math.max(-d,d-loopLength),0,7)
  if(!seam)return 0
  const h=route.height(s)
  // Sample farther ahead as speed rises so a downhill lip enters the
  // frame earlier. Preserve the pitch on a ramp of constant slope.
  const range=9+clamp(anticipation,0,1)*4
  const grade=(route.height(s+4)-h)/8+(route.height(s+range)-h)/(2*range)
  return seam*clamp(grade,-.6,.6)
}

// Blend across both sides of each 48 m district boundary, even when paused.
export function atmosphere(sim:Pick<Sim,'s'|'biome'|'loopStart'>){
  const at=Math.round(sim.s/48)*48
  const before=sim.biome(at-1),after=sim.biome(at)
  const mix=smoothstep(sim.s-at,-12,9)
  const weight=(a:string,b?:string,c?:string)=>Number(before===a||before===b||before===c)*(1-mix)+Number(after===a||after===b||after===c)*mix
  const shade=weight('cave','mine','crystal'),fire=weight('volcano','eruption','caldera')
  const d=sim.s-sim.loopStart
  const daylight=(1-shade-fire-weight('rapids','torrent'))*smoothstep(Math.max(-d,d-loopLength),0,9)
  return {shade,fire,daylight}
}

// Open the view along the final arc and ease back after the exit apron.
export function exitView(d:number){
  return smoothstep(d,loopLength-16,loopLength-2)*(1-smoothstep(d,loopLength+3,loopLength+19))
}

// Preview the bend without steering the camera past a tight corner.
export function turnPreview(near:number,far:number){
  return clamp(near*.68+far*.32,-.54,.54)
}
