import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {Sim,hazard} from '../src/sim'
import {Course} from '../src/sim/course'
import {boardAge,breaks,breakWidth,jumpArc} from '../src/sim/divide'
import {expeditions,itinerary,variedSeed} from '../src/sim/expedition'
import {Batch,Track} from '../src/render/track'
import {flyingBoards,installDivide,splitRoad,spanRig,trap} from '../src/render/divide'
import type {Assets} from '../src/render/assets'

function advance(game:Sim,d:number){
  while(game.s<game.divideStart+d){
    assert.ok(!game.dead,'death at '+game.s)
    game.autoplay()
    game.update(1/30)
  }
}

test('the split is reversible before the cut-off, with a consistent default and a shared exit',()=>{
  const game=new Sim(1403),start=game.divideStart
  assert.equal(start,192)
  advance(game,0)
  assert.ok(game.choosing&&!game.branch)
  const middle=start+120
  const path=()=>game.items.filter(o=>o.s>start+60&&o.s<start+180)
  const traps=()=>path().filter(o=>hazard(o.kind)).map(o=>o.kind)
  const rest=()=>game.items.filter(o=>o.s>=start+180).map(o=>[o.s,o.kind,o.id])
  const exit=rest()
  for(let n=0;n<3;n++){
    game.input('left')
    assert.deepEqual(traps().sort(),['grate','pendulum','roller'])
    assert.equal(game.winding(middle),-11.5)
    assert.equal(game.height(middle),4.2)
    assert.equal(path().filter(o=>o.kind==='shield').length,1)
    if(n===2)advance(game,29)
    game.input('right')
    assert.equal(game.winding(middle),11.5)
    assert.equal(game.height(middle),-3.15)
    assert.deepEqual(traps(),['breach','roller','breach'])
    assert.equal(path().filter(o=>o.kind==='gem').length,7)
    assert.equal(path().filter(o=>o.kind==='shield').length,0)
    assert.deepEqual(rest(),exit)
    assert.equal(game.winding(start+210),0)
    assert.equal(game.height(start+210),0)
  }
  advance(game,32)
  game.input('left')
  assert.equal(game.branch,1)
  advance(game,384)
  assert.equal(game.hearts,3)
  game.reset()
  advance(game,0)
  game.update(3.2)
  assert.equal(game.branch,-1)
})

test('normal restarts change the expedition order and seeded replays preserve it',()=>{
  assert.equal(new Set(Array.from({length:6},(_,n)=>itinerary(n).join())).size,6)
  for(const direct of [null,...expeditions]){
    for(const seed of [0,1,2,3,4,5,1403,0xffffffff]){
      const course=new Course(false,direct)
      const journeys=(n:number)=>{
        course.reset(n)
        const found=[]
        for(let i=0;i<course.frontier;i+=48){
          const kind=course.biome(i)
          if(expeditions.some(k=>k===kind)&&course.biome(i-1)!==kind)found.push(kind)
        }
        assert.equal(new Set(found).size,3)
        assert.equal(found.length,3)
        if(direct)assert.equal(found[0],direct)
        return found
      }
      const previous=journeys(seed)
      assert.deepEqual(journeys(seed),previous)
      assert.notDeepEqual(journeys(variedSeed(seed,seed,direct)),previous)
    }
  }
})

test('one gesture per obstacle after a reaction delay clears both routes with no protection',()=>{
  for(const side of ['left','right'] as const)for(const seed of [0,1403]){
    for(const fps of [15,30,60,120])for(const latency of [0,.2,.36]){
      const game=new Sim(seed)
      advance(game,0)
      game.input(side)
      const handled=new Set<number>()
      while(game.s<game.divideStart+384){
        for(const o of game.items)if(o.kind==='shield'||o.kind==='boost'||o.kind==='star')o.kind='gem'
        game.buffs.shield=game.buffs.boost=game.buffs.star=0
        const o=game.nextTrap
        if(o&&!handled.has(o.s)){
          const signal=o.kind==='breach'?jumpArc(breakWidth(o.s-game.divideStart)).signal:
            o.kind==='pendulum'?1.45:o.kind==='grate'?.69:.61
          if((o.s-game.s)/game.speed<=signal){
            game.update(latency)
            game.input(o.kind==='pendulum'?(o.neck===1?'right':'left'):o.kind==='grate'?'down':'up')
            handled.add(o.s)
          }
        }
        // React to the route shown between the two jumps and on the landing.
        const lane=game.passage?.passage??game.neck?.neck
        if(lane!==undefined&&game.lane!==lane){
          game.update(latency)
          game.input(lane>game.lane?'right':'left')
        }
        game.update(1/fps)
        assert.equal(game.hearts,3,[side,game.s,seed,fps,latency].join(' '))
      }
      assert.equal(handled.size,5)
    }
  }
})

test('missing a full-width gap costs one heart and recovery lands on the far edge',()=>{
  for(const {at,width} of breaks){
    const game=new Sim(1403)
    advance(game,0)
    game.input('right')
    advance(game,at-22)
    game.buffs.shield=game.buffs.star=game.buffs.boost=0
    while(game.s<game.divideStart+at+width/2+11&&!game.dead)game.update(1/15)
    assert.equal(game.hearts,2,String(at))
    assert.equal(game.y,0)
  }
})

test('falling boards release in sequence and the downhill road has two physical gaps',()=>{
  assert.ok(boardAge(70,85,12)>0&&boardAge(70,89,12)<0)
  assert.ok(boardAge(112,110,12)>0&&boardAge(112,111,12)<0)
  const game=new Sim(),track=new Track(game)
  const road:number[]=[],marks:number[]=[]
  for(let at=240;at<384;at+=3){
    splitRoad(game,track,{
      slope(){},put(id,s){(id==='takeoff'?marks:road).push(s-game.divideStart)}
    },game.divideStart+at)
  }
  assert.deepEqual(marks,[274.5,334.5])
  for(let at=241.5;at<384;at+=3){
    assert.equal(road.includes(at),!(at>276&&at<285||at>336&&at<348))
  }
})

test('suspension, collapsing deck and all three traps have finite animated instance bounds',()=>{
  const game=new Sim(),track=new Track(game),root=new T.Group()
  const fixed=new Batch(root,track),moving=new Batch(root,track)
  installDivide(fixed,moving,{surface:{planks:new T.MeshStandardMaterial(),wall:new T.MeshStandardMaterial()}} as unknown as Assets)
  moving.add('warning',new T.Mesh(new T.PlaneGeometry(1,1)),12,false)
  const seen=new Set<string>()
  for(const side of ['left','right'] as const){
    game.reset()
    advance(game,0)
    game.input(side)
    for(let d=60;d<=174;d+=3){
      advance(game,d)
      track.set(game.s)
      fixed.begin();moving.begin()
      spanRig(game,track,fixed,game.s,102)
      flyingBoards(game,moving,102)
      for(const o of game.items)if(Math.abs(o.s-game.s)<48)trap(game,moving,o)
      fixed.end();moving.end()
      for(const o of root.children as T.InstancedMesh[]){
        if(!o.visible)continue
        seen.add(o.name)
        assert.ok(o.boundingSphere&&Number.isFinite(o.boundingSphere.radius),o.name)
        assert.ok(o.count>0&&o.count<=o.instanceMatrix.count)
      }
    }
  }
  for(const id of ['suspension','spanBoard','grate','pendulum','roller','warning'])assert.ok(seen.has(id),id)
})

test('both trails persist through changes of direction without adding collectible duplicates',()=>{
  const game=new Sim()
  advance(game,0)
  for(const action of ['left','right','left'] as const){
    game.input(action)
    const trail=game.otherTrail
    assert.equal(trail.filter(o=>o.s<=game.divideStart+60).length,10)
    assert.ok(trail.some(o=>o.s>game.divideStart+60&&o.s<game.divideStart+180&&o.kind==='coin'))
    assert.equal(trail.some(o=>o.kind==='shield'),action==='right')
    assert.ok(trail.every(o=>!hazard(o.kind)))
    assert.ok(trail.every(o=>!game.items.includes(o)))
  }
})

test('coaster crests precede the gaps, with gradual speed changes and level joins',()=>{
  for(const seed of [0,6,1403]){
    const game=new Sim(seed),start=game.divideStart
    const h=(d:number)=>game.height(start+d)
    assert.deepEqual([240,255,294,315,384].map(h),[0,3.5,-12,-6,-25-seed%7])
    const course=new Course()
    course.reset(seed)
    const entry=course.frontier+48
    for(const offset of [0,864,1728]){
      const x=entry+offset
      assert.ok(course.coaster(x)&&!course.coaster(x+240))
      assert.ok(course.height(x+60)>course.height(x)+6)
      assert.ok(course.height(x+180)<course.height(x)-6)
      assert.equal(course.height(x),course.height(x+240))
    }
    advance(game,240)
    let previous=game.speed
    while(game.s<start+384){
      game.autoplay()
      game.update(1/30)
      assert.ok(Math.abs(game.speed-previous)<.22)
      previous=game.speed
      assert.equal(game.hearts,3)
    }
  }
})
