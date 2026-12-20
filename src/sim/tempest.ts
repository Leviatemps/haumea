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
