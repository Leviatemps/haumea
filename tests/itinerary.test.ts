import test from 'node:test'
import assert from 'node:assert/strict'
import {Sim} from '../src/sim'
import {Course,district} from '../src/sim/course'
import {expeditions,region} from '../src/sim/expedition'
import {Track} from '../src/render/track'
import {populate} from '../src/render/layout'

const starts=['classic','peaks',...expeditions] as const
for(const start of starts){
  test(start+' visits each crossing and expedition exactly once, with and without duels',()=>{
    for(const seed of [0,1,7,23,1403,0xffffffff])for(const battles of [false,true]){
      const sim=new Sim(seed,start==='peaks',start==='classic'||start==='peaks'?null:start,battles)
      sim.duels?.plan(100)
      if(battles)assert.deepEqual(sim.duels!.arenas.map(a=>a.boss),[0,1,2,3])
      const legs=new Map<string,number[]>()
      for(let d=0;d<12000;d+=district){
        const kind=region(sim.biome(d))??sim.biome(d)
        if(!legs.has(kind))legs.set(kind,[])
        legs.get(kind)!.push(d)
      }
      for(const [kind,tiles] of legs){
        if(['wild','junction'].includes(kind))continue
        for(let i=1;i<tiles.length;i++)assert.equal(tiles[i],tiles[i-1]+district,kind)
      }
      if(battles)for(const kind of ['grove','quarry','caldera','reef'])assert.equal(legs.get(kind)?.length,9)
      for(const kind of ['stairs','ridge','lake','fork','swing',...expeditions]){
        assert.equal(legs.get(kind)?.length,region(kind)?4:2,kind)
      }
      if(start==='peaks')assert.equal(legs.get('fork')![0],48)
      if(start!=='peaks'&&start!=='classic')assert.equal(legs.get(start)![0],0)
      assert.ok(legs.get('wild')!.length>100)
    }
  })
}

test('the frontier keeps moving forward across chapters and can be replayed by seed',()=>{
  const course=new Course()
  for(const seed of [0,1403,0xffffffff]){
    course.reset(seed)
    const titles=new Set<string>(),variants=new Set<number>()
    let previous=''
    for(let i=0;i<200;i++){
      const d=course.frontier+288*i+48
      const place=course.place(d)!
      assert.equal(place.index,i)
      assert.equal(place.offset,0)
      assert.equal(course.place(d+239.9)?.title,place.title)
      assert.equal(course.place(d+240),undefined)
      assert.notEqual(place.style,previous)
      previous=place.style
      titles.add(place.title)
      variants.add(place.variant)
    }
    assert.equal(titles.size,200)
    assert.equal(variants.size,200)
    course.reset(seed)
    assert.equal(course.place(course.frontier+48)?.title,[...titles][0])
  }
})

test('the long spans have no duplicate arch, ramp, dock or missing paving at the join',()=>{
  const sim=new Sim(1403)
  const track=new Track(sim)
  const pieces=(start:number)=>{
    const ids:string[]=[]
    populate(start,sim,track,{
      begin(){},end(){},slope(){},
      put(id,s){if(s>=start&&s<start+96)ids.push(id)}
    },3,[])
    return (id:string)=>ids.filter(item=>item===id).length
  }
  assert.equal(pieces(288)('ledge'),26)
  const lake=pieces(384)
  assert.equal(lake('spillway'),16)
  assert.equal(lake('chute'),8)
  assert.equal(lake('quay'),1)
  assert.equal(pieces(480)('rail'),1)
  assert.equal(pieces(816)('bough'),1)
  assert.equal(pieces(1248)('launch'),2)
  assert.equal(pieces(1344)('launch'),2)
})
