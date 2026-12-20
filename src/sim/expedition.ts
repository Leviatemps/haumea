export const expeditions=['mine','volcano','rapids'] as const
export type Expedition=typeof expeditions[number]
export type Region=Expedition|'crystal'|'eruption'|'torrent'
export const expeditionLength=192
export const sectors:Record<Expedition,Region[]>={
  mine:['mine','mine','crystal','crystal'],
  volcano:['volcano','volcano','eruption','eruption'],
  rapids:['rapids','rapids','torrent','torrent']
}
export function region(b:string):Expedition|null{
  if(b==='mine'||b==='crystal')return 'mine'
  if(b==='volcano'||b==='eruption')return 'volcano'
  if(b==='rapids'||b==='torrent')return 'rapids'
  return null
}
export const names={classic:'Classique',peaks:'Défi des cimes',mine:'Mine',volcano:'Volcan',rapids:'Rapides'}
export const paths={classic:'',peaks:'cimes=1',mine:'univers=mine',volcano:'univers=volcan',rapids:'univers=rapides'}
export type ModeName=keyof typeof names
export function selectedMode(q:URLSearchParams):ModeName {
  if(q.has('cimes'))return 'peaks'
  for(const key of expeditions)if(q.has('univers')&&paths[key]==='univers='+q.get('univers'))return key
  return 'classic'
}
// The camera and the raft follow a smooth descent over each waterfall.
// The two visible pools meet at a vertical sheet below the ramp.
export function descent(d:number){
  const u=Math.max(0,Math.min(1,(d-30)/9))
  return 2.4*u*u*(3-2*u)
}
export function drop(d:number){return descent(d)+descent(d-48)+descent(d-96)+descent(d-144)}
export function waterline(d:number){return descent(d)-(d>=33?2.4:0)}

// All six permutations, with a reproducible order for seeded replays.
export function itinerary(seed:number):Expedition[]{
  const n=(seed+1)%6
  const rest:Expedition[]=[...expeditions]
  const [first]=rest.splice(Math.floor(n/2),1)
  if(n%2)rest.reverse()
  return [first,...rest]
}
export function variedSeed(seed:number,last:number|undefined,direct:Expedition|null){
  if(last===undefined)return seed
  const order=(n:number)=>itinerary(n).filter(x=>x!==direct).join()
  const previous=order(last)
  while(order(seed)===previous)seed=(seed+1)>>>0
  return seed
}
