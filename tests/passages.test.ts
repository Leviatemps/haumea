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

test('two shared constrictions before the loop and two distinct lanes per frontier stretch',()=>{
  for(let seed=0;seed<32;seed++){
    const c=new Course()
    c.reset(seed)
    const starts=()=>c.items.filter(o=>o.passage!==undefined)
    assert.deepEqual(starts().filter(o=>o.s>=192).map(o=>passageStart(o.s)),[411,486])
    for(let n=0;n<12;n++){
      const start=c.frontier+288*n+48
      c.extend(start)
      const spans=starts().filter(o=>o.s>=start&&o.s<start+240)
      assert.equal(spans.length,2)
      assert.notEqual(spans[0].passage,spans[1].passage)
      assert.ok(spans[1].s-spans[0].s>=96)
      for(const span of spans){
        assert.ok(passageStart(span.s)+27<=start+240)
        assert.ok(!c.items.some(o=>o.s>span.s&&o.s<span.s+40&&['pillar','rock','root','log','branch','gap','gate'].includes(o.kind)))
      }
    }
  }
})
