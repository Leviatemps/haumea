import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {Sim,hazard} from '../src/sim'
import {quality} from '../src/config'
import {Course} from '../src/sim/course'
import {boardAge,breaks,breakWidth,jumpArc,pathHeight,sideOffset} from '../src/sim/divide'
import {expeditions,itinerary,variedSeed} from '../src/sim/expedition'
import {Batch,Track} from '../src/render/track'
import {populate} from '../src/render/layout'
import {causeway} from '../src/render/terrain'
import {flyingBoards,installDivide,splitRoad,splitScenery,spanRig,trap} from '../src/render/divide'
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

test('both pennant brackets penetrate the actual narrow road, including from the preceding bend',()=>{
  const game=new Sim(1402),track=new Track(game),root=new T.Group()
  const batch=new Batch(root,track),mat=new T.MeshStandardMaterial({side:T.DoubleSide})
  const assets={surface:{wall:mat,slate:mat,moss:mat,planks:mat}} as unknown as Assets
  installDivide(batch,new Batch(root,track),assets)
  const at=game.divideStart+54
  const variant=((at-3)/3)%3,road='road'+variant
  batch.add(road,causeway(assets,9+variant*147,'flat'),2,false)
  advance(game,0)
  for(const action of ['left','right'] as const){
    game.input(action)
    for(const [profile,{far}] of quality.entries()){
      for(const anchor of [at-6-Math.floor((far+1)/3)*3,game.divideStart+48]){
        // Test the first visible frame as well as the up-close view at 240 m.
        let placing=false
        populate(anchor,game,track,{
          begin:()=>batch.begin(),end:()=>batch.end(),
          put(id,s,...args){
            placing=id===road?s===at-1.5:id.endsWith('Pennant')&&s===at
            if(placing)batch.put(id,s,...args)
          },
          slope(id,...args){if(placing)batch.slope(id,...args)}
        },profile,[])
        const paving=root.children.filter(c=>c.name===road&&c.visible)
        const mounts=root.children.filter(c=>c.name.endsWith('Pennant')&&c.visible) as T.InstancedMesh[]
        assert.equal(mounts.length,2)
        for(const flag of mounts){
          const matrix=new T.Matrix4()
          flag.getMatrixAt(0,matrix)
          const sign=flag.name==='sunPennant'?1:-1
          const inward=new T.Vector3(sign,0,0).transformDirection(matrix)
          const foot=new T.Vector3(0,-.45,.14).applyMatrix4(matrix)
          const edge=new T.Raycaster(foot,inward).intersectObjects(paving)[0]
          const inside=foot.clone().addScaledVector(inward,1)
          const socket=new T.Raycaster(inside,inward.negate()).intersectObject(flag)[0]
          assert.ok(edge&&socket&&edge.distance+socket.distance<.9,flag.name+' at '+anchor)
        }
      }
    }
  }
})

test('the split slab meets the ramp in the local frame of either preceding bend',()=>{
  const game=new Sim(1402),track=new Track(game),root=new T.Group(),batch=new Batch(root,track)
  const start=game.divideStart,i=start+51
  const road='road'+(i/3)%3
  batch.add(road,new T.Mesh(new T.BoxGeometry()),2,false)
  for(const dir of [-1,1] as const){
    track.turn={s:start-24,accepted:true,dir,degrees:70}
    batch.begin()
    splitRoad(game,track,batch,i)
    const mesh=root.getObjectByName(road) as T.InstancedMesh
    for(const side of [-1,1] as const){
      const m=new T.Matrix4()
      mesh.getMatrixAt(side<0?0:1,m)
      const end=new T.Vector3(0,0,-1.5).applyMatrix4(m)
      const s=i+3
      const expected=track.at(s,sideOffset(54,side)-track.offset(s),game.height(start)+pathHeight(54,side)-game.height(s))
      assert.ok(end.distanceTo(expected)<1e-5)
    }
  }
})

test('the first visible bridge frame includes both supports and the entire deck at every quality',()=>{
  const game=new Sim(1402),track=new Track(game),root=new T.Group()
  const fixed=new Batch(root,track),moving=new Batch(root,track)
  const mat=new T.MeshStandardMaterial()
  installDivide(fixed,moving,{surface:{planks:mat,wall:mat}} as unknown as Assets)
  fixed.add('gorgeRiver',new T.Mesh(new T.PlaneGeometry(1,1)),1,false)
  const count=(id:string)=>(root.getObjectByName(id) as T.InstancedMesh).count
  for(const {far} of quality){
    const first=game.divideStart+Math.ceil((66-far)/3)*3
    for(const delta of [-.01,0,2.99]){
      game.s=first+delta
      const anchor=Math.floor(game.s/3)*3
      track.set(anchor)
      fixed.begin();moving.begin()
      spanRig(game,track,fixed,anchor,far)
      flyingBoards(game,moving,far)
      assert.equal(count('suspension'),delta<0?0:1)
      assert.equal(count('gorgeRiver'),1)
      assert.equal(count('pier'),count('suspension')*2)
      assert.equal(count('spanBoard'),count('suspension')*128)
      const water=new T.Matrix4()
      ;(root.getObjectByName('gorgeRiver') as T.InstancedMesh).getMatrixAt(0,water)
      water.invert()
      for(const d of [70,170]){
        const s=game.divideStart+d
        const point=track.at(s,11.5-track.offset(s)).applyMatrix4(water)
        assert.ok(Math.abs(point.x)<.5&&Math.abs(point.y)<.5,'pier outside river at '+d)
      }
    }
  }
})

test('suspension, collapsing deck and all three traps have finite animated instance bounds',()=>{
  const game=new Sim(),track=new Track(game),root=new T.Group()
  const fixed=new Batch(root,track),moving=new Batch(root,track)
  installDivide(fixed,moving,{surface:{planks:new T.MeshStandardMaterial(),wall:new T.MeshStandardMaterial()}} as unknown as Assets)
  fixed.add('gorgeRiver',new T.Mesh(new T.PlaneGeometry(1,1)),1,false)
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

test('Sun Ruins stairs clear both narrow lanes and the weight rises after impact range',()=>{
  for(const seed of [1370,1402]){
    const game=new Sim(seed)
    advance(game,118)
    const track=new Track(game)
    track.set(game.s)
    const at=game.divideStart+120
    let checked=false
    splitScenery(game,track,{
      slope(){},put(id,s,x=0,_y,yaw=0,w=1){
        if(id!=='temple'||s!==at)return
        const reach=w*(17.7*Math.abs(Math.cos(yaw))+19.9*Math.abs(Math.sin(yaw)))
        assert.ok(x+reach< -4.41,'stairs cross the colonnade')
        checked=true
      }
    },at-6,false,[])
    assert.ok(checked)
    const weight=game.items.find(o=>o.kind==='pendulum')!
    const batch=new Batch(new T.Scene(),track)
    let top=0
    batch.put=(id,_s,_x,y=0)=>{if(id==='pendulum')top=y}
    for(const d of [0,.9,2,3.6]){
      game.s=at+d
      trap(game,batch,weight)
      if(d<1)assert.equal(top,5.97)
      else if(d===2)assert.ok(top>6&&top<10)
      else assert.ok(top-5.92>4)
    }
  }
})
