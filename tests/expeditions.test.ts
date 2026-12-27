import {tideSpeed} from '../src/sim/tides'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Sim, hazard, RULES} from '../src/sim'
import {pace} from '../src/sim/course'
import {expeditions, paths, selectedMode, waterline} from '../src/sim/expedition'

function advance(game:Sim,to:number,pilot=true,hz=60){
  while(game.s<to&&!game.dead){
    if(pilot)game.autoplay()
    game.update(1/hz)
  }
}

test('direct launches, mode changes and ordinary runs keep distinct routes',()=>{
  const game=new Sim()
  for(const w of expeditions){
    assert.equal(selectedMode(new URLSearchParams(paths[w])),w)
    game.select(false,w)
    assert.equal(game.metres,0)
    if(w!=='volcano')assert.equal(game.zone,null)
    advance(game,0)
    assert.equal(game.zone,w)
    assert.equal(game.world,w)
    advance(game,240)
    assert.equal(game.dead,false)
    assert.equal(game.zone,null)
    assert.equal(game.nextTurn?.s,264)
  }
  game.select(true,null)
  assert.equal(game.world,'peaks')
  assert.equal(game.biome(48),'fork')
  game.select(false,null)
  assert.equal(game.world,'classic')
  assert.equal(game.biome(912),'fork')
  assert.equal(game.biome(1008),'mine')
  assert.equal(selectedMode(new URLSearchParams('univers=absent')),'classic')
})

test('barricades, broken rails, low beams and drifting logs require their own inputs',()=>{
  for(const [world,start,reason] of [['mine',0,'hit'],['mine',27,'gap'],['mine',50,'hit'],['rapids',20,'hit'],['volcano',0,'hit'],['volcano',27,'gap']] as const){
    const game=new Sim(1403,false,world)
    if(start>0)advance(game,start)
    assert.ok(!game.dead)
    game.hearts=1
    advance(game,start+17,false)
    assert.equal(game.reason,reason)
  }
})

test('the raft drifts, launches higher and lands downstream of four 2.4 m drops',()=>{
  const game=new Sim(1403,false,'rapids')
  advance(game,14)
  assert.ok(game.current>.34)
  assert.ok(game.x>RULES.lane+.3)
  advance(game,31)
  game.input('up')
  game.update(.43)
  assert.ok(game.y>2.14)
  for(const start of [0,48,96,144]){
    for(const z of [0,18,30,31.5,32.99,33,34.5,36,39,45]){
      const water=game.height(start+z)+waterline(z)
      assert.ok(Math.abs(water-game.height(start)+(z>=33?2.4:0))<1e-8)
    }
  }
  advance(game,242)
  assert.ok(!game.dead)
  assert.equal(game.height(242),-9.6)
  assert.equal(game.current,0)
})

test('volcanic rocks settle before contact and the two rockfall orders both occur',()=>{
  const openings=new Set<string>()
  for(let seed=0;seed<30;seed++){
    const game=new Sim(seed,false,'volcano')
    openings.add(game.items.find(o=>hazard(o.kind))!.kind)
    const rock=game.items.find(o=>o.kind==='rock')!
    advance(game,rock.s-11.9)
    assert.ok(rock.y>0)
    advance(game,rock.s-1.6)
    assert.equal(rock.y,0)
    advance(game,193)
    assert.ok(!game.dead)
  }
  assert.ok(openings.has('rock')&&openings.has('gap'))
})

test('a key converts only the following hall to treasure and resets cleanly',()=>{
  const game=new Sim(1403,false,'mine')
  advance(game,183)
  game.input('right')
  assert.equal(game.biome(199),'temple')
  advance(game,199,false)
  assert.equal(game.biome(199),'temple')
  assert.equal(game.treasure,0)
  game.reset()
  advance(game,239)
  assert.equal(game.vault,192)
  assert.equal(game.biome(191),'crystal')
  assert.equal(game.biome(192),'vault')
  assert.equal(game.biome(240),'junction')
  assert.equal(game.treasure,15)
  game.reset()
  assert.equal(game.treasure,0)
  assert.equal(game.biome(199),'temple')
})

test('pursuit at each half-kilometre marker accelerates and pays a single standard or rare reward',()=>{
  const amounts=new Set<number>()
  for(const seed of [1403,14,2]){
    const game=new Sim(seed)
    for(let start=500;start<=3500;start+=1000){
      advance(game,start-1)
      assert.ok(!game.dead&&!game.chase)
      game.drain()
      advance(game,start+1)
      assert.ok(game.chase)
      assert.equal(game.drain().filter(o=>o.type==='roar').length,1)
      advance(game,start+29)
      const base=game.s>=game.tideStart&&game.s<game.tideStart+450?tideSpeed:pace(game.s)
      assert.ok(game.speed>=base*1.07)
      advance(game,start+57)
      game.drain()
      const amount=game.unusual?1500:500
      amounts.add(amount)
      const score=game.score
      advance(game,start+59)
      assert.ok(!game.chase&&!game.dead)
      assert.ok(game.score-score>=amount && game.score-score<amount+500)
      assert.equal(game.drain().filter(o=>o.type==='bonus').length,1)
    }
  }
  assert.equal(amounts.size,2)
})

test('the four raft channels require steering and leave each jump ramp clear',()=>{
  for(let seed=0;seed<12;seed++){
    const game=new Sim(seed,false,'rapids')
    const obstacles=game.items.filter(o=>o.s>=0&&o.s<192&&hazard(o.kind))
    assert.deepEqual(obstacles.map(o=>[o.kind,o.s]),[['log',36],['log',84],['log',132],['log',180]])
    const channels=game.items.filter(o=>o.neck!==undefined&&o.s<192)
    assert.deepEqual(channels.map(o=>o.s),[12,60,108,156])
    advance(game,23,false)
    assert.equal(game.hearts,2)
    assert.equal(game.lane,channels[0].neck)
    game.reset(seed)
    advance(game,192)
    assert.equal(game.hearts,3)
  }
})
