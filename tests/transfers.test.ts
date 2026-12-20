import test from 'node:test'
import assert from 'node:assert/strict'
import {Sim} from '../src/sim'
import {transfer,approach,takeoff,landing} from '../src/sim/transfer'

for(const kind of ['mine','rapids'] as const){
  test(kind+' has a stationary platform, continuous boarding, exact wheel/deck speed and a fixed exit',()=>{
    const game=new Sim(1403,false,kind)
    assert.equal(game.metres,0)
    assert.equal(game.s,-approach)
    const at=(s:number)=>{game.s=s;return transfer(game)!}
    const parked=at(-approach)
    assert.equal(parked.onboard,0)
    assert.equal(at(-takeoff).at,parked.at)
    assert.equal(at(landing).at,landing)
    assert.equal(at(192-landing).at,192-landing)
    assert.equal(at(192+takeoff).at,at(200).at)
    for(const seam of [-takeoff,0,landing,48,96,144,192-landing,192,192+takeoff]){
      const prev=at(seam-.0001),next=at(seam+.0001)
      for(const field of ['at','x','y','seat','jump','onboard'] as const){
        assert.ok(Math.abs(next[field]-prev[field])<.0003,field+' snaps at '+seam)
      }
    }
    for(const sign of [-1,1]){
      const edge=sign===1?0:192
      const dock=edge+sign*landing
      const speed=(at(dock+.001).at-at(dock-.001).at)/.002
      assert.ok(Math.abs(speed-1)<.001)
      assert.ok(at(edge).jump>.9)
    }
  })
  test(kind+' plays two automatic takeoffs and two landings without changing controls or chase distance',()=>{
    for(const fps of [15,60]){
      const game=new Sim(1403,false,kind)
      let count=0
      while(game.metres<501&&!game.dead){
        game.autoplay()
        game.update(1/fps)
        for(const e of game.drain()){
          if((game.s<6||game.s>187&&game.s<201)&&(e.type==='jump'||e.type==='land'))count++
        }
        assert.equal(game.chase,game.metres>=500)
      }
      assert.equal(count,4)
      assert.ok(!game.dead)
      game.reset()
      assert.equal(game.metres,0)
      assert.equal(game.departX,0)
    }
  })
}

test('all three mine crystals pay the 500 point reward once per gallery',()=>{
  const rich=new Sim(1403,false,'mine')
  const baseline=new Sim(1403,false,'mine')
  const shards=baseline.items.filter(o=>o.shard&&o.s<192)
  assert.equal(shards.length,3)
  for(const item of shards)item.shard=false
  for(const game of [rich,baseline]){
    while(game.s<200&&!game.dead){game.autoplay();game.update(1/30)}
    assert.ok(!game.dead)
  }
  assert.equal(rich.crystals,3)
  assert.equal(rich.score-baseline.score,500)
  rich.reset()
  assert.equal(rich.crystals,0)
})

test('the approach and departure arcs remain traversable exactly once per vehicle',()=>{
  const game=new Sim(1403)
  let crossings=0
  let flying=false
  while(!game.dead&&game.s<5500){
    game.autoplay()
    game.update(1/15)
    const state=transfer(game)
    if(state?.flight&&!flying)crossings++
    flying=!!state?.flight
    if(state?.onboard===1){
      assert.equal(state.at,game.s)
      assert.equal(state.x,game.x)
    }
  }
  assert.equal(crossings,4)
  assert.ok(!game.dead)
})
