import type {Sim} from '../sim'
import type {Item} from './course'
export function collapse(sim:Sim,o:Item){
  const area=sim.biome(o.s)
  if(['lake','mine','crystal','volcano','eruption','rapids','torrent','ridge'].includes(area))return
  if(o.kind==='rock')return 'rock'
  if(o.kind==='log'||o.kind==='root')return 'tree'
}
// The last second before impact is always stationary, even at boosted speed.
export function remaining(sim:Sim,s:number){
  return (s-sim.s)/sim.speed
}
export function storm(s:Sim){
  const m=s.metres
  if(m<34||s.zone||['divide','descent','cave','vault'].includes(s.biome(s.s)))return 0
  const n=Math.floor(m/384)
  const start=n===0?36+s.seed%18:28+((s.seed^Math.imul(n,197))>>>0)%131
  const d=m%384-start
  return Math.max(0,Math.min(1,d/32,(127-d)/36))
}
