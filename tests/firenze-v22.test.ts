import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {center,clearCrossing,laneWidth,level,makeRoute} from '../src/firenze/course'
import {character,crossing,walkingClock,chaseBall,makeRoom,neighbourhood,passBall,personalGesture,progress} from '../src/firenze/neighbours'
import {dressFor} from '../src/firenze/tailoring'
import {bendArm} from '../src/firenze/stride'
import {population,merchants} from '../src/firenze/quarter'
import {streetLife} from '../src/firenze/life'

const almost=(a:number,b:number,tolerance=1e-8)=>assert.ok(Math.abs(a-b)<tolerance,a+' vs '+b)
test('Firenze V22 — walking companions use a shared pace with individual stride, phase and clothes',()=>{
 for(let seed=0;seed<48;seed++){
   const {people,reserved}=neighbourhood(seed,makeRoute(0,seed))
   const crowd=makeRoom(population(seed,merchants(seed)),reserved)
   assert.ok(people.some(p=>p.seat==='watching'))
   assert.ok(people.filter(p=>p.companion).length>=6)
   for(const a of people){
     assert.ok(clearCrossing(a.s,6))
     for(const b of [-1,1] as const)assert.ok(Math.abs(a.x-center(a.s,b))>laneWidth+.8)
     if(a.seat){
       assert.ok(character(a).person.older)
       for(const gap of [-.8,.8])almost(level(a.s),level(a.s+gap),.003)
     }
     if(a.player)assert.ok(character(a).person.child)
     if(a.companion?.seat===0){
       const friend=people.find(p=>p!==a&&p.companion?.scene===a.companion?.scene)!
       assert.equal(a.pace,friend.pace)
       const p=character(a),q=character(friend)
       assert.equal(p.action,'go');assert.equal(q.action,'go')
       assert.notEqual(p.phase,q.phase)
       assert.notEqual(p.stride,q.stride)
       const recent:number[]=[]
       const left=dressFor(a.i,recent),right=dressFor(friend.i,recent,left)
       assert.notEqual(left.tone,right.tone)
       assert.notEqual(left.hat>>1,right.hat>>1)
       assert.notEqual(left.coat>>1,right.coat>>1)
     }
   }
   for(const a of crowd){
     if(a.part)assert.equal(crowd.filter(p=>p.part?.scene===a.part?.scene).length,a.part.scene.members.length)
     assert.ok(!reserved.some(r=>(r.side===a.side||a.activity==='cross')&&Math.abs(r.s-a.s)<r.radius))
   }
 }
})

test('Firenze V22 — costume combinations, reactions and habits persist across pauses without a common metronome',()=>{
 const moods=new Set(),actions=new Set(),habits=new Set(),styles=new Set(),pauses=new Set()
 const recent:number[]=[]
 for(let i=0;i<512;i++){
   const a={s:1100,x:3.1,side:1,i,role:'walker',activity:'pass'} as const
   const profile=character(a)
   assert.deepEqual(character(a),profile)
   moods.add(profile.mood);actions.add(profile.action);habits.add(profile.habitName)
   const {tone,grain,locks,coat,sleeve,hat}=dressFor(i,recent)
   assert.equal(new Set(recent).size,recent.length)
   styles.add([tone,grain,locks,coat,sleeve,hat].join('-'))
   const pose=personalGesture(profile,12.7)
   assert.ok(pose.weight>=0&&pose.weight<=1)
   assert.deepEqual(pose,personalGesture(profile,12.7))
   pauses.add(profile.pause)
 }
 assert.equal(moods.size,4);assert.equal(actions.size,4);assert.equal(habits.size,5)
 assert.ok(styles.size>500&&pauses.size>500)
})

test('Firenze V22 — speed integrates to stride distance through hesitation, stop and reversal',()=>{
 const p=character({i:97,side:1,x:4,s:1200})
 for(const action of ['go','turn','stop','hesitate'] as const){
   const profile={...p,action,duration:.91}
   let last=progress(profile,3)
   const dt=1/240
   for(let j=1;j<=960;j++){
     const now=progress(profile,3-j*dt)
     const delta=now.distance-last.distance
     assert.ok(delta>=-1e-12&&delta<=dt+1e-12)
     almost(Math.abs(now.travelled-last.travelled),delta)
     almost(delta,(now.speed+last.speed)*.5*dt,.00002)
     assert.ok(now.rotate>=last.rotate&&now.rotate-last.rotate<.01)
     last=now
   }
   const middle=progress(profile,p.timing)
   almost(middle.speed,action==='go'?1:action==='hesitate'?.32:0)
   almost(last.rotate,action==='turn'?1:0)
   almost(progress(profile,0).travelled,0)
 }
})

test('Firenze V22 — the two children meet each kick and the ball returns without a jump or lane incursion',()=>{
 const game=neighbourhood(0).people.find(p=>p.game)!.game!
 for(let n=4;n<10;n++){
   const kick=game.period*n-game.phase
   const before=passBall(game,kick-.000001),after=passBall(game,kick+.000001)
   assert.equal(before.from,-after.from)
   almost(before.along,after.along,.00001)
   almost(before.height,after.height,.00001)
   for(const player of [-1,1]){
     const a=chaseBall(game,player,kick-.000001),b=chaseBall(game,player,kick+.000001)
     almost(a.at,b.at)
     almost(a.kick,b.kick,.00001)
     if(player===after.from){
       assert.ok(b.kick>.99)
       almost(Math.abs(game.at+after.along-b.at),.28,.00001)
     }else assert.equal(b.kick,0)
   }
   for(let j=0;j<120;j++){
     const ball=passBall(game,kick+j*game.period/120)
     assert.ok(ball.height>=0&&ball.height<=game.loft)
     assert.ok(Math.abs(ball.along)<=1.431&&game.space-.127>laneWidth+.8)
   }
 }
})

test('Firenze V22 — elbow guidance preserves both arm lengths when reaching a temple or crossing the arms',()=>{
 for(const side of [-1,1])for(const target of [[.125,1.644,.045],[-.168,1.167,.178],[.073,1.43,.123],[.43,.79,.34]]){
   for(let j=0;j<=60;j++){
     const rate=j/60
     const {ex,ey,ez,hx,hy,hz}=bendArm(.2*side,1.354,.267*side,1.109,.121,
       side*(.24+rate*(target[0]-.24)),.83+rate*(target[1]-.83),.06+rate*(target[2]-.06))
     almost(Math.hypot(ex-.2*side,ey-1.354,ez),.279)
     almost(Math.hypot(ex-hx,ey-hy,ez-hz),.279)
   }
 }
})

test('Firenze V22 — street scenes and cloth deformation return to the same pose after a seek',()=>{
 const scene=new T.Scene(),render=streetLife(scene)
 const seed=7,route=makeRoute(0,seed)
 const sample=(s:number,t:number)=>{
   render(s,t,center(s),[],seed,12,route)
   const pose:number[]=[]
   for(const batch of scene.children as T.InstancedMesh[]){
     assert.ok(batch.count<=batch.instanceMatrix.count)
     for(const attr of [batch.instanceMatrix,batch.geometry.attributes.cut,batch.geometry.attributes.strideZ]){
       if(attr)pose.push(...attr.array.slice(0,attr.itemSize*batch.count))
     }
   }
   assert.ok(pose.every(Number.isFinite))
   return pose
 }
 for(const a of neighbourhood(seed,route).people){
   if(!a.seat&&a.companion?.seat!==0)continue
   const s=a.s-6
   const first=sample(s,14.18)
   assert.ok(first.length>0)
   assert.notDeepEqual(first,sample(s,14.63))
   sample(s+80,26.4)
   assert.deepEqual(first,sample(s,14.18))
 }
})

test('Firenze V22 — crossings stay at walking speed and clear both outer lanes before the runner arrives',()=>{
 for(let i=0;i<80;i++){
   const p=character({s:2077,x:-3.49,side:-1,i,role:'walker',activity:'cross'})
   let from=0
   for(let j=0;j<=420;j++){
     const seconds=7-j/60
     const {fraction,rate}=crossing(p,seconds)
     const metresPerSecond=(fraction-from)*6.98*60
     assert.ok(metresPerSecond>=-1e-10&&metresPerSecond<2.25)
     assert.ok(rate>=0&&rate<=1)
     if(seconds<.85)almost(fraction,1)
     from=fraction
     const clock=walkingClock(seconds,p.phase)
     assert.ok(clock.time<=2.6&&clock.speed>=0&&clock.speed<=1)
     if(seconds<1.3){almost(clock.time,seconds);almost(clock.speed,1)}
   }
 }
})
