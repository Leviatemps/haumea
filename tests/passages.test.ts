import test from 'node:test'
import assert from 'node:assert/strict'
import {Sim,RULES} from '../src/sim'
import {constriction,passageStart,Course} from '../src/sim/course'
import {Track} from '../src/render/track'
import {populate} from '../src/render/layout'

test('tapered spans align with the marked lane on both sides and in the middle',()=>{
  const c=new Course()
  const seen=new Set<number>()
  for(const seed of [0,1,2,3,4,1403]){
    c.reset(seed)
    const track=new Track(c)
    for(let d=0;d<2100;d+=48){
      c.extend(d)
      const marker=c.items.find(o=>o.passage!==undefined&&o.s>=d&&o.s<d+48)
      if(!marker)continue
      const start=passageStart(marker.s)
      seen.add(marker.passage!)
      const sections:string[]=[]
      populate(start,{seed,divideStart:c.divideStart,items:c.items,place:x=>c.place(x),biome:s=>c.biome(s),height:s=>c.height(s)},track,{
        begin(){},end(){},slope(){},
        put(id,s,x=0){
          if(s<start||s>=start+27||!(id.startsWith('taper')||id==='ledge'))return
          sections.push(id)
          assert.ok(Math.abs(x-marker.passage!*RULES.lane*constriction(s-start))<1e-6)
        }
      },0,[])
      assert.deepEqual(sections,['taper0','taper1','ledge','ledge','ledge','ledge','ledge','taper4','taper5'])
    }
  }
  assert.equal(seen.size,3)
})

test('leaving a narrow span costs one heart and restores the safe lane',()=>{
  for(const seed of [1,1403]){
    const g=new Sim(seed)
    while(g.s<84&&!g.dead){g.autoplay();g.update(1/60)}
    assert.equal(g.hearts,3)
    const safe=g.passage!.passage!
    assert.equal(g.lane,safe)
    g.input(safe===1?'left':'right')
    g.update(.45)
    assert.equal(g.hearts,2)
    assert.equal(g.lane,safe)
    g.update(.6)
    assert.equal(g.hearts,2)
  }
})

test('the long spans alternate between two and three distinct lanes per frontier stretch',()=>{
  for(let seed=0;seed<32;seed++){
    const c=new Course()
    c.reset(seed)
    const starts=()=>c.items.filter(o=>o.passage!==undefined)
    assert.deepEqual(starts().filter(o=>o.s>=192).map(o=>passageStart(o.s)),[411,486])
    for(let n=0;n<12;n++){
      const start=c.chapterStart(n)+48
      c.extend(start)
      const spans=starts().filter(o=>o.s>=start&&o.s<start+(n===5?480:240))
      assert.equal(spans.length,2+n%2)
      assert.equal(new Set(spans.map(o=>o.passage)).size,spans.length)
      for(let j=1;j<spans.length;j++)assert.ok(spans[j].s-spans[j-1].s>=96)
      for(const span of spans){
        assert.ok(passageStart(span.s)+27<=start+(n===5?480:240))
        assert.ok(!c.items.some(o=>o.s>span.s&&o.s<span.s+40&&['pillar','rock','root','log','branch','gap','gate'].includes(o.kind)))
      }
    }
  }
})

test('short crossings continue from the opening through both routes and every expedition',()=>{
  for(const branch of ['left','right'] as const){
    const game=new Sim(1403)
    const crossings=new Set<number>()
    while(game.s<1920&&!game.dead){
      if(game.choosing&&!game.branch)game.input(branch)
      for(const o of game.items)if(o.neck!==undefined&&o.s<=game.s)crossings.add(o.s)
      game.autoplay()
      game.update(1/30)
    }
    assert.equal(game.hearts,3)
    assert.deepEqual([...crossings],[33,246,312,549,852,876,1020,1092,1140,1260,1317,1356,1404,1452,1500,1692,1740,1788,1836])
  }
})

test('the first mine crossing renders a single track and the rapids keep water between two walls',()=>{
  for(const area of ['mine','rapids'] as const){
    const g=new Sim(1403,false,area)
    const parts:string[]=[]
    populate(12,g,new Track(g),{
      begin(){},end(){},slope(){},
      put(id,s){if(s>=12&&s<27)parts.push(id)}
    },0,[])
    const count=(id:string)=>parts.filter(p=>p===id).length
    if(area==='mine'){
      assert.equal(count('singleRail'),5)
      assert.equal(count('railway'),0)
    }else{
      assert.equal(count('breakwater'),10)
      assert.equal(count('fastWater'),5)
    }
  }
})

test('moving off the narrow loop costs one heart and returns the runner to the middle',()=>{
  const game=new Sim(1403)
  while(game.s<game.loopStart+28&&!game.dead){
    game.autoplay()
    game.update(1/30)
  }
  game.buffs.shield=game.buffs.boost=game.buffs.star=0
  assert.equal(game.hearts,3)
  game.input('right')
  game.update(.45)
  assert.equal(game.hearts,2)
  assert.equal(game.lane,0)
  game.update(.6)
  assert.equal(game.hearts,2)
})
