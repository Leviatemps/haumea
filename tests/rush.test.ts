import test from 'node:test'
import assert from 'node:assert/strict'
import {Sim, RULES, type Item} from '../src/sim'
import {bank,halfTurn,banks,valley,winding} from '../src/sim/relief'

const rock=(s:number,x=0):Item=>({kind:'rock',s,x,id:1,y:0,taken:false})
function graze(){
  const g=new Sim()
  g.items.splice(0,g.items.length,rock(1.35))
  g.input('right')
  g.update(.35)
  return g
}
test('a late dodge starts one pursuit, brief immunity ends before the next obstacle',()=>{
  const game=graze()
  assert.ok(!game.dead&&game.pressure>4.5)
  assert.equal(game.drain().filter(o=>o.type==='pursuit').length,1)
  assert.equal(game.hearts,2)
  game.update(.45)
  game.items.push(rock(game.s+1.35,RULES.lane))
  game.input('left')
  game.update(.25)
  assert.equal(game.hearts,1)
  assert.ok(!game.dead)
  game.reset()
  assert.equal(game.pressure,0)
  assert.equal(game.hearts,3)
})
test('running cleanly opens a gap. Pausing does not consume the five seconds',()=>{
  const game=graze()
  const seconds=game.pressure
  game.update(0)
  assert.equal(game.pressure,seconds)
  game.update(4)
  assert.ok(game.danger>0&&game.danger<1)
  game.update(1)
  assert.equal(game.pressure,0)
  assert.equal(game.drain().filter(o=>o.type==='escape').length,1)
  assert.ok(!game.dead)
})
test('shield rescue calls the guardian without breaking immunity',()=>{
  const game=new Sim()
  game.items.splice(0,game.items.length,rock(3))
  game.buffs.shield=4
  game.update(.48)
  assert.equal(game.buffs.shield,0)
  assert.equal(game.hearts,3)
  assert.ok(game.pressure>4&&!game.dead)
})
test('an early turn is clean, a last-second turn is accepted under pressure',()=>{
  for(const d of [152,167]){
    const game=new Sim(1403)
    while(!game.dead&&game.s<d){
      if(game.s<140)game.autoplay()
      game.update(1/60)
    }
    game.input('right')
    assert.ok(game.nextTurn?.accepted)
    assert.equal(game.pressure,d===152?0:5)
  }
})
test('the first valley and bank meet flat ground smoothly on both sides',()=>{
  assert.equal(valley(48)-valley(90),8)
  for(const x of [12,132])assert.equal(Math.abs(valley(x)),0)
  for(const x of [18,132])assert.equal(winding(x,1403),0)
  assert.ok(winding(48,1403)*winding(100,1403)<0)
  for(const d of [-1,1]){
    assert.equal(bank(d,-halfTurn),0)
    assert.equal(bank(d,halfTurn),0)
    for(const peak of banks)assert.equal(bank(d,0,peak),-d*peak*Math.PI/180)
    for(const z of [-halfTurn,halfTurn])assert.ok(Math.abs(bank(d,z-.001)-bank(d,z+.001))<1e-7)
  }
})
test('a touch command moves the runner most of a lane within 100 ms',()=>{
  const game=new Sim()
  game.input('left')
  game.update(.1)
  assert.ok(game.x<-.75*RULES.lane)
})

test('the 70 degree apex allows steering and a jump after one turn input',()=>{
  const directions=new Set<number>()
  for(let seed=0;seed<8;seed++){
    const game=new Sim(seed)
    while(!game.dead&&game.s<1202){game.autoplay();game.update(1/30)}
    const turn=game.nextTurn!
    assert.equal(turn.s,1224)
    assert.equal(turn.degrees,70)
    directions.add(turn.dir)
    game.input(turn.dir===1?'right':'left')
    assert.ok(turn.accepted)
    assert.equal(game.lane,0)
    while(game.s<1216&&!game.dead)game.update(1/60)
    game.input('left')
    game.input('up')
    while(game.s<1224&&!game.dead)game.update(1/60)
    assert.ok(Math.abs(game.bank+turn.dir*70*Math.PI/180)<1e-8)
    assert.ok(game.y>1)
    assert.ok(game.x<-.95*RULES.lane)
    game.input('right')
    while(game.s<1246&&!game.dead)game.update(1/60)
    assert.equal(game.hearts,3)
    assert.equal(game.bank,0)
    assert.equal(game.y,0)
  }
  assert.equal(directions.size,2)
})
