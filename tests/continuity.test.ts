import test from 'node:test'
import assert from 'node:assert/strict'
import {BoxGeometry,Group,InstancedMesh,Matrix4,Mesh,MeshBasicMaterial} from 'three/webgpu'
import {Sim,RULES,type Item} from '../src/sim'
import {Course} from '../src/sim/course'
import {quality} from '../src/config'
import {Batch,Track} from '../src/render/track'
import {populate,type Torch} from '../src/render/layout'
import {drawPrize} from '../src/render/pickups'
import {movingCrossings} from '../src/render/crossings'

test('pickups are credited once, never ahead of the runner, even on a slow frame',()=>{
  for(const [seed,peaks,world] of [
    [1402,false,null],[0,false,null],[5,false,null],[6,false,null],[7,false,null],
    [1,true,null],[3,false,'rapids'],[4,false,'mine'],[5,false,'volcano']
  ] as const)for(const fps of [15,30,60,120]){
    const game=new Sim(seed,peaks,world)
    const received=new Set<number>()
    while(game.s<240&&!game.dead){
      game.autoplay()
      game.update(1/fps)
      for(const event of game.drain())if(event.type==='pickup'){
        const o=event.item!
        assert.ok(o.s<=game.s,`${fps} Hz, ${o.kind} at ${o.s} collected at ${game.s}`)
        assert.ok(!received.has(o.id))
        received.add(o.id)
      }
    }
    assert.ok(game.s>=240&&received.size>0,game.world)
    if(seed===1402)assert.ok(received.size>40)
  }
})

test('a magnetic coin and its glow follow the same flight until contact, even as the buff ends',()=>{
  const game=new Sim()
  const coin:Item={id:1,s:4,x:RULES.lane,y:1.75,kind:'coin',taken:false}
  game.items.splice(0,game.items.length,coin)
  game.buffs.magnet=.16
  let lastX=Infinity,lastZ=Infinity,frames=0
  while(!coin.taken&&game.s<5){
    const drawn:{id:string,s:number,x:number,y:number}[]=[]
    drawPrize({put(id,s,x=0,y=0){drawn.push({id,s,x,y})}},game,coin,game.time,true)
    const [mesh,glow]=drawn
    assert.equal(mesh.id,'item_coin')
    assert.equal(glow.id,'glow_coin')
    assert.equal(glow.s,mesh.s+.15)
    assert.equal(glow.x,mesh.x)
    assert.equal(glow.y,mesh.y)
    assert.ok(mesh.x<=lastX&&mesh.x>=0)
    assert.ok(mesh.s>game.s&&mesh.s-game.s<lastZ)
    assert.equal(game.coins,0)
    lastX=mesh.x
    lastZ=mesh.s-game.s
    frames++
    game.update(RULES.step)
  }
  assert.ok(frames>=Math.floor(coin.s/RULES.startSpeed/RULES.step)-1&&lastX<.01&&lastZ<.08)
  assert.equal(game.buffs.magnet,0)
  assert.ok(game.s>=coin.s)
  assert.equal(game.coins,1)
})

test('recycling a pickup clears the previous contact and magnet state',()=>{
  const c=new Course()
  c.reset(1402)
  const old=new Set(c.items)
  for(const item of old){item.pullFrom=3;item.inReach=true}
  c.reset(1403)
  assert.ok(c.items.some(item=>old.has(item)))
  for(const item of c.items){
    assert.equal(item.pullFrom,undefined)
    assert.ok(!item.inReach)
  }
})

test('a magnet on the zip line leaves both the bridge and its coin trail intact',()=>{
  const game=new Sim(0,true)
  while(game.s<44)game.update(1/30)
  game.input('right')
  game.input('up')
  game.buffs.magnet=8
  while(game.s<95&&!game.dead)game.update(1/30)
  assert.equal(game.onRope,'zip')
  const other=game.items.filter(o=>o.s>=56&&o.s<98&&o.x<0)
  assert.ok(other.length>9&&other.every(o=>!o.taken&&o.pullFrom===undefined))
  let boards=0
  movingCrossings(game,{put(id:string,s:number,x:number,y:number){
    if(id==='board'&&s>game.s){
      assert.equal(Math.abs(y),0)
      boards++
    }
  }} as Batch,39)
  assert.ok(boards>70)
})

test('dense batches keep every instance and slope and can be reused on the next frame',()=>{
  const root=new Group()
  const batch=new Batch(root,new Track({turns:[],height:()=>0}))
  const geometry=new BoxGeometry(),material=new MeshBasicMaterial()
  batch.add('stones',new Mesh(geometry,material),1,true,false)
  for(const n of [1,9,2]){
    batch.begin()
    for(let i=0;i<n;i++){
      batch.put('stones',i,i*2)
      batch.slope('stones',i/4)
    }
    batch.end()
    assert.equal(root.children.length,1)
    const obj=root.children[0] as InstancedMesh
    assert.ok(obj.visible&&obj.castShadow&&!obj.receiveShadow)
    assert.equal(obj.count,n)
    assert.equal(obj.geometry,geometry)
    assert.equal(obj.material,material)
    for(let i=0;i<n;i++){
      const m=new Matrix4()
      obj.getMatrixAt(i,m)
      assert.equal(m.elements[12],i*2)
      assert.equal(m.elements[9],0-i/4)
    }
  }
})

// Compare physical coordinates, since the renderer moves the local origin
// when a branch is chosen. A detail change may swap a tree for its LOD mesh.
function snapshot(game:Sim,track:Track,anchor:number,profile:number){
  const visible=new Map<string,number>(),fires:Torch[]=[]
  const record=(id:string,s:number,x=0,y=0,...rest:number[])=>{
    if(s<anchor-6||s>anchor+quality[profile].far)return
    const position=[x+track.offset(s),y+game.height(s),...rest].map(n=>Math.round(n*1e4))
    visible.set([id.replace(/LOD$/,''),s,...position].join('/'),s)
  }
  populate(anchor,game,track,{begin(){},end(){},slope(){},put:record},profile,fires)
  for(const f of fires)record('flame',f.s,f.x,f.y)
  return visible
}

test('roadside props stay put across detail changes, forks, bends and treasure unlocks',()=>{
  for(const [profile,game,length] of [
    [0,new Sim(1402),4100],[1,new Sim(3,false,'rapids'),350],
    [2,new Sim(1,true),450],[3,new Sim(1403),2250],
    [0,new Sim(5),1900],[1,new Sim(7),1900],[2,new Sim(0),450],
    [3,new Sim(6),450],[0,new Sim(4,false,'mine'),450],
    [1,new Sim(5,false,'volcano'),450]
  ] as const){
    const track=new Track(game)
    let prev=new Map<string,number>(),last=''
    while(game.s<length&&!game.dead){
      const a=Math.floor(game.s/3)*3,key=[a,game.vault,game.branch].join()
      if(last!==key){
        const current=snapshot(game,track,a,profile)
        for(const [id,s] of prev){
          // The static planks switch to the breaking animation behind the feet.
          if(s<a-6||s<a&&id.startsWith('bridge/'))continue
          if(!current.has(id))assert.fail(`vanished at ${a} m, profile ${profile}: ${id}`)
        }
        prev=current
        last=key
      }
      game.autoplay()
      game.update(1/30)
    }
    assert.ok(game.s>=length)
  }
})

test('all openings and quality profiles retain masonry below exposed posts',()=>{
  const seen=new Set<string>()
  for(const seed of [0,5,6,7,8,9]){
    const sim=new Sim(seed),track=new Track(sim)
    seen.add(sim.biome(49))
    for(const profile of quality.keys())for(const anchor of [615,690,720,765,807,912,966,1224,1290,1584,1656]){
      const foundations=new Set<string>(),posts:string[]=[]
      populate(anchor,sim,track,{begin(){},end(){},slope(){},put(id,s,x=0){
        const key=s+'/'+x
        if(id==='pier')foundations.add(key)
        if(id==='sunPennant'&&Math.abs(x)===3.45||id==='pillar'&&[3.86,2.34,5.5,3.91].includes(Math.abs(x))){
          posts.push(key)
          seen.add(sim.biome(s))
        }
      }},profile,[])
      for(const post of posts)assert.ok(foundations.has(post),post)
    }
  }
  for(const zone of ['temple','falls','cliff','cave','stairs','ridge','fork','swing','bridge'])assert.ok(seen.has(zone),zone)
})

test('opening river stays level and foam meets both cascades on every profile',()=>{
  const openings=new Set<string>()
  for(const seed of Array.from({length:16},(_,i)=>i)){
    const game=new Sim(seed),track=new Track(game)
    openings.add(game.biome(49))
    for(const profile of quality.keys())for(let anchor=0;anchor<144;anchor+=3){
      let pools=0
      populate(anchor,game,track,{begin(){},end(){},slope(){},put(id,s,x=0,y=0){
        if(s>=144)return
        const level=y+game.height(s)
        if(id==='valleyPool'){
          pools++
          assert.ok(Math.abs(level+5.4)<1e-6)
          assert.ok(Math.abs(x+track.offset(s))<1e-6)
        }
        if(id==='whitewater')assert.ok(Math.abs(level+5.35)<1e-6)
        if(id==='fall')assert.ok(Math.abs(level+5.4)<1e-6)
      }},profile,[])
      assert.equal(pools,1)
    }
  }
  assert.equal(openings.size,4)
})

test('mobile opening prepares foliage ahead of the runner and retains it on approach',()=>{
  for(const profile of [0,1]){
    const sim=new Sim(1370),track=new Track(sim)
    const foliage=(anchor:number)=>{
      const result=new Set<string>()
      populate(anchor,sim,track,{
        begin(){},end(){},slope(){},
        put(id,s,x){
          if(s>=26&&s<36&&/^(plant|fern|flowers|bloom)/.test(id))
            result.add([id.replace('LOD',''),s,x].join('/'))
        }
      },profile,[])
      return result
    }
    const ahead=foliage(0),near=foliage(21)
    assert.ok(quality[profile].far>=51&&near.size>0)
    assert.deepEqual(ahead,near)
  }
})
