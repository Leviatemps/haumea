import {valley} from './relief'
import {sectors,expeditions,drop,type Expedition,type Region} from './expedition'
import {rideHeight,type Crossing} from './crossing'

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
  horizon: 216,
  duration: { magnet: 8, shield: 18, boost: 4, double: 10, star: 7 },
} as const

export type Bonus = keyof typeof RULES.duration
export type Prize = 'coin' | 'gem' | Bonus
export type Hazard = 'rock' | 'pillar' | 'log' | 'root' | 'branch' | 'gate' | 'gap'
export type Kind = Prize | Hazard
export type Biome = 'jungle' | 'temple' | 'bridge' | 'falls' | 'cliff' | 'cave' | 'stairs' | 'hill' | 'ridge' | 'lake' | Crossing | Region | 'vault'
export interface Item {
  id: number
  kind: Kind
  s: number
  x: number
  y: number
  taken: boolean
  key?:boolean
  shard?:boolean
  passage?:number // safe lane, including zero, on the entrance obstacle
}
export interface Turn {
  s: number
  dir: 1 | -1
  accepted: boolean
}

export function hazard(kind: Kind): kind is Hazard {
  return kind === 'rock' || kind === 'pillar' || kind === 'log' || kind === 'root'
    || kind === 'branch' || kind === 'gate' || kind === 'gap'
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
// Six metres of approach, six of single file, six of recovery.
export function constriction(d:number){
  return Math.max(0,Math.min(1,d/6,(18-d)/6))
}
export const ridgeStart = 9, ridgeEnd = 39
export function onLedge(s:number) {
  const offset=s%district
  return offset>=ridgeStart && offset<ridgeEnd
}
const openings: Biome[][] = [
  ['jungle','temple','bridge'], ['jungle','falls','cliff'],
  ['jungle','cave','bridge'], ['jungle','cliff','falls'],
  ['jungle','temple','cave'], ['jungle','falls','bridge']
]
const lanes = [-1, 0, 1]
const bonuses = Object.keys(RULES.duration) as Bonus[]

/** A turn occupies the middle of a flat 48-metre district. Every second turn
 * restores the initial heading, so the path can never cross an old straight.
 */
export class Course {
  readonly items: Item[] = []
  readonly turns: Turn[] = []
  private pool: Item[] = []
  private districts = new Map<number, Biome[]>()
  private serial = 0
  private next = 0
  private previous: Hazard = 'gap'
  private previousBonus: Bonus = 'double'
  private seed = 0
  private opening = openings[0]
  get slideFirst() { return Boolean(this.seed & 128) }
  get guideLane() { return this.seed & 2 ? 1 : -1 }

  constructor(readonly peaks=false,readonly expedition:Expedition|null=null) {}

  reset(seed: number) {
    this.seed = seed >>> 0
    this.opening = this.expedition ? [...sectors[this.expedition],'temple'] : this.peaks ? ['jungle','fork','swing'] : openings[hash(this.seed ^ 917) % openings.length]
    this.next = this.serial = 0
    this.previous = 'gap'
    this.previousBonus = 'double'
    this.pool.push(...this.items)
    this.items.length = this.turns.length = 0
    this.districts.clear()
    this.prologue()
    this.extend(0)
  }

  private start(k: number) {
    // Keep room for the four legacy sections around the lake and two new ones.
    return 3 + 6*k + (k%3===0?0:k%3===1?1:hash(this.seed^k)%2)
  }

  private districtList(k: number) {
    const cached = this.districts.get(k)
    if (cached) return cached
    const n = this.start(k + 1) - this.start(k) - 2
    const result: Biome[] = ['jungle']
    const set: Biome[] = ['temple', 'falls', 'cliff', 'cave', 'bridge']
    let r = hash(0x9e3779b9 ^ this.seed ^ k)
    // Keep an ascent and descent paired. All turns then sit on the same datum.
    const lake = k % 3 === 0
    const ridge = k === 0 || k % 3 === 2
    const climbing = lake || (n>=4 && r % 5 < 2)
    if (climbing) result.push('stairs')
    if (ridge) result.push('ridge')
    // An early first descent, then different approaches to the lake.
    if (k === 0) result.push('lake','fork')
    else if(k%3===1) result.push('swing')
    else if(lake) result.push('fork')
    while (result.length < n - Number(climbing && k !== 0)) {
      r = hash(r + 1)
      result.push(set.splice(r % set.length, 1)[0])
    }
    if (climbing && k !== 0) result.push(lake ? 'lake' : 'hill')
    result.push(...sectors[expeditions[k%3]])
    if (this.districts.size >= 8) this.districts.delete(this.districts.keys().next().value!)
    this.districts.set(k, result)
    return result
  }

  private districtAt(j: number) {
    let k = Math.floor((j - 3) / 6)
    if (j < this.start(k)) k--
    return k
  }

  biome(s: number): Biome {
    if(s<0 && (this.expedition==='mine'||this.expedition==='rapids'))return 'jungle'
    const j = Math.floor(s / district)
    if (j < 3) return this.opening[Math.max(0, j)]
    const k = this.districtAt(j)
    return this.districtList(k)[j - this.start(k)]
  }

  height(s:number):number{
    // Each river loses 4.8 m. Subsequent ground retains that offset.
    const j=Math.floor(s/district)
    const k=j<3?0:this.districtAt(j)
    const intro=this.expedition==='rapids'?drop(s):0
    const river=k%3===2?drop(s-(this.start(k+1)-2)*district):0
    return this.ground(s)-intro-4.8*Math.floor(k/3)-river
  }

  private ground(s: number): number {
    const j = Math.floor(s / district)
    if(j<3&&!this.expedition&&!this.peaks)return valley(s)
    if (j < 2) return 0
    const t = s / district - j
    const kind = this.biome(s)
    if (kind === 'stairs') return 4.8 * t
    if (kind === 'hill') return 4.8 * (1 - t)+1.8*Math.sin(2*Math.PI*t)
    if (kind === 'lake') {
      const d=t*48
      return d<12?4.8-.2*d:d<18?2.4-.06*(d-12):Math.max(0,(24-d)*.34)
    }
    let level = 0
    if (j >= 3 && kind !== 'jungle' && j<this.start(this.districtAt(j)+1)-2) {
      const k = this.districtAt(j)
      const districts = this.districtList(k)
      const lake = districts.indexOf('lake')
      if (districts[1] === 'stairs' && (lake < 0 || j - this.start(k) < lake)) level = 4.8
    }
    if(kind==='cliff'||kind==='falls')return level-3.8*Math.sin(Math.PI*t)**2
    return kind === 'bridge' ? level - 1.84 * t * (1 - t) : level
  }

  extend(s: number) {
    const cutoff = s - RULES.trail
    while (this.items.length && this.items[0].s < cutoff) this.pool.push(this.items.shift()!)
    while (this.turns.length && this.turns[0].s < cutoff) this.turns.shift()
    while (this.start(this.next) * district <= s + RULES.horizon) {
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
      obj.key = obj.shard = false
      obj.passage=undefined
      this.items.push(obj)
    } else this.items.push({ id, kind, s, x, y, taken: false })
  }

  // The arc is sampled in seconds, so collecting a trail demonstrates jump timing
  // both at the slow starting pace and when the speed has reached its limit.
  private trail(s: number, lane: number, kind: Hazard|null, prize: Prize = 'coin') {
    const leap = kind === 'log' || kind === 'root' || kind === 'gap'
    const duck = kind === 'branch' || kind === 'gate'
    const spacing = Math.max(2.15, pace(s) * .165)
    for (let t = -3; t <= 3; t++) {
      const dt = t * spacing / pace(s)
      const arc = 1 - (dt * 2 / RULES.jumpTime) ** 2
      const y = leap ? .88 + RULES.jumpHeight * Math.max(0, arc)
        : duck && Math.abs(t) <= 1 ? .48 : .88
      // Keep the doorway clear and put its reward just beyond the lintel.
      if (duck && t === 0) continue
      this.put(t === (duck ? 2 : 0) ? prize : 'coin', s + t * spacing, lane, y)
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
      this.put('gem',start+50,side,1.44)
      this.items[this.items.length-1].shard=true
      jump(60,0,'branch')
      block(82,-side,narrow)
      for(const item of this.items){
        if(item.kind==='gem' && item.s>start+60 && item.s<=start+82)item.shard=true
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
    }else{
      this.trail(start+12,side,null,'gem')
      jump(36,side,'log')
      this.trail(start+60,-side,null,'gem')
      jump(84,-side,'log')
    }
    // A lateral detour after the last obstacle unlocks the following hall.
    this.put('gem',start+93,0,1.08)
    this.items[this.items.length-1].key=true
  }

  private prologue() {
    if(this.expedition){
      if(this.expedition!=='volcano')for(let d=-15;d<=-6;d+=3)this.put('coin',d,0,.88)
      this.expeditionRun(0,this.expedition)
      for(let d=99;d<144;d+=3)this.put('coin',d,0,.88)
      this.items.sort((a,b)=>a.s-b.s)
      return
    }
    for (let s = 5; s <= 25; s += 2.5) this.put(s === 15 ? 'magnet' : 'coin', s, 0, .88)
    if(this.peaks){
      for(let s=28;s<44;s+=3)this.put('coin',s,0,.88)
      this.crossing(48,'fork')
      this.crossing(96,'swing')
      this.items.sort((a,b)=>a.s-b.s)
      return
    }
    const low = this.slideFirst ? 'branch' : 'log'
    const high = this.slideFirst ? 'root' : 'branch'
    this.put(low, 33)
    this.trail(33, 0, low)
    this.put(high, 57)
    this.trail(57, 0, high)
    this.put('rock', 79)
    this.items[this.items.length-1].passage=this.guideLane
    this.trail(79, this.guideLane, 'rock', 'gem')
    this.put('gap', 106.5)
    this.trail(106.5, 0, 'gap')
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
      for(const d of [9,13,17,21,25.5,30,34,38]){
        const y=Math.abs(d-25.5)<1?2.36:.88
        this.put('coin',start+d,-1,y)
      }
      for(const d of [10,15,19,23,27,31,35,39]){
        this.put(d===19||d===27||d===35?'gem':'coin',start+d,1,.88+rideHeight('zip',d))
      }
    }else{
      for(let d=6;d<=42;d+=3)this.put(d===24?'gem':'coin',start+d,0,.88+rideHeight('vine',d))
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
    this.put(first, start+12, -side)
    this.trail(start+12, side, first, 'gem')
    const last = first === 'rock' ? 'pillar' : 'rock'
    this.put(last, start+36, side)
    this.put(last, start+36, -side)
    this.trail(start+36, 0, last, 'gem')
    this.previous = last
  }

  private straight(k: number) {
    const start = this.start(k) * district
    const end = (this.start(k + 1)-2) * district
    const sign = (k < 2 ? this.seed & 8 : hash((k >>> 1) ^ this.seed ^ 0x8333) % 2) ? 1 : -1
    this.turns.push({ s: start + 24, dir: k % 2 ? (sign === 1 ? -1 : 1) : sign, accepted: false })
    for (let offset = 6; offset < 44; offset += 3) this.put('coin', start + offset, 0, .88)

    let state = hash(this.seed ^ k ^ 0x98e7)
    const rand = () => (state = hash(state + 1)) / 0x100000000
    const choose = <T>(list: T[]) => list[Math.floor(rand() * list.length)]
    const first = start + district
    const available = end - first
    // Slots are deliberately independent. Each includes its own departure and
    // recovery margin, even when two blockers require a full two-lane crossing.
    const spacing = 23 + 4 * Math.exp(-start / 450)
    const route = this.districtList(k)
    const special = route.some(z=>z==='ridge'||z==='lake'||z==='fork'||z==='swing')
    const slots = special ? available / 24 : Math.floor(available / spacing)
    const width = available / slots
    // Rotate four movement patterns. A separate stream keeps scenery stable.
    const pattern = (hash(this.seed ^ 812) + k) % 4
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
      if(area==='fork'||area==='swing'){
        if(i%2===0)this.crossing(first+i*width,area)
        continue
      }
      if (area === 'ridge' || area === 'lake') {
        if (i%2 === 0) {
          if (area === 'ridge') this.ledge(first+i*width)
          else this.chute(first+i*width,mirror)
        }
        continue
      }
      if(pattern===3 && i===Math.floor(slots/2) && i!==giftSlot){
        this.fork(center,mirror)
        continue
      }
      const sacred = area === 'temple' || area === 'cave' || area === 'stairs'
      const block = sacred ? 'pillar' : 'rock'
      const choices: Hazard[] = [block, block, sacred ? 'gate' : 'branch', sacred ? 'log' : 'root']
      if (area !== 'stairs' && area !== 'hill') choices.push('gap')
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
        if (['falls','cliff','cave','temple','jungle','stairs','hill'].includes(area) && passageStart(s)%48<=30)
          this.items[this.items.length-1].passage=lane
        if (slalom || rand() < .18 + .52 * Math.min(1, s / 1300)) this.put(kind, s, free.find(x => x !== blocked)!)
      } else {
        this.put(kind,s)
        // The jump/slide is already cued at the entrance. Keep the line straight.
        if (kind!=='gap' && ['falls','cliff','temple','cave'].includes(area) && passageStart(s)%48<=30){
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
    this.expeditionRun(end,expeditions[k%3])
    this.items.sort((a, b) => a.s - b.s)
  }
}
