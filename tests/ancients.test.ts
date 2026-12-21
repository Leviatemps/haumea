import test from 'node:test'
import assert from 'node:assert/strict'
import {Sim} from '../src/sim'
import {Track} from '../src/render/track'
import {length,radius,grade} from '../src/sim/spiral'
import {populate} from '../src/render/layout'
import {quality} from '../src/config'

test('two tangent revolutions keep all lanes on concentric paths, 12.6 m apart vertically',()=>{
 for(const seed of [0,5,1402,1403]){
  const game=new Sim(seed),t=new Track(game),start=game.spiralStart
  while(!game.dead&&game.s<start+length+12){
    game.autoplay()
    game.update(1/20)
    if(game.s<start-12)continue
    t.set(3*Math.floor(game.s/3))
    const axis=t.at(start,radius)
    for(const lane of [-1.95,0,1.95]){
      const s=Math.max(start,Math.min(game.s,start+length))
      const a=t.at(s,lane),b=t.at(s+.01,lane)
      assert.ok(Math.abs(Math.hypot(a.x-axis.x,a.z-axis.z)-(radius-lane))<1e-6)
      assert.ok(a.distanceTo(b)<.012)
      assert.ok(Math.abs(a.y-axis.y+(s-start)*grade)<1e-6)
    }
    assert.ok(Math.abs(t.angle(start+length)-t.angle(start)-4*Math.PI)<1e-7)
  }
  assert.ok(!game.dead)
 }
})
test('all profiles draw aerial bridges, a central tower, two water gates and curved paving',()=>{
 const game=new Sim(1402),t=new Track(game),first=game.spiralStart-324
 console.log('Garden entry',first)
 for(const profile of quality.keys()){
   const seen=new Set<string>()
   for(let s=first;s<first+816;s+=12){
     populate(s,game,t,{begin(){},end(){},slope(){},put(id,at,x){
       if(id==='bridge'&&at<first+240)seen.add('garden')
       if(id==='pillar'&&x===radius)seen.add('tower')
       if(id.startsWith('coil_'))seen.add('coil')
       if(id==='gate')seen.add(String(at-first-576))
     }},profile,[])
   }
   for(const name of ['garden','tower','coil','90','186'])assert.ok(seen.has(name),name)
 }
})

test('spiral practice restarts on the approach and leaves classic records independent',()=>{
 const game=new Sim(1402)
 game.spiralPractice=true
 for(let run=0;run<2;run++){
   game.reset()
   assert.equal(game.s,2208)
   assert.equal(game.score,0)
   while(!game.dead&&game.s<2413){game.autoplay();game.update(1/30)}
   assert.ok(!game.dead)
 }
 game.select(false,null)
 assert.equal(game.s,0)
})

test('waterfall practice starts 42 metres before the curtain on every retry',()=>{
 const game=new Sim(1402)
 game.spiralPractice='cascades'
 for(let i=0;i<2;i++){
   game.reset()
   assert.equal(game.s,2532)
   assert.equal(game.place(game.s)?.offset,36)
   while(!game.dead&&game.s<2680){game.autoplay();game.update(1/30)}
   assert.ok(!game.dead)
 }
})
