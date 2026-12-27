import {tidalIndex,tidalRise,refuges,tideExtra} from './tides'
import {descent as spiralDrop} from './spiral'
import {breaks,breakWidth,downhillEnd,jumpArc,pathHeight,plunge,splitEnd,type Path} from './divide'
import {valley,banks,type BankAngle} from './relief'
import {itinerary,sectors,expeditionLength,drop,type Expedition,type Region} from './expedition'
import {bridgeBreak,rideHeight,type Crossing} from './crossing'

/** Distances are arc length along the road, in metres. Lane x is positive right. */
export const RULES = {
  step: 1 / 120,
  lane: 1.95,
  startSpeed: 9,
  maxSpeed: 21,
  jumpHeight: 1.68,
  jumpTime: .86,
  slideTime: .88,
  rollTime: .68,
  inputGrace: .16,
  coyoteTime: .085,
  trail: 48,
  turnTrail: 84, // Includes the scenery extending 60 m beyond each bend.
  horizon: 216,
  duration: { magnet: 8, shield: 18, boost: 4, double: 10, star: 7 },
} as const

export type Bonus = keyof typeof RULES.duration
export type Prize = 'coin' | 'gem' | Bonus
export type Hazard = 'rock' | 'pillar' | 'log' | 'root' | 'branch' | 'gate' | 'gap' | 'grate' | 'pendulum' | 'roller' | 'breach'
export type Kind = Prize | Hazard
export type Biome = 'jungle' | 'temple' | 'bridge' | 'falls' | 'cliff' | 'cave' | 'stairs' | 'hill' | 'ridge' | 'lake' | Crossing | Region | 'vault' | 'junction' | 'wild' | 'grove' | 'quarry' | 'caldera' | 'reef' | 'divide' | 'descent'
export interface Item {
  id: number
  kind: Kind
  s: number
  x: number
  y: number
  taken: boolean
  inReach?:boolean
  pullFrom?:number // metres remaining when the magnet first caught this coin
  key?:boolean
  shard?:boolean
  neck?:number // lane on a short constriction
  passage?:number // safe lane, including zero, on the entrance obstacle
}
export interface Turn {
  s: number
  dir: 1 | -1
  accepted: boolean
  degrees: BankAngle
}

export function hazard(kind: Kind): kind is Hazard {
  return kind === 'rock' || kind === 'pillar' || kind === 'log' || kind === 'root'
    || kind === 'branch' || kind === 'gate' || kind === 'gap' || kind === 'grate' || kind === 'pendulum' || kind === 'roller' || kind === 'breach'
}

export function pace(s: number) {
  // Keep the first corner approachable, then leave room for later gains.
  if (s < 160) return RULES.startSpeed + 2.3 * s / 160
  if (s < 600) return 11.3 + 4.2 * (s - 160) / 440
  if (s < 1400) return 15.5 + 3.5 * (s - 600) / 800
  return Math.min(RULES.maxSpeed, 19 + 2 * (s - 1400) / 1000)
}

// Independent random streams for each straight. Generating terrain on demand for the
// camera must never perturb the sequence of hazards, pickups, or turn directions.
function hash(x: number) {
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return (x ^ (x >>> 16)) >>> 0
}

export const district = 48
export const passageStart=(s:number)=>Math.floor(s/3)*3
export const spanLength=27
export function constriction(d:number){
  return Math.max(0,Math.min(1,d/6,(spanLength-d)/6))
}
// The two halves of a long crossing share one uninterrupted clock.
export function sectionOffset(route:{biome(s:number):Biome},s:number) {
  const phase=s%district
  return phase+(route.biome(s-phase-1)===route.biome(s)?district:0)
}
export function onLedge(offset:number) {
  return offset>=9 && offset<87
}
const landmarks:Biome[]=['bridge','cliff','falls','cave','temple','hill']
const openings:Biome[]=['temple','falls','cliff','cave']
type Leg={start:number,tiles:Biome[],expedition?:Expedition}
export const frontierLength=288
// A chapter uses each combination once. Only the current stretch needs to
// be described, so a long run does not accumulate a list of visited places.
const landscapes=['Gorges','Arcades','Jardins','Sources','Terrasses'] as const
const names=['de jade','des aigles','du couchant','des brumes','de la lune','des songes','du soleil','du silence','du levant','des étoiles','du vent','des géants','des esprits','du faucon','des rois','des lucioles','du lotus']
const lanes = [-1, 0, 1]
const bonuses = Object.keys(RULES.duration) as Bonus[]

/** A turn occupies the middle of a flat 48-metre district. Every second turn
 * restores the initial heading, so the path can never cross an old straight.
 */
export class Course {
  readonly items: Item[] = []
  readonly turns: Turn[] = []
  private pool: Item[] = []
  private legs:Leg[]=[]
  private riverStart=Infinity
  private ridgeAt=0
  divideStart=0
  route:Path|0=0
  private trails:Record<Path,Item[]>={[-1]:[],1:[]}
  get otherTrail(){return this.trails[this.route===1?-1:1]}
  frontier=0
  get tideStart(){return this.frontier+frontierLength*tidalIndex+district}
  get spiralStart(){return this.frontier+frontierLength+district+36}
  get escape(){return this.riverStart+expeditionLength}
  private serial = 0
  private next = 0
  private previous: Hazard = 'gap'
  private previousBonus: Bonus = 'double'
  private seed = 0
  private opening:Biome[]=[]
  get slideFirst() { return Boolean(this.seed & 128) }
  get guideLane() { return this.seed & 2 ? 1 : -1 }

  constructor(readonly peaks=false,readonly expedition:Expedition|null=null) {}

  reset(seed: number) {
    this.seed = seed >>> 0
    this.plan()
    this.next = this.serial = 0
    this.previous = 'gap'
    this.previousBonus = 'double'
    this.pool.push(...this.items)
    this.items.length = this.turns.length = 0
    this.prologue()
    this.extend(0)
  }

  // Each expedition and traversal is scheduled exactly once. A direct start
  // consumes its destination before the rest of the itinerary is assembled.
  private plan(){
    const first=openings[hash(this.seed ^ 917)%openings.length]
    this.opening=this.expedition?[...sectors[this.expedition],'temple']:
      this.peaks?['jungle','fork','fork','swing','swing']:['jungle',first,first]
    const remaining=landmarks.filter(x=>!this.opening.includes(x))
    const scenic=():Biome[]=>{
      const [area]=remaining.splice(hash(this.seed^remaining.length)%remaining.length,1)
      return [area,area]
    }
    let start=this.opening.length*district
    this.riverStart=this.expedition==='rapids'?0:Infinity
    this.legs=[]
    const leg=(path:Biome[],destination:Expedition)=>{
      const expedition=destination===this.expedition?undefined:destination
      const tiles:Biome[]=['junction',...path]
      if(expedition){
        if(expedition==='rapids')this.riverStart=start+tiles.length*district
        tiles.push(...sectors[expedition])
      }else tiles.push(...scenic())
      this.legs.push({start,tiles,expedition})
      start+=tiles.length*district
    }
    this.trails={[-1]:[],1:[]}
    this.route=0
    this.divideStart=start+district
    this.legs.push({start,tiles:['junction','divide','divide','divide','divide','divide','descent','descent','descent']})
    start=this.divideStart+downhillEnd
    this.ridgeAt=start+144
    const ascent:Biome[]=['stairs','stairs','ridge','ridge','lake','lake']
    if(!this.peaks)ascent.push('fork','fork')
    const [firstTrip,secondTrip,lastTrip]=itinerary(this.seed)
    leg(ascent,firstTrip)
    leg(this.peaks?scenic():['swing','swing'],secondTrip)
    leg(scenic(),lastTrip)
    this.frontier=start
  }

  chapterStart(index:number){
    return this.frontier+index*frontierLength+(index>tidalIndex?tideExtra:0)
  }
  private along(s:number){
    return s-this.frontier-(s>=this.tideStart+480?tideExtra:0)
  }
  private start(k:number){
    return this.legs[k]?.start??this.chapterStart(k-this.legs.length)
  }

  // Put duels at a junction exit so they never split a ride or a crossing.
  duelBoundary(target:number){
    let best=this.legs[0].start+district
    for(let k=1;;k++){
      const end=this.start(k)+district
      if(Math.abs(target-end)<Math.abs(target-best))best=end
      if(end>=target)return best
    }
  }

  biome(s:number):Biome{
    if(s<0)return 'jungle'
    if(s>=this.tideStart&&s<this.tideStart+480)return "wild"
    if(s>=this.frontier)return this.along(s)%frontierLength<district?'junction':'wild'
    for(let k=this.legs.length-1;k>=0;k--){
      const leg=this.legs[k]
      if(s>=leg.start)return leg.tiles[Math.floor((s-leg.start)/district)]
    }
    return this.opening[Math.floor(s/district)]
  }

  place(s:number){
    const tidal=s>=this.tideStart&&s<this.tideStart+480
    const along=tidal?tidalIndex*frontierLength+district:this.along(s)
    if(along<0||along%frontierLength<district)return
    const index=Math.floor(along/frontierLength)
    const group=Math.floor(index/landscapes.length)
    const style=(this.seed+group+2*(index%landscapes.length))%landscapes.length
    const name=names[(group+style*7+this.seed)%names.length]
    const chapter=Math.floor(group/names.length)
    const variant=hash(this.seed^index)
    return {
      index,offset:tidal?s-this.tideStart:along%frontierLength-district,variant,style:landscapes[style],
      title:landscapes[style]+' '+name+(chapter?' · '+(chapter+1):'')
    }
  }

  coaster(s:number){
    const d=s-this.divideStart
    if(d>=splitEnd&&d<downhillEnd)return true
    if(s>=this.tideStart&&s<this.tideStart+480)return false
    const offset=this.along(s)
    return offset>=0&&offset%(3*frontierLength)>=district&&offset%(3*frontierLength)<frontierLength
  }

  height(s:number){
    if(s<144&&!this.expedition&&!this.peaks)return valley(s)
    const along=s-this.divideStart
    const level=0-spiralDrop(s-this.spiralStart)-drop(s-this.riverStart)-plunge(along,this.seed)
    if(along>=0&&along<splitEnd)return level+pathHeight(along,this.route||-1)
    const d=s-this.ridgeAt
    if(d>=-96&&d<0)return level+(d+96)*.1
    if(d>=0&&d<96)return level+9.6
    if(d>=96&&d<144){
      const p=d-96
      return level+(p<24?9.6-.2*p:p<36?4.8-.06*(p-24):Math.max(0,(48-p)*.34))
    }
    const kind=this.biome(s)
    if(kind==='hill')return level+5.4*Math.sin(Math.PI*sectionOffset(this,s)/96)**2
    if(kind==='cliff'||kind==='falls'||kind==='bridge'){
      const u=sectionOffset(this,s)/96
      return level-(kind==='bridge'?1.25:4.2)*Math.sin(Math.PI*u)**2
    }
    if(kind==='wild'){
      if(s>=this.tideStart&&s<this.tideStart+480)return level+tidalRise(s-this.tideStart)
      if(this.place(s)?.index===1)return level
      const u=(this.along(s)%frontierLength-district)/(frontierLength-district)
      const r=hash(this.seed^Math.floor(this.along(s)/frontierLength))
      if(this.coaster(s)){
        const amplitude=10+r%5
        return level+amplitude*Math.sin(2*Math.PI*u)**2*Math.cos(Math.PI*u)
      }
      return level+Math.sin(u*Math.PI)**2*(Math.sin(u*Math.PI*4+r)*2.7+((r%13)-6))
    }
    return level
  }

  extend(s: number) {
    const cutoff = s - RULES.trail
    while (this.items.length && this.items[0].s < cutoff) this.pool.push(this.items.shift()!)
    while (this.turns.length && this.turns[0].s < s - RULES.turnTrail) this.turns.shift()
    while (this.start(this.next) <= s + RULES.horizon) {
      this.straight(this.next++)
    }
  }

  private put(kind: Kind, s: number, lane = 0, y = 0) {
    const id = this.serial++
    const x = lane * RULES.lane
    const obj = this.pool.pop()
    if (obj) {
      obj.id = id
      obj.kind = kind
      obj.x = x
      obj.y = y
      obj.s = s
      obj.taken = false
      obj.inReach = false
      obj.pullFrom = undefined
      obj.key = obj.shard = false
      obj.neck=obj.passage=undefined
      this.items.push(obj)
    } else this.items.push({ id, kind, s, x, y, taken: false })
  }

  // The arc is sampled in seconds, so collecting a trail demonstrates jump timing
  // both at the slow starting pace and when the speed has reached its limit.
  private trail(s: number, lane: number, kind: Hazard|null, prize: Prize = 'coin', channel=false) {
    const leap = kind === 'roller' || kind === 'log' || kind === 'root' || kind === 'gap'
    const duck = kind === 'grate' || kind === 'branch' || kind === 'gate'
    const spacing = Math.max(2.15, pace(s) * .165)
    for (let t = -3; t <= 3; t++) {
      const dt = t * spacing / pace(s)
      const arc = 1 - (dt * 2 / RULES.jumpTime) ** 2
      const y = leap ? .88 + RULES.jumpHeight * Math.max(0, arc)
        : duck && Math.abs(t) <= 1 ? .48 : .88
      // Keep the doorway clear and put its reward just beyond the lintel.
      if (duck && t === 0) continue
      this.put(t === (duck ? 2 : 0) ? prize : 'coin', s + t * spacing, lane, y)
      if(channel&&t===0)this.items[this.items.length-1].neck=lane
    }
  }

  private expeditionRun(start:number,zone:Expedition){
    // Alternate the suggested lane between the two stretches.
    const roll=hash(this.seed ^ start ^ 0x7abd31)
    const side=roll&1?1:-1
    const narrow=start>=600
    const block=(at:number,free:number,extra:boolean)=>{
      const kind=this.previous==='rock'?'pillar':'rock'
      this.previous=kind
      this.put(kind,start+at,free===0?side:0)
      if(at<=156)this.items[this.items.length-1].neck=free
      if(extra)this.put(kind,start+at,free===0?-side:-free)
      this.trail(start+at,free,kind,'gem')
    }
    const jump=(at:number,lane:number,kind:Hazard)=>{
      this.previous=kind
      this.put(kind,start+at)
      this.trail(start+at,lane,kind,kind==='branch'?'gem':'coin')
    }
    if(zone==='mine'){
      block(12,side,true)
      jump(34.5,side,'gap')
      // Three crystals trace the line through the second gallery.
      this.put('gem',start+98,side,1.44)
      this.items[this.items.length-1].shard=true
      jump(60,0,'branch')
      block(84,side,narrow)
      jump(108,0,'branch')
      block(132,-side,true)
      jump(154.5,-side,'gap')
      block(180,0,narrow)
      for(const item of this.items){
        if(item.kind==='gem' && item.s>start+108 && item.s<=start+132)item.shard=true
      }
    }else if(zone==='volcano'){
      // An occasional rockfall reverses the order of the first two actions.
      if((start>0 && this.previous==='gap')||roll%5===1){
        block(12,side,true)
        jump(34.5,side,'gap')
        block(60,-side,true)
        jump(82.5,-side,'gap')
      }else{
        jump(13.5,0,'gap')
        block(36,side,narrow)
        jump(58.5,side,'gap')
        block(82,-side,true)
      }
      if(this.previous==='gap'){
        block(108,0,true)
        jump(130.5,side,'gap')
        block(156,side,true)
        jump(178.5,0,'gap')
      }else{
        jump(106.5,-side,'gap')
        block(132,0,true)
        jump(154.5,side,'gap')
        block(180,-side,true)
      }
    }else{
      const channel=(at:number,lane:number)=>this.trail(start+at,lane,null,'gem',true)
      channel(12,side)
      jump(36,side,'log')
      channel(60,-side)
      jump(84,-side,'log')
      channel(108,0)
      jump(132,0,'log')
      channel(156,side)
      jump(180,side,'log')
    }
    // A lateral detour after the last obstacle unlocks the following hall.
    this.put('gem',start+expeditionLength-3,0,1.08)
    this.items[this.items.length-1].key=true
  }

  private prologue() {
    if(this.expedition){
      if(this.expedition!=='volcano')for(let d=-15;d<=-6;d+=3)this.put('coin',d,0,.88)
      this.expeditionRun(0,this.expedition)
      for(let d=expeditionLength+3;d<expeditionLength+48;d+=3)this.put('coin',d,0,.88)
      this.items.sort((a,b)=>a.s-b.s)
      return
    }
    for (let s = 5; s <= 25; s += 2.5) this.put(s === 15 ? 'magnet' : 'coin', s, 0, .88)
    if(this.peaks){
      for(let s=28;s<44;s+=3)this.put('coin',s,0,.88)
      this.crossing(48,'fork')
      this.crossing(144,'swing')
      this.items.sort((a,b)=>a.s-b.s)
      return
    }
    const low = this.slideFirst ? 'branch' : 'log'
    const high = this.slideFirst ? 'root' : 'branch'
    this.put(low, 33)
    this.items[this.items.length-1].neck=0
    this.trail(33, 0, low)
    this.put(high, 57)
    this.trail(57, 0, high)
    this.put('rock', 79)
    this.items[this.items.length-1].passage=this.guideLane
    this.trail(79, this.guideLane, 'rock', 'gem')
    for(let d=88;d<100;d+=3)this.put('coin',d,this.guideLane,.88)
    this.put('gap', 106.5)
    this.trail(106.5, this.guideLane, 'gap')
    this.fork(130, this.guideLane)
    this.items.sort((a, b) => a.s - b.s)
  }

  // The paths diverge for a single choice and converge before the next bend.
  private fork(center:number, side:number){
    for(let i=-4;i<=4;i++){
      if(Math.abs(i)===4)this.put('coin',center+i*2.5,0,.88)
      else for(const lane of [side,-side]){
        this.put(i!==0?'coin':lane===side?'double':'shield',center+i*2.5,lane,.88)
      }
    }
  }

  private crossing(start:number,kind:Crossing){
    if(kind==='fork'){
      // The wooden route and the cable are spatially separate. Only the
      // rider can reach the three gems, including with a coin magnet.
      for(let d=8;d<=88;d+=4){
        const y=d===bridgeBreak?2.36:.88
        this.put('coin',start+d,-1,y)
      }
      for(let d=10;d<=90;d+=4){
        this.put(d===22||d===50||d===82?'gem':'coin',start+d,1,.88+rideHeight('zip',d))
      }
    }else{
      for(let d=6;d<=90;d+=3){
        this.put(d===48?'gem':'coin',start+d,0,.88+rideHeight('vine',d))
        if(d===12||d===69)this.items[this.items.length-1].neck=0
      }
    }
  }

  private ledge(start: number) {
    // All three lanes merge. Leave the first nine metres and the exit clear.
    const obstacle = this.previous === 'log' ? 'root' : 'log'
    this.previous = obstacle
    this.put(obstacle, start + 24)
    this.trail(start + 24, 0, obstacle, 'gem')
    for (const d of [3,6,9,12,36,39,42,45]) this.put('coin',start+d,0,.88)
  }

  private chute(start: number, side: number) {
    // First dodge outwards, then steer back to the middle on the open lake.
    const first = this.previous === 'rock' ? 'pillar' : 'rock'
    this.put(first, start+12)
    if(this.biome(start-1)==='lake')this.items[this.items.length-1].neck=side
    this.put(first, start+12, -side)
    this.trail(start+12, side, first, 'gem')
    const last = first === 'rock' ? 'pillar' : 'rock'
    this.put(last, start+36, side)
    if(this.biome(start-1)!=='lake')this.items[this.items.length-1].neck=0
    this.put(last, start+36, -side)
    this.trail(start+36, 0, last, 'gem')
    this.previous = last
  }

  // The choice is made before the first route-specific pickup comes into
  // range. Replace only this stretch, leaving the seeded route ahead intact.
  choosePath(side:Path){
    if(this.route===side)return
    if((this.route||-1)!==side){
      for(let i=this.items.length-1;i>=0;i--){
        const d=this.items[i].s-this.divideStart
        if(d>60&&d<180)this.pool.push(...this.items.splice(i,1))
      }
      this.pathItems(side)
      this.items.sort((a,b)=>a.s-b.s)
    }
    this.route=side
  }

  private leapTrail(at:number,lane:number,prize:Prize){
    const {seconds,rise}=jumpArc(breakWidth(at))
    for(let i=-4;i<=4;i++){
      const d=i*2.7
      const arc=Math.max(0,1-(2*d/(seconds*pace(this.divideStart+at)))**2)
      this.put(i===0?prize:'coin',this.divideStart+at+d,lane,.88+rise*arc)
    }
  }

  private pathItems(side:Path){
    const begin=this.divideStart
    const lane=this.seed&32?1:-1
    const line=(d:number,x:number,kind:Hazard)=>{
      this.put(kind,begin+d)
      if(d===120)this.items[this.items.length-1].neck=x
      this.trail(begin+d,x,kind,'gem')
    }
    if(side<0){
      const first=this.seed&16?'roller':'grate'
      line(87,0,first)
      line(120,lane,'pendulum')
      line(153,0,first==='grate'?'roller':'grate')
      this.put('shield',begin+167,0,.92)
    }else{
      for(const {at} of breaks.slice(0,2)){
        this.put('breach',begin+at)
        this.leapTrail(at,0,'gem')
      }
      line(120,0,'roller')
      for(const d of [103,108,132,137])this.put('gem',begin+d,0,.94)
    }
  }

  private divide(){
    const begin=this.divideStart
    // Snapshot scenery independently of the recycled collision objects.
    const index=this.items.length,serial=this.serial
    const snapshot=()=>this.items.slice(index).filter(o=>!hazard(o.kind)).map(o=>({...o}))
    this.pathItems(1)
    this.trails[1]=snapshot()
    this.pool.push(...this.items.splice(index))
    this.serial=serial
    this.pathItems(-1)
    this.trails[-1]=snapshot()
    for(const [from,to] of [[3,60],[180,264],[296,327],[357,377]]){
      for(let d=from;d<=to;d+=3){
        const lane=d>=296&&d<=320?(this.seed&4?1:-1):0
        this.put('coin',begin+d,lane,.88)
        if(d===219||d===296)this.items[this.items.length-1].passage=lane
        if(d===54||d===357)this.items[this.items.length-1].neck=0
      }
    }
    for(const o of this.items){
      const d=o.s-begin
      if((d>30&&d<=60)||(d>=180&&d<210)){
        const copy={...o}
        this.trails[1].push(copy)
        this.trails[-1].push(copy)
      }
    }
    for(const {at} of breaks.slice(2)){
      this.put('breach',begin+at)
      this.leapTrail(at,0,'gem')
    }
    this.previous='breach'
    this.items.sort((a,b)=>a.s-b.s)
  }

  private straight(k: number) {
    const start=this.start(k)
    const destination=this.legs[k]?.expedition
    const end=this.start(k+1)-(destination?expeditionLength:0)
    const sign = (k < 2 ? this.seed & 8 : hash((k >>> 1) ^ this.seed ^ 0x8333) % 2) ? 1 : -1
    // Teach both directions before the full bank. Vary later bends without
    // drawing from the obstacle generator or changing the turn timing.
    const degrees=banks[k<3?k:1+(hash(this.seed^k^0xa3f1)&1)]
    this.turns.push({ s: start + 24, degrees, dir: k % 2 ? (sign === 1 ? -1 : 1) : sign, accepted: false })
    for (let offset = 6; offset < 44; offset += 3) this.put('coin', start + offset, 0, .88)

    if(k===0){this.divide();return}
    let state = hash(this.seed ^ k ^ 0x98e7)
    const rand = () => (state = hash(state + 1)) / 0x100000000
    const choose = <T>(list: T[]) => list[Math.floor(rand() * list.length)]
    const first = start + district
    if(first===this.tideStart){
      // Each marker stays in the simulation even after its gem is taken.
      const order=[-1,0,1]
      if(state&8)order.reverse()
      const shift=state%3
      for(let j=0;j<3;j++){
        const lane=order[(j+shift)%3],at=refuges[j]
        for(let d=-54;d<=27;d+=3){
          this.put(d===0||d===12?'gem':'coin',first+at+d,lane,.91)
          if(!d)this.items[this.items.length-1].passage=lane
        }
        for(let d=33;d<=(j===2?108:90);d+=3)this.put(d===51?'gem':'coin',first+at+d,d<45?lane:0,.9)
      }
      return
    }
    const available = end - first
    // Slots are deliberately independent. Each includes its own departure and
    // recovery margin, even when two blockers require a full two-lane crossing.
    const spacing = 23 + 4 * Math.exp(-start / 450)
    const special=k<this.legs.length
    const slots = special ? available / 24 : Math.floor(available / spacing)
    const width = available / slots
    // Rotate four movement patterns. A separate stream keeps scenery stable.
    const pattern = special ? (hash(this.seed ^ 812) + k) % 4 : hash(this.seed ^ k ^ 812) % 4
    // Alternate two and three constrictions, always at least 96 m apart.
    const windows=hash(this.seed ^ k ^ 319)
    const triple=!special&&(k-this.legs.length)%2===1
    const early=triple?0:2*(windows&1),late=triple?8:6+2*((windows>>>1)&1)
    const mirror = hash(this.seed ^ k ^ 842) & 1 ? 1 : -1
    const regular = Array.from({length:slots},(_,i)=>i).filter(i=>{
      const zone=this.biome(first+(i+.5)*width)
      return zone!=='ridge' && zone!=='lake' && zone!=='fork' && zone!=='swing'
    })
    const giftSlot = regular.length ? choose(regular) : -1
    for (let i = 0; i < slots; i++) {
      // Shift pairs together so short runs alternate with breathing space.
      const offset = special ? 0 : Math.min(3, (width - 23) * .5)
      const center = first + (i + .5) * width + (i%2 ? -offset : offset)
      const area = this.biome(center)
      if(area==='stairs'){
        for(let j=-3;j<=3;j++)this.put(j===0?'gem':'coin',center+3*j,0,.88)
        continue
      }
      if(area==='fork'||area==='swing'){
        if(sectionOffset(this,center)<24)this.crossing(first+i*width,area)
        continue
      }
      if (area === 'ridge' || area === 'lake') {
        if (i%2 === 0) {
          if (area === 'ridge') this.ledge(first+i*width)
          else this.chute(first+i*width,sectionOffset(this,center)<48?mirror:-mirror)
        }
        continue
      }
      const span=this.items.find(o=>o.passage!==undefined && center>o.s && center<passageStart(o.s)+spanLength+2)
      if(span){
        this.trail(center,span.passage!,null,i===giftSlot?choose(bonuses):'gem')
        continue
      }
      if((area==='wild'&&(i===early||i===late||triple&&i===4))
        ||(area==='bridge'&&sectionOffset(this,center)<24)){
        const step=i===early?0:i===late&&triple?2:1
        const lane=lanes[((windows>>>2)%3+step*(1+(windows>>>7)%2))%3]
        const kind=this.previous==='rock'?'pillar':'rock'
        const firstBlock=this.items.length
        for(const x of lanes)if(x!==lane){
          this.put(kind,center,x)
        }
        this.items[firstBlock].passage=lane
        this.previous=kind
        this.trail(center,lane,kind,i===giftSlot?choose(bonuses):'gem')
        continue
      }
      if(pattern===3 && i===Math.floor(slots/2) && i!==giftSlot){
        this.fork(center,mirror)
        continue
      }
      const sacred = area === 'temple' || area === 'cave'
      const block = sacred ? 'pillar' : 'rock'
      const choices: Hazard[] = [block, block, sacred ? 'gate' : 'branch', sacred ? 'log' : 'root']
      if (area !== 'hill') choices.push('gap')
      if (area === 'bridge') choices.push('log', 'gap')
      const randomKind = choose(choices.filter(v => v !== this.previous))
      const leap = sacred ? 'log' : 'root'
      const duck = sacred ? 'gate' : 'branch'
      const slalom = pattern===0 && i%4!==3
      let kind:Hazard = randomKind
      if(slalom)kind = this.previous===block ? (block==='rock'?'pillar':'rock') : block
      if(pattern===1)kind = i%2 ? duck : leap
      if(pattern===2 && i%3!==2)kind = i%3 && choices.includes('gap') ? 'gap' : leap
      if(kind===this.previous)kind=randomKind
      this.previous = kind
      const s = kind === 'gap' ? 3 * Math.floor(center / 3) + 1.5 : center
      let lane = slalom ? mirror * (i%4-1) : pattern===1 ? mirror * [0,1,0,-1][i%4] : choose(lanes)
      if (kind === 'rock' || kind === 'pillar') {
        const free = lanes.filter(x => x !== lane)
        const blocked = choose(free)
        this.put(kind, s, blocked)
        // Keep the entire span on one straight stretch of ordinary paving.
        if (['falls','cliff','cave','temple','hill'].includes(area) && passageStart(s)%48<=18)
          this.items[this.items.length-1].passage=lane
        if (slalom || rand() < .18 + .52 * Math.min(1, s / 1300)) this.put(kind, s, free.find(x => x !== blocked)!)
      } else {
        this.put(kind,s)
        // The jump/slide is already cued at the entrance. Keep the line straight.
        if (kind!=='gap' && ['falls','cliff','temple','cave','hill'].includes(area) && passageStart(s)%48<=18){
          lane=0
          this.items[this.items.length-1].passage=lane
        }
      }
      let prize: Prize = rand() < .24 ? 'gem' : 'coin'
      if (i === giftSlot || (slots >= 8 && i === (giftSlot + 4) % slots)) {
        prize = this.previousBonus = choose(bonuses.filter(v => v !== this.previousBonus))
      }
      this.trail(s, lane, kind, prize)
    }
    if(destination)this.expeditionRun(end,destination)
    this.items.sort((a, b) => a.s - b.s)
  }
}
