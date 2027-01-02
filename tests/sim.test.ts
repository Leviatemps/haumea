import {tidalIndex} from "../src/sim/tides"
import test from 'node:test'
import assert from 'node:assert/strict'
import { Sim, RULES, hazard, type Bonus, type Item, type Kind } from '../src/sim'
import { Course } from '../src/sim/course'

const approx = (x: number, y: number, tolerance = 1e-8) =>
  assert.ok(Math.abs(x - y) <= tolerance, `${x} differs from ${y}`)

function go(game: Sim, s: number, pilot = true) {
  while (game.s < s) {
    assert.equal(game.dead, false, `died at ${game.s}m, ${game.reason}`)
    if (pilot) game.autoplay()
    game.update(1 / 60)
  }
}

function place(kind: Kind, s = 2, x = 0, y = 0) {
  const game = new Sim()
  const item: Item = { kind, id: -1, s, x, y, taken: false }
  game.items.splice(0, game.items.length, item)
  return game
}

test('simulation is invariant to rendering frame rate and irregular catch-up frames', () => {
  function run(fps: number) {
    const sim = new Sim(12)
    for (let i = 0; i < fps * 5; i++) {
      if (i === fps) sim.input('left')
      if (i === fps * 2) sim.input('right')
      if (i === fps * 3) sim.input('up')
      sim.update(1 / fps)
    }
    assert.equal(sim.dead, false)
    return [sim.time, sim.s, sim.x, sim.y, sim.coins, sim.score, sim.speed, sim.drain()]
  }
  assert.deepEqual(run(24), run(144))
  assert.deepEqual(run(1), run(60))
})

test('lane locks, fast reversals, jump buffer and dive roll', () => {
  const sim = new Sim()
  sim.input('right')
  sim.input('right')
  sim.update(.12)
  assert.ok(sim.x > 1.4 && sim.x < RULES.lane)
  sim.input('left')
  sim.input('left')
  sim.update(.35)
  approx(sim.x, -RULES.lane, .02)
  sim.input('up')
  sim.update(.76)
  sim.input('up')
  sim.update(.18)
  assert.equal(sim.pose, 'jump')
  assert.ok(sim.y > .3)
  sim.update(.22)
  sim.input('down')
  sim.update(.24)
  assert.equal(sim.pose, 'roll')
  assert.equal(sim.y, 0)
  sim.update(.72)
  assert.equal(sim.pose, 'run')
})

test('idle player collides, freezes distance, enters defeat, resets without any previous state', () => {
  const sim = new Sim()
  go(sim,45,false)
  assert.equal(sim.hearts,2)
  go(sim,65,false)
  assert.equal(sim.hearts,1)
  sim.update(3)
  assert.equal(sim.hearts,0)
  assert.equal(sim.dead, true)
  assert.equal(sim.reason, 'hit')
  assert.equal(sim.pose, 'death')
  assert.ok(sim.s >= 78 && sim.s < 79)
  const score = sim.score
  const stop = sim.s
  sim.input('up')
  sim.update(1)
  assert.equal(sim.s, stop)
  assert.equal(sim.score, score)
  assert.equal(sim.drain().filter(e => e.type === 'death').length, 1)
  for (let i = 0; i < 50; i++) {
    sim.reset()
    assert.equal(sim.s, 0)
    assert.equal(sim.score + sim.multiplier, 1)
    assert.equal(sim.dead, false)
    assert.equal(sim.drain().length, 0)
    assert.equal(sim.buffs.magnet, 0)
    assert.ok(sim.items.every(i => !i.taken))
    sim.update(2)
    assert.ok(sim.coins > 0 && sim.buffs.magnet > 0)
  }
})

test('correct hazard responses, no tunnelling through short collision volumes on stalled frames', () => {
  for (const kind of ['log', 'root', 'gate', 'branch', 'rock', 'pillar', 'gap'] as const) {
    const bad = place(kind, 4)
    bad.hearts=1
    bad.update(1.2)
    assert.equal(bad.reason, kind === 'gap' ? 'gap' : 'hit')
    const good = place(kind, 4)
    good.input(kind === 'gate' || kind === 'branch' ? 'down'
      : kind === 'rock' || kind === 'pillar' ? 'left' : 'up')
    good.update(1.2)
    assert.equal(good.dead, false, kind)
    assert.ok(good.s > 10)
  }
  const lastMoment = place('gap', 2)
  lastMoment.update(.125)
  lastMoment.input('up')
  lastMoment.update(.9)
  assert.equal(lastMoment.dead, false)
})

test('bonus effects, score growth, shield consumption and off-lane attraction', () => {
  const timed = Object.keys(RULES.duration) as Bonus[]
  for (const kind of timed) {
    const game = place(kind, 1, 0, .9)
    game.update(.25)
    assert.ok(game.buffs[kind] > 0)
    assert.equal(game.drain().filter(e => e.item?.kind === kind).length, 1)
    if (kind === 'boost') assert.ok(game.speed > 10)
    if (kind === 'double') assert.equal(game.multiplier, 2)
    if (kind === 'magnet') {
      game.items.push({ id: -2, kind: 'coin', s: game.s+game.speed*.3, x: -RULES.lane, y: 1.8, taken: false })
      game.update(.25)
      assert.equal(game.coins, 0)
      game.update(.1)
      assert.equal(game.coins, 1)
    }
    if (kind === 'star' || kind === 'shield' || kind === 'boost') {
      game.items.push({ id: -3, kind: 'rock', s: 5, x: 0, y: 0, taken: false })
      game.update(.55)
      assert.equal(game.dead, false)
      assert.equal(game.buffs.shield, 0)
      assert.equal(game.drain().filter(e => e.type === 'save').length, Number(kind === 'shield'))
    }
    game.update(RULES.duration[kind])
    assert.equal(game.buffs[kind], 0)
  }
  const game = new Sim()
  go(game, 125)
  assert.ok(game.combo >= 30 && game.multiplier >= 3)
  const score = game.score
  go(game, 135)
  assert.ok(game.multiplier >= 6 && game.score > score)
})

test('turn input window and missed corner', () => {
  const game = new Sim()
  go(game, 147)
  game.hearts=1
  const turn = game.nextTurn!
  assert.equal(turn.s, 168)
  assert.equal(turn.dir, 1)
  game.input('right')
  assert.equal(turn.accepted, false)
  go(game, 151, false)
  game.input('right')
  assert.equal(turn.accepted, true)
  go(game, 178, false)
  assert.equal(game.dead, false)
  game.reset()
  go(game, 147)
  game.hearts=1
  game.input('left')
  game.update(3)
  assert.equal(game.reason, 'miss')
  assert.ok(game.y < 0)
})

test('course reseeding is reproducible and independent of terrain queries', () => {
  function route(seed: number, inspect: boolean) {
    const course = new Course()
    course.reset(seed)
    const result = []
    for (let s = 0; s <= 5000; s += 191) {
      if (inspect) course.height(s * 5.2)
      course.extend(s)
      result.push(JSON.stringify([course.items, course.turns]))
    }
    return result
  }
  assert.deepEqual(route(89, false), route(89, true))
  assert.notDeepEqual(route(89, false), route(90, false))
})

test('large-scale procedural generation, seam continuity and stable object reuse', () => {
  const course = new Course()
  const all = new Set<string>()
  const seen = new Set<Item>()
  let count = 0
  let turns = 0
  let obstacles = 0, crossings = 0, spans = 0
  for (let seed = 0; seed < 16; seed++) {
    course.reset(seed)
    let previousTurn = -Infinity
    let previousHazard = -Infinity
    let previousKind: Kind | undefined
    for (let d = 0; d < 24480; d += 96) {
      course.extend(d)
      assert.ok(course.items.length <= 304 && course.turns.length <= 3)
      for (let s = d; s < d + 96; s += 12) {
        count++
        // The smooth 2.4 m waterfall over 9 m has a maximum gradient of 0.4.
        const gradient = ['rapids','torrent'].includes(course.biome(s)) ? .4 :
          course.coaster(s)?.60:course.biome(s)==='divide'?.22:
          course.biome(s)==='hill'?.34:s<144||['cliff','falls'].includes(course.biome(s))?.30:.2
        approx(course.height(s - .0001), course.height(s + .0001), .0002*gradient + 1e-6)
        // A crossing replaces a conventional obstacle with a ravine. Its
        // collision volume belongs to the terrain, not the pickup list.
        if(s%48===0 && ['fork','swing'].includes(course.biome(s)))crossings++
        all.add(course.biome(s))
      }
      for (const t of course.turns) {
        if (t.s < d || t.s >= d + 96) continue
        turns++
        assert.ok(t.s - previousTurn >= 168)
        assert.equal(t.s % 12, 0)
        approx(course.height(t.s - 24), course.height(t.s + 24))
        previousTurn = t.s
      }
      for (const obj of course.items) {
        seen.add(obj)
        // Tidal crossings are marked by a gem, with collision on the flooded ground.
        if(obj.s>=d&&obj.s<d+96&&obj.passage!==undefined&&obj.kind==="gem"&&course.place(obj.s)?.index===tidalIndex){
          assert.ok(course.height(obj.s+12)>course.height(obj.s)+1.7)
          obstacles++;spans++
        }
        if (obj.s < d || obj.s >= d + 96 || !hazard(obj.kind)) continue
        for (const t of course.turns) assert.ok(Math.abs(t.s - obj.s) >= 24)
        if (obj.kind === 'gap') approx(obj.s % 3, 1.5)
        if (previousHazard === obj.s) continue
        obstacles++
        if(obj.passage!==undefined)spans++
        assert.ok(obj.s - previousHazard >= 21)
        // All four waterfall launches now have a log, with no lane blocker between them.
        if (obj.kind === 'log' && ['rapids','torrent'].includes(course.biome(obj.s))) {
          assert.equal(obj.s % 48, 36)
          if (course.biome(obj.s) === 'torrent') {
            assert.equal(previousKind, 'log')
            assert.equal(obj.s - previousHazard, 48)
          }
        } else if(obj.kind==='breach'&&previousKind==='breach'){
          assert.equal(course.biome(obj.s),'descent')
          assert.equal(obj.s-previousHazard,61.5)
        } else assert.notEqual(obj.kind, previousKind)
        const blockers = course.items.filter(i => i.s === obj.s && hazard(i.kind))
        assert.ok(blockers.length <= 2)
        assert.equal(new Set(blockers.map(i => i.x)).size, blockers.length)
        if (obj.kind === 'pillar' || obj.kind === 'rock') {
          const hint = course.items.find(i => i.s === obj.s && !hazard(i.kind))
          assert.ok(hint && !blockers.some(i => i.x === hint.x))
        }
        previousHazard = obj.s
        previousKind = obj.kind
      }
    }
  }
  assert.equal(count, 32640)
  // The slot following a narrow entrance is kept clear for the lane recovery.
  assert.ok(turns > 1000 && obstacles > 9600 && spans >= 3000 && obstacles + spans > 12600 && crossings === 4*16)
  assert.ok(seen.size <= 304, `pool grew to ${seen.size}`)
  assert.equal(all.size, 22)
})

test('legal input pilot survives 30 km without protective bonuses at 15 Hz', () => {
  for (let seed = 0; seed < 5; seed++) {
    const game = new Sim(seed)
    while (game.s < 6000) {
      // Remove all protection in the course itself, including on the collection frame.
      for (const obj of game.items) {
        if (obj.kind === 'shield' || obj.kind === 'star' || obj.kind === 'boost') obj.kind = 'gem'
      }
      game.autoplay()
      game.update(1 / 15)
      assert.equal(game.dead, false, `seed ${seed}, ${game.s} m`)
    }
    assert.ok(game.speed > 18.9)
  }
})

test('moving gate and falling boulders are settled or passable before impact', () => {
  const door = place('gate', 7)
  door.update(.1)
  const height = door.items[0].y
  door.update(.3)
  assert.notEqual(height, door.items[0].y)
  assert.ok(door.items[0].y >= 0 && door.items[0].y <= .27)
  const sim = new Sim(4)
  go(sim, 1608)
  const rock = sim.items.find(i => i.kind === 'rock' && i.s >= 300 && sim.biome(i.s) === 'falls')!
  assert.ok(rock && rock.y > 2)
  go(sim, rock.s - 6)
  assert.equal(rock.y, 0)
  go(sim, rock.s + 6)
  assert.equal(sim.dead, false)
})

test('a player reacting to each tutorial cue passes the first 144 metres',()=>{
  for(const fps of [20,30,60,120])for(const delay of [0,.16,.28,.4]){
    const sim=new Sim()
    const actions:string[]=[]
    for(let i=0;i<fps*20&&sim.s<144;i++){
      const move=sim.tutorial
      if(move){
        sim.update(delay)
        actions.push(move)
        sim.input(move)
      }
      sim.update(1/fps)
      assert.ok(!sim.dead,`failed at ${sim.s} m with ${delay}s of latency and ${fps} fps`)
    }
    assert.ok(sim.s>=144)
    assert.deepEqual(actions,['up','down','right','up'])
  }
})

test('opening routes vary, teach both action orders and offer two reachable rewards',()=>{
  const areas=new Set<string>(),orders=new Set<string>(),turns=new Set<number>()
  for(let seed=0;seed<256;seed+=3){
    const game=new Sim(seed)
    areas.add(game.biome(55)+'-'+game.biome(110))
    turns.add(game.nextTurn!.dir)
    const moves=[]
    while(game.s<115){
      const a=game.tutorial
      if(a){game.update(.2);game.input(a);moves.push(a)}
      game.update(1/30)
      assert.ok(!game.dead,'tutorial seed '+seed)
    }
    orders.add(moves.join())
    const prizes=game.items.filter(o=>o.s===130)
    assert.deepEqual(prizes.map(o=>o.kind).sort(),['double','shield'])
    assert.equal(prizes[0].x,-prizes[1].x)
    const reward=prizes[seed%2]
    while(game.s<135){
      if(game.lane*RULES.lane!==reward.x)game.input(reward.x<0?'left':'right')
      game.update(1/30)
      assert.ok(!game.dead)
    }
    assert.ok(reward.taken&&!prizes[1-seed%2].taken)
  }
  assert.equal(areas.size,4)
  assert.equal(orders.size,4)
  assert.equal(turns.size,2)
})
