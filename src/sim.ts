import {immersion,tideSpeed} from './sim/tides'
import {neckLength,neckStart,squeeze,loopSqueeze} from './sim/narrow'
import {breakWidth,decisionEnd,downhillEnd,jumpArc,sideOffset,splitEnd} from './sim/divide'
import {PracticeDuel,duelSpeed,dodgeDuration,actionCue} from './sim/duels'
import {bank,halfTurn,winding} from './sim/relief'
import {approach,landing as boardEnd,takeoff as boardStart} from './sim/transfer'
import {collapse,remaining} from './sim/tempest'
import {region,type Expedition} from './sim/expedition'
import {bridgeBreak,catchUntil,chooseUntil,landing,latch,launch,rideHeight,spanEnd,type Ride} from './sim/crossing'
import { Course, RULES, hazard, pace, sectionOffset, spanLength, passageStart, constriction, district, type Bonus, type Item, type Turn } from './sim/course'
export { RULES, hazard, type Biome, type Bonus, type Hazard, type Item, type Kind, type Prize, type Turn } from './sim/course'

export type Action = 'left' | 'right' | 'up' | 'down'
export type Pose = 'run' | 'jump' | 'fall' | 'slide' | 'roll' | 'hit' | 'death' | Ride
export type Reason = 'miss' | 'gap' | 'hit'
export interface SimEvent {
  type: 'jump' | 'slide' | 'roll' | 'land' | 'lane' | 'turn' | 'save' | 'hurt' | 'death' | 'crack' | 'roar' | 'bonus' | 'pickup' | 'pursuit' | 'escape'
  item?: Item
}

const step = RULES.step
const bonusKeys = Object.keys(RULES.duration) as Bonus[]
const clamp = (x: number) => Math.max(-1, Math.min(1, x))
const invulnerability = .48

/**
 * Deterministic gameplay kernel, independent of the renderer's frame rate.
 * Input, movement and collisions all use the same local track coordinates.
 */
export class Sim {
  private course: Course
  private duel?:PracticeDuel
  practice=-1
  get arena(){return this.duel?.arena(this.s)}
  get strike(){return this.arena?.attacks.find(o=>hazard(o.kind)&&o.s>=this.s)}
  victory=0
  get local(){return this.duel?.local(this.s)??this.s}
  path: 'bridge'|'zip'|null = null
  grabbed=false
  private takeoff=0
  private crossingStart=-1
  // A fork can be selected on the approach. A neutral runner follows the
  // wooden bridge. Once on a crossing, lateral input cannot walk on air.
  get crossing(){
    const area=this.biome(this.s)
    if(area==='fork'||area==='swing')return area
    if(this.s%district>=40 && this.biome(this.s+8)==='fork')return 'fork'
    return null
  }
  get section(){return sectionOffset(this,this.s)}
  get progress(){
    const d=this.s%district
    return this.crossing==='fork'&&this.biome(this.s)!=='fork'?d-48:this.section
  }
  get ride():Ride|null{
    if(this.crossing==='swing')return 'vine'
    return this.crossing==='fork'&&this.path==='zip'?'zip':null
  }
  get onRope(){
    const ride=this.ride
    return ride && this.grabbed && !this.dead && this.progress>=latch(ride) && this.progress<=spanEnd(ride)?ride:null
  }
  private events: SimEvent[] = []
  private fraction = 0
  private points = 0
  private laneVelocity = 0
  // Account for lateral travel without speeding up the simulation.
  get strideSpeed(){return Math.min(this.speed+4,Math.hypot(this.speed,this.laneVelocity))}
  private air = 0
  private sideAt = -Infinity
  private sideDir = 0
  private spinAt = -Infinity
  private spinDir = 0

  // Accept either key order. A later dodge cannot reverse a turn in progress.
  private trySpin() {
    if (!this.air || this.diving || this.air > .18 || this.time-this.sideAt > .18) return
    if (this.time-this.spinAt < .6) return
    this.spinAt=this.time
    this.spinDir=this.sideDir
    this.sideAt=-Infinity
  }
  get spinYaw() {
    const t=(this.time-this.spinAt)/.6
    if (!this.air || this.dead || t>=1) return 0
    return -this.spinDir*2*Math.PI*t*t*(3-2*t)
  }
  lastDoubleLanding=-Infinity
  private secondFrom: number | null = null
  private duck = 0
  get slideRemaining(){return this.duck}
  private diving = false
  private buffer = 0
  private streakTime = 0
  private grace = 0
  private unsupported = 0
  private lastTurn: Turn | undefined
  private fallTime = 0

  seed: number
  time = 0
  s = 0
  x = 0
  y = 0
  lean = 0
  lane = 0
  speed: number = RULES.startSpeed
  elapsed = 0
  pose: Pose = 'run'
  hearts=3
  dead = false
  reason: Reason | null = null
  combo = 0
  coins = 0
  buffs: Record<Bonus, number> = { magnet: 0, shield: 0, boost: 0, double: 0, star: 0 }

  private bridgeClean=true
  secret=false
  get escapeStart(){return this.course.escape+this.s-this.local}
  get escapeTemple(){return !this.arena&&this.local>=this.course.escape&&this.local<this.course.escape+48}
  get tideStart(){return this.practice>=0?Infinity:this.course.tideStart}
  spiralPractice:boolean|'marees'|'cascades'=false
  get spiralStart(){return this.practice>=0?Infinity:this.course.spiralStart}
  get loopStart(){return this.divideStart+444}
  get coaster(){return !this.arena&&this.course.coaster(this.local)}
  get warning(){
    if(this.arena)return
    for(const o of this.items){
      const t=remaining(this,o.s)
      if(t>2.65)break
      if(t>.12&&hazard(o.kind)&&collapse(this,o))return o
    }
  }
  vault=-100
  treasure=0
  crystals=0
  private ramp=false
  private longJump?:ReturnType<typeof jumpArc>
  get divideStart(){return this.practice>=0?Infinity:this.course.divideStart}
  get otherTrail(){return this.course.otherTrail}
  get branch(){return this.course.route}
  get choosing(){const d=this.s-this.divideStart;return d>=0&&d<decisionEnd}
  get nextTrap(){
    const d=this.s-this.divideStart
    if(d<48||d>downhillEnd)return
    return this.items.find(o=>o.s>=this.s&&o.s<this.divideStart+downhillEnd&&!o.taken&&hazard(o.kind))
  }
  get zone(){return region(this.biome(this.s))}
  departX=0
  get lead(){return this.expedition==='mine'||this.expedition==='rapids'?approach:0}
  get metres(){return this.s+this.lead}
  pressure=0
  get danger(){return this.dead?0:Math.max(this.arena||this.chase?1:0,Math.min(1,this.pressure/2))}
  winding(s:number){
    const d=s-this.divideStart
    if(d>=0&&d<splitEnd)return sideOffset(d,this.branch||-1)
    return this.peaks||this.expedition?0:winding(s,this.seed)
  }
  heading(s:number){return Math.atan((this.winding(s+1)-this.winding(s-1))*.5)}
  get bank(){
    for(const t of this.turns)if(Math.abs(t.s-this.s)<halfTurn)return bank(t.dir,this.s-t.s,t.degrees)
    return 0
  }
  // The recurring pursuit is limited to the halfway mark of each kilometre.
  get chaseDistance(){return this.metres%1000-500}
  get chase(){return !this.arena&&this.chaseDistance>=0&&this.chaseDistance<58&&!this.dead}
  get unusual(){return (Math.imul(Math.floor(this.metres/500)^this.seed,0x4f2398df)>>>0)%5===0}
  get current(){
    if(this.zone!=='rapids')return 0
    const d=this.s%48
    return .52*Math.sin(Math.PI*d/24)*Math.sin(Math.PI*d/48)
  }
  get world(){return this.expedition??(this.peaks?'peaks':'classic')}
  constructor(seed = 1403,public peaks=false,public expedition:Expedition|null=null) {
    this.course=new Course(peaks,expedition)
    this.seed = seed
    this.reset(seed)
  }

  select(peaks:boolean,expedition:Expedition|null,practice=-1){
    this.spiralPractice=false
    this.practice=practice
    this.peaks=peaks
    this.expedition=expedition
    this.course=new Course(peaks,expedition)
    this.reset()
  }

  get items() { return this.duel?.items??this.course.items }
  get turns() { return this.duel?.turns??this.course.turns }
  get score() { return Math.floor(this.points) }
  get multiplier() { return (1 + Math.min(4, Math.floor(this.combo / 15))) * (this.buffs.double > 0 ? 2 : 1) }
  get turnWindow() { return Math.max(18, this.speed * 1.25) }
  // The prompt should work even if followed as soon as it appears.
  // Leave the entire swept collision interval inside the motion.
  get tutorial(): Action | undefined {
    if (this.peaks || this.expedition || this.dead || this.s > 107) return
    const to = (metres:number) => (metres - this.s) / this.speed
    const jump = this.course.slideFirst ? 57 : 33
    const slide = this.course.slideFirst ? 33 : 57
    if (this.s < jump && to(jump) < .665 && !this.air) return 'up'
    if (this.s < slide && to(slide) < .76 && !this.duck) return 'down'
    if (this.s < 79 && to(79) < 1.24 && this.lane === 0) return this.course.guideLane===1?'right':'left'
    if (this.s < 106.5 && to(106.5) < .66 && !this.air) return 'up'
  }
  // Never hide a pending obstacle behind the steering cue for the next stretch.
  get neck(){
    for(const o of this.items){
      if(o.s<this.s-neckLength-3)continue
      if(o.s>this.s+this.speed*1.25)break
      if(o.neck!==undefined&&this.s<neckStart(o.s)+neckLength)return o
      if(hazard(o.kind)&&o.s>=this.s-1)return
    }
  }
  get passage(){
    for(const o of this.items){
      if(o.s<this.s-spanLength)continue
      if(o.s>this.s+this.speed*1.35)break
      if(o.passage!==undefined && this.s<passageStart(o.s)+spanLength)return o
      if(hazard(o.kind)&&o.s>=this.s-1)return
    }
  }
  get gliding() { return this.biome(this.s)==='lake' && !this.dead }
  get nextTurn() { return this.turns.find(t => t.s >= this.s - 2) }
  biome(s: number) { return s>=this.vault && s<this.vault+48?'vault' as const:this.duel?.biome(s)??this.course.biome(s) }
  place(s:number){
    if(this.duel?.arena(s))return
    return this.course.place(this.duel?.local(s)??s)
  }
  height(s: number) { return this.course.height(this.duel?.local(s)??s) }

  reset(seed = this.seed) {
    this.seed = seed >>> 0
    this.pressure=0
    this.bridgeClean=true
    this.lastDoubleLanding=-Infinity
    this.secret=false
    this.vault=-100
    this.treasure=this.crystals=0
    this.ramp=false
    this.longJump=undefined
    this.course.reset(this.seed)
    this.path=null
    this.grabbed=false
    this.crossingStart=-1
    this.takeoff=0
    this.events.length = 0
    this.sideAt=this.spinAt=-Infinity
    this.time = this.fraction = this.departX = this.x = this.y = this.lean = 0
    this.s=this.lead?-this.lead:0
    this.victory=0
    this.duel=this.practice>=0?new PracticeDuel(this.course,this.seed,this.practice):undefined
    if(this.duel){
      this.s=this.duel.encounter.start
      this.duel.extend(this.s)
    }
    this.points = this.combo = this.streakTime = this.coins = 0
    this.lane = this.laneVelocity = this.air = this.duck = this.elapsed = 0
    this.buffer = this.grace = this.unsupported = this.fallTime = 0
    this.diving = this.dead = false
    this.pose = 'run'
    this.hearts=3
    this.secondFrom=null
    this.reason = null
    this.speed = RULES.startSpeed
    if(this.spiralPractice){
      this.s=this.spiralPractice==='marees'?this.tideStart-12:this.spiralPractice==='cascades'?this.course.frontier+2*288+48+36:this.spiralStart-36
      this.course.extend(this.s)
      this.course.extend(this.s)
      this.speed=this.spiralPractice==='marees'?tideSpeed:pace(this.s)
      this.grace=this.spiralPractice==='marees'?.45:2
    }
    this.lastTurn = undefined
    for (const k of bonusKeys) this.buffs[k] = 0
  }

  drain(): SimEvent[] {
    return this.events.length ? this.events.splice(0) : []
  }

  private emit(type: SimEvent['type'], item?: Item) {
    // A snapshot survives even a long catch-up frame that recycles the item.
    if (this.events.length >= 128) this.events.shift()
    this.events.push(item ? { type, item: { ...item } } : { type })
  }

  private change(pose: Pose) {
    if (pose !== this.pose) {
      this.pose = pose
      this.elapsed = 0
    }
  }

  input(action: Action) {
    if (this.dead) return
    const d=this.s-this.divideStart
    if((action==='left'||action==='right')&&d>=0&&d<210){
      if(this.choosing){
        this.course.choosePath(action==='left'?-1:1)
        this.emit('lane')
        return
      }
      if(d<63||d>=177)return
    }
    const area=this.crossing
    if(area){
      const p=this.progress
      if(area==='fork' && p<chooseUntil && (action==='left'||action==='right')){
        if(this.path===(action==='left'?'bridge':'zip'))return
        this.path=action==='left'?'bridge':'zip'
        this.lane=this.path==='bridge'?-1:1
        this.grabbed=false
        this.emit('lane')
        return
      }
      const ride=this.ride
      if(ride && p<landing(ride)){
        if(action==='up' && !this.grabbed && p<=catchUntil(ride)){
          this.grabbed=true
          this.takeoff=Math.max(p,launch(ride))
          this.emit('turn')
        }
        return
      }
      if(area==='fork' && p<87 && (action==='left'||action==='right'))return
    }
    if (action === 'left' || action === 'right') {
      const dir = action === 'right' ? 1 : -1
      const turn = this.nextTurn
      if (turn && !turn.accepted && turn.s - this.s <= this.turnWindow && turn.dir === dir) {
        if(turn.s-this.s<this.speed*.23)this.alert()
        turn.accepted = true
        this.emit('turn')
        return
      }
      this.sideAt=this.time
      this.sideDir=dir
      this.trySpin()
      const target = clamp(this.lane + dir)
      if (target !== this.lane) {
        this.lane = target
        this.emit('lane')
      }
    } else if (this.gliding) {
      if(action==='up'&&(96-this.section)/this.speed<.12)this.buffer=.16
      if(action==='down')this.buffer=0
      return
    } else if (action === 'up') {
      if(this.air>0){
        if(this.secondFrom===null&&!this.diving)this.jump(this.y)
        // A tap within the last six simulation ticks queues a ground jump.
        else if(!this.diving&&!this.arena&&this.air>=RULES.jumpTime-.05)this.buffer=.06
        return
      }
      if (this.duck > 0 && this.elapsed < .18) this.buffer = RULES.inputGrace
      else this.jump()
    } else {
      this.buffer = 0
      if (this.air > 0) this.diving = true
      else if (this.duck <= 0) this.slide(false)
      else if (this.pose === 'slide' && this.elapsed > .16) this.slide(true)
    }
  }

  private jump(from:number|null=null) {
    if(from===null)this.spinAt=-Infinity
    this.secondFrom=from
    this.elapsed=0
    const next=this.nextTrap
    this.longJump=from===null&&next?.kind==='breach'&&(next.s-this.s)/this.speed<1.17?
      jumpArc(breakWidth(next.s-this.divideStart)):undefined
    this.ramp=this.zone==='rapids' && this.s%48>=21 && this.s%48<35
    this.duck = this.buffer = this.unsupported = 0
    this.air = Number.EPSILON
    this.diving = false
    this.trySpin()
    this.change('jump')
    this.emit('jump')
  }

  private slide(roll: boolean) {
    this.duck = roll ? RULES.rollTime : this.arena ? dodgeDuration : RULES.slideTime
    const pose = roll ? 'roll' : 'slide'
    this.change(pose)
    this.emit(pose)
  }

  update(dt: number) {
    if (!(dt > 0) || !Number.isFinite(dt)) return
    this.fraction += dt
    while (this.fraction + 1e-10 >= step) {
      this.fraction -= step
      this.elapsed += step
      if (this.dead) {
        this.fallTime += step
        if (this.reason === 'hit') {
          if (this.elapsed >= .18) this.change('death')
          this.y = Math.max(0, this.y - 7 * step)
        } else this.y = Math.max(-30, this.y - (3 + 22 * this.fallTime) * step)
      } else this.tick()
    }
    this.animateHazards()
  }

  private animateHazards() {
    for (const item of this.items) {
      if(this.duel&&item.id<0)continue
      if (item.kind === 'gate') {
        item.y = .135 + .135 * Math.sin(this.time * 3.4 + item.id)
      } else if ((item.kind === 'rock'||item.kind==='pillar') && (item.s>300 || region(this.biome(item.s))==='volcano')) {
        const area = this.biome(item.s)
        if (region(area)!=='volcano' && (item.kind!=='rock'||(area!=='falls' && area!=='cliff' && area!=='hill'))) continue
        // Parameterize the last section of free fall by distance so a dropped
        // frame or a new speed bonus cannot delay landing until impact.
        // Each boulder is settled well before the swept collision interval.
        const remaining = (item.s - this.s) / pace(item.s) - 1.08 - .08 * item.x
        const t = Math.min(remaining, 2.2)
        item.y = t > 0 ? t * (24 - 4.905 * t) + 10 * (remaining - t)
          : t > -.24 ? -.17 * Math.sin(Math.PI * t / .24) : 0
      }
    }
  }

  private tick() {
    const from = this.s
    this.time += step
    if(this.pressure>0){
      this.pressure=Math.max(0,this.pressure-step)
      if(!this.pressure)this.emit('escape')
    }
    for (const k of bonusKeys) this.buffs[k] = Math.max(0, this.buffs[k] - step)
    this.grace = Math.max(0, this.grace - step)
    this.streakTime -= step
    if (this.streakTime < 0) this.combo = 0
    const arena=this.arena
    const wet = this.gliding
    const current = wet ? 1 + .14 * Math.sin(Math.PI * (this.s % district) / district) : 1
    // Alternate steep runs with a short recovery in each clear hall.
    const sector=this.biome(this.s)
    const phase=this.s%48
    const down=sector==='hill'||sector==='falls'||sector==='cliff'
    const wave=down?Math.max(0,Math.sin(phase*Math.PI/(sector==='hill'?48:24))):
      this.s>190&&(sector==='jungle'||sector==='vault')?-.68*Math.sin(phase*Math.PI/48)**2:0
    const rush=this.chase ? 1+.08*Math.sin(Math.PI*this.chaseDistance/58):1
    const grade=this.coaster?(this.height(this.s+3)-this.height(this.s-3))/6:0
    const momentum=1-Math.max(-.105,Math.min(.06,grade*.16))
    this.speed = momentum * pace(Math.max(0,this.s)) * current * (this.chase?1:1+.105*wave) * rush * (this.buffs.boost > 0 ? 1.18 : 1)
    if (this.buffs.boost > 0 || this.buffs.star > 0) this.grace = invulnerability
    if(this.practice<0)this.speed+=(tideSpeed*rush-this.speed)*immersion(this.s-this.tideStart)
    if(arena)this.speed=duelSpeed(arena.boss)
    this.s += this.speed * step
    this.victory=Math.max(0,this.victory-step)
    if(arena&&this.s>=arena.end){
      this.points+=3000
      this.victory=2.2
      this.emit('bonus')
    }
    if(arena){
      const at=this.strike
      if(at&&from<at.s-this.speed*actionCue&&this.s>=at.s-this.speed*actionCue)this.emit('crack')
    }
    this.points += (this.s - from) * 5 * this.multiplier
    const previous=from+this.lead
    const halfway=Math.floor(this.metres/1000)*1000+500
    if(!arena&&previous<halfway&&this.metres>=halfway)this.emit('roar')
    if(!arena&&previous<halfway+58&&this.metres>=halfway+58){
      this.points+=this.unusual?1500:500
      this.emit('bonus')
    }
    if (Math.floor(this.s) !== Math.floor(from)) (this.duel??this.course).extend(this.s)

    if (this.gliding) {
      if (!wet) {
        this.secondFrom=null
        this.air = this.y = this.buffer = 0
        this.diving = false
        this.slide(false)
      }
      this.duck = .09
      this.change('slide')
    } else if (wet) {
      this.duck = 0
      this.change('run')
    }
    if(!this.dead){
      if(!arena&&sector==='bridge'&&Math.floor(from/9)!==Math.floor(this.s/9))this.emit('crack')
      if(this.escapeTemple&&Math.floor(from/8)!==Math.floor(this.s/8))this.emit('crack')
      const warn=this.warning
      if(warn&&from<warn.s-this.speed && this.s>=warn.s-this.speed)this.emit('crack')
      if(this.bridgeClean&&this.path==='bridge'&&from<this.crossingStart+86&&this.s>=this.crossingStart+86){
        this.buffs.shield=Math.max(8,this.buffs.shield)
        this.emit('bonus')
      }
    }
    const d=this.s-this.divideStart
    if(d>=0&&d<splitEnd){
      if(d>=decisionEnd&&!this.branch)this.course.choosePath(-1)
      if(d<63||d>=177&&d<210)this.lane=0
      if(this.branch===1&&d>=72&&d<168&&Math.floor(from/10)!==Math.floor(this.s/10))this.emit('crack')
    }
    this.motion()
    this.platform(from)
    this.traverse(from)
    if(this.dead)return
    this.collide(from)
    if (this.dead) return
    for (const turn of this.turns) {
      if (turn.s > this.s) break
      if (turn !== this.lastTurn && turn.s + 2 < this.s && turn.s + 2 >= from) {
        this.lastTurn = turn
        if (!turn.accepted) {
          this.impact('miss')
          turn.accepted = !this.dead
        }
      }
    }
  }

  // The launch and touchdown cues are emitted just once, even on a slow frame.
  private platform(from:number){
    const edge=Math.round(this.s/48)*48
    const past=(offset:number)=>from<edge+offset&&this.s>=edge+offset
    if(!past(-boardStart)&&!past(boardEnd)&&!past(-boardEnd)&&!past(boardStart))return
    const before=region(this.biome(edge-1)),after=region(this.biome(edge))
    if(before===after)return
    if(after==='mine'||after==='rapids'){
      if(past(-boardStart)){this.crystals=0;this.emit('jump')}
      if(past(boardEnd))this.emit('land')
    }else if(before==='mine'||before==='rapids'){
      if(past(-boardEnd)){this.departX=this.x;this.emit('jump')}
      if(past(boardStart))this.emit('land')
    }
  }

  private traverse(from:number){
    const area=this.crossing
    if(!area){
      this.crossingStart=-1
      this.path=null
      this.grabbed=false
      return
    }
    const p=this.progress
    const start=Math.round(this.s-p)
    if(start!==this.crossingStart){
      this.bridgeClean=true
      this.crossingStart=start
      this.path=null
      this.grabbed=false
      this.takeoff=0
    }
    if(area==='fork' && p>=chooseUntil && !this.path){
      this.path='bridge'
      this.lane=-1
    }
    if(area==='swing' && p<=launch('vine'))this.lane=0
    if(area==='fork'&&this.path==='bridge'){
      if(from<start+13 && p>=13)this.emit('crack')
      if(Math.abs(p-bridgeBreak)<=1.3 && !this.air){this.bridgeClean=false;this.impact('gap')}
      return
    }
    const ride=this.ride
    if(!ride)return
    if(p>=catchUntil(ride) && !this.grabbed){
      this.impact('gap')
      if(this.dead)return
      this.grabbed=true
      this.takeoff=catchUntil(ride)
    }
    if(!this.grabbed||p<this.takeoff)return
    if(p<landing(ride)){
      if(from<start+this.takeoff)this.emit('jump')
      this.secondFrom=null
      this.duck=this.air=this.buffer=0
      this.diving=false
      this.y=rideHeight(ride,p,this.takeoff)
      this.change(p<latch(ride)?'jump':p<=spanEnd(ride)?ride:'fall')
    }else if(from<start+landing(ride)){
      this.y=0
      this.change('run')
      this.emit('land')
    }
  }

  private motion() {
    // Exact integration of a critically damped spring, preserving velocity on reversals.
    const goal=this.lane*RULES.lane+this.current
    const delta = this.x - goal
    const omega = 30 + Math.min(3, (this.speed-9)*.25)
    const decay = Math.exp(-omega * step)
    const temp = (this.laneVelocity + omega * delta) * step
    this.x = goal + (delta + temp) * decay
    this.laneVelocity = (this.laneVelocity - omega * temp) * decay
    const steer=this.s<136||this.biome(this.s)==='divide'?(this.heading(this.s+4)-this.heading(this.s-4))*1.65:0
    this.lean = clamp(Math.tanh(this.laneVelocity / 18)+steer)
    for (const t of this.turns) {
      const d = Math.abs(t.s - this.s)
      if (d < halfTurn) this.lean = clamp(this.lean + .32 * t.dir * Math.cos(d * Math.PI / (2*halfTurn)))
    }
    if (this.air > 0) {
      const duration=this.longJump?.seconds??(this.arena?dodgeDuration:RULES.jumpTime)
      if (this.diving && this.secondFrom===null) this.air = Math.max(this.air, duration - this.air)
      this.air += step * (this.diving ? 2.15 : 1)
      const phase = this.air / duration
      // Start the second arc at the current altitude and land on the road.
      const rise=this.longJump?.rise??(this.secondFrom===null?(this.ramp?2.16:RULES.jumpHeight):1.88)
      this.y=Math.max(0,((this.secondFrom??0)+4*rise*phase)*(1-phase))
      if (phase >= 1) {
        if(this.secondFrom!==null&&!this.diving)this.lastDoubleLanding=this.time
        this.secondFrom=null
        this.air = 0
        this.emit('land')
        if (this.diving) this.slide(true)
        else this.change('run')
        this.diving = false
      } else if (phase > .54) this.change('fall')
    } else if (this.duck > 0) {
      this.duck = Math.max(0, this.duck - step)
      if (this.duck === 0) this.change('run')
    } else if (this.pose === 'hit' && this.elapsed >= .18) this.change('run')
    if (this.buffer > 0) {
      if (!this.air && !this.gliding && (!this.duck || this.elapsed >= .18)) this.jump()
      else this.buffer -= step
    }
  }

  /** Swept longitudinal interval against each obstacle. At the maximum boosted
   * speed a substep is <26 cm, including through a dropped rendering frame.
   */
  private collide(from: number) {
    let unsupported = false
    const span=this.passage
    const neck=this.neck
    const loop=loopSqueeze(this.s-this.loopStart)
    const ridge=this.biome(this.s)==='ridge'?Math.max(0,Math.min(1,(this.section-9)/3,(87-this.section)/3)):0
    if((span||neck||loop||ridge)&&!this.air){
      const lane=span?.passage??neck?.neck??0
      const fraction=span?constriction(this.s-passageStart(span.s)):neck?squeeze(this.s-neckStart(neck.s)):loop||ridge
      const halfWidth=3.12-2.07*fraction
      if(Math.abs(this.x-lane*RULES.lane*fraction)>halfWidth){
        this.impact('gap')
        if(this.dead)return
        this.lane=lane
        this.x=lane*RULES.lane
        this.laneVelocity=0
      }
    }
    for (const item of this.items) {
      if (item.taken || item.s < from - (item.kind==='breach'?6:2)) continue
      if (item.s > this.s + 12) break
      const dx = Math.abs(item.x - this.x)
      const d = item.s - this.s
      if (!hazard(item.kind)) {
        const reach = this.duck ? 1.25 : 1.96
        const direct = d <= .62 && item.s >= from - .62 && dx <= .86
          && item.y >= this.y - .22 && item.y <= this.y + reach
        // Remember a valid touch during a jump or lane change, but leave the
        // prize on screen until the runner actually crosses its position.
        if (direct) item.inReach = true
        if (item.kind === 'coin' && d < 3.2 && d > 0 && this.buffs.magnet > 0) {
          const samePath = this.biome(item.s) !== 'fork' ||
            this.path === (item.x > 0 ? 'zip' : 'bridge')
          if (samePath) item.pullFrom ??= d
          else item.pullFrom = undefined
        }
        // A pull already in flight completes even if the bonus has expired.
        if (d <= 0 && (item.inReach || item.pullFrom !== undefined)) this.pickup(item)
        continue
      }

      if (this.grace > 0) continue
      if(item.kind==='breach'){
        if(!this.air&&Math.abs(d)<breakWidth(item.s-this.divideStart)/2-.22){
          unsupported=true
          this.unsupported+=step
          if(this.unsupported>=RULES.coyoteTime){
            item.taken=true
            this.impact('gap')
            if(!this.dead){
              // A missed jump must not deposit the runner outside the landing.
              const landing=this.items.find(o=>o.s>item.s&&o.s<=item.s+20&&(o.passage!==undefined||o.neck!==undefined))
              this.lane=landing?.passage??landing?.neck??0
              this.jump()
            }
          }
        }
      } else if (item.kind === 'gap') {
        if(item.s===106.5&&this.world==='classic'&&from<item.s&&d<=0&&this.y>=1.48){
          this.secret=true
          this.vault=144
          for(const coin of this.items)if(coin.kind==='coin'&&coin.s>=144&&coin.s<192)coin.kind='gem'
          this.points+=750
          this.emit('bonus')
        }
        // Feet can still push off for a short time after the last stone.
        if (Math.abs(d) < 1.28 && !this.air) {
          unsupported = true
          this.unsupported += step
          if (this.unsupported >= Math.min(RULES.coyoteTime,2.1/this.speed)) this.impact('gap')
        }
      } else if (item.kind === 'rock' || item.kind === 'pillar' || item.kind==='pendulum') {
        if(item.kind==='rock'&&item.id>=0&&!this.zone&&this.secondFrom!==null&&this.y>2.1)continue
        if (d <= .91 && item.s >= from - .91 && dx < 1.06) {
          this.impact('hit')
          // A collision at the mouth should not charge a second heart at the edge.
          if(!this.dead && span?.s===item.s)this.lane=span.passage!
          if(!this.dead && neck?.s===item.s)this.lane=neck.neck!
        }
      } else if (item.kind === 'log' || item.kind === 'root'||item.kind==='roller') {
        if (d <= .54 && item.s >= from - .54 && this.y < .74) this.impact('hit')
      } else if (d <= .49 && item.s >= from - .49 && !this.duck) this.impact('hit')
      if (this.dead) break
    }
    if (!unsupported) this.unsupported = 0
  }

  private pickup(item: Item) {
    item.taken = true
    if(item.shard&&++this.crystals===3)this.points+=500
    if(item.key){
      this.vault=item.s+3
      for(const o of this.items)if(o.kind==='coin'&&o.s>=this.vault&&o.s<this.vault+48)o.kind='gem'
    }
    if(item.kind==='gem' && item.s>=this.vault && item.s<this.vault+48)this.treasure++
    this.combo++
    this.streakTime = 2.35
    if (item.kind === 'coin') this.coins++
    else if (!hazard(item.kind) && item.kind !== 'gem') {
      this.buffs[item.kind] = RULES.duration[item.kind]
    }
    this.points += (item.kind === 'gem' ? 100 : item.kind === 'coin' ? 10 : 30) * this.multiplier
    this.emit('pickup', item)
  }

  private alert(){
    if(!this.pressure)this.emit('pursuit')
    this.pressure=5
  }

  private impact(reason: Reason) {
    if(this.dead || this.grace>0)return
    const shield=this.buffs.shield>0
    if(shield)this.buffs.shield=0
    else this.hearts--
    if(this.hearts>0){
      // Stay protected long enough to clear the entire collision volume.
      this.grace=shield?.85:.55
      this.combo=0
      this.alert()
      if(!this.air&&!this.duck)this.change('hit')
      this.emit(shield?'save':'hurt')
      return
    }
    this.dead = true
    this.reason = reason
    this.change(reason === 'hit' ? 'hit' : 'fall')
    this.emit('death')
  }

  /**
   * Deterministic QA pilot. Only emits legal inputs; it cannot bypass a collision,
   * change the course, or grant an item. Call before update() in a test harness.
   */
  autoplay() {
    if (this.dead) return
    const turn = this.nextTurn
    if (turn && !turn.accepted && turn.s - this.s < this.turnWindow * .65) {
      this.input(turn.dir === 1 ? 'right' : 'left')
    }
    if(this.choosing){
      if(!this.branch)this.input(this.seed&1?'right':'left')
      return
    }
    const area=this.crossing
    if(area && this.progress<89){
      if(area==='fork' && !this.path && this.progress<chooseUntil)this.input(this.seed&1?'right':'left')
      if(this.ride && !this.grabbed)this.input('up')
      if(this.path==='bridge' && this.progress<bridgeBreak && (bridgeBreak-this.progress)/this.speed<.46 && !this.air)this.input('up')
      return
    }
    let obstacle: Item | undefined
    let guide: Item | undefined
    for (const item of this.items) {
      if (item.s < this.s - 1.8) continue
      if (item.s > this.s + this.speed * 1.02) break
      if (hazard(item.kind)) obstacle ??= item
      else if (item.s >= this.s && !item.taken) guide ??= item
    }
    let target = guide?.x
    if (obstacle) {
      const remaining = (obstacle.s - this.s) / this.speed
      const hint = this.items.find(i => Math.abs(i.s - obstacle!.s) < 3.3 && !hazard(i.kind))
      if (hint && !guide?.shard) target = hint.x
      const timing=obstacle.kind==='breach'?jumpArc(breakWidth(obstacle.s-this.divideStart)).seconds/2:.46
      if (remaining > .08 && remaining <= timing && this.air === 0 && this.duck === 0) {
        switch (obstacle.kind) {
          case 'roller': case 'breach': case 'root': case 'log': case 'gap': this.input('up'); break
          case 'grate': case 'branch': case 'gate': this.input('down'); break
        }
      }
    }
    const span=this.passage
    if(span)target=span.passage!*RULES.lane
    const neck=this.neck
    if(neck)target=neck.neck!*RULES.lane
    if(this.s>=this.loopStart&&this.s<this.loopStart+60)target=0
    if (this.biome(this.s)==='ridge' && this.section < 87) target = 0
    if (target !== undefined) {
      const dx = target - this.lane * RULES.lane
      if (Math.abs(dx) > .5) this.input(dx > 0 ? 'right' : 'left')
    }
  }
}
