import {region,waterline,expeditionLength} from './expedition'
import type {Sim} from '../sim'

export const approach=18
export const takeoff=5.5, landing=3
const ease=(t:number)=>t*t*(3-2*t)
const unit=(t:number)=>Math.min(1,Math.max(0,t))

// The vehicle rolls from rest, matches the runner's speed at contact and
// decelerates at the far platform. Derive both motions from the same clock.
export function transfer(sim:Pick<Sim,'biome'|'s'|'x'|'y'|'departX'|'time'>){
  const s=sim.s
  const here=sim.biome(s)
  let kind=region(here),start=Math.floor(s/48)*48
  if(kind==='mine'||kind==='rapids'){
    // A single vehicle spans all four sectors, including the gallery change.
    while(s-start<expeditionLength-48 && region(sim.biome(start-1))===kind)start-=48
  }
  if(!kind){
    const edge=start+48
    const next=region(sim.biome(edge))
    if(next==='mine'||next==='rapids'){
      kind=next
      start=edge
    }else if(s-start<10){
      kind=region(sim.biome(start-1))
      start-=expeditionLength
    }
  }
  if(kind!=='mine'&&kind!=='rapids')return null
  const d=s-start
  const entering=d<expeditionLength/2
  const p=unit((entering?d+takeoff:d-expeditionLength+landing)/(takeoff+landing))
  const moving=entering?p:1-p
  const onboard=ease(moving)
  const flight=p>0&&p<1
  const arc=4*p*(1-p)
  const jump=arc*(kind==='mine'?1.62:1.04)
  const edge=start+(entering?0:expeditionLength)
  const at=moving===1?s:edge+(entering?1:-1)*(1.3+1.7*moving**5)
  const x=entering?sim.x*ease(unit((d+10)/6)):sim.x*onboard+sim.departX*(1-onboard)
  const phase=d%48
  const lift=phase>=30&&phase<35?Math.min(1,(35-phase)*.5)*(waterline(Math.min(32.99,phase))+Math.min(3,phase-30)*.19):0
  const bob=kind==='mine'?0:Math.sin(sim.time*8)*.04+lift*(1-Math.min(1,sim.y))
  const deck=kind==='mine'?.46:.24+bob
  const seat=onboard*deck
  const y=sim.y*onboard+bob
  return {length:expeditionLength,kind,at,x,y,seat,onboard,entering,p,flight,jump,arc,d}
}
export type Transfer=ReturnType<typeof transfer>
