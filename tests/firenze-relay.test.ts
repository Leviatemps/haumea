import test from 'node:test'
import assert from 'node:assert/strict'
import {Dispatch,laneWidth} from '../src/firenze/course'
import {horseTrack,transfer} from '../src/firenze/relayMotion'
import {relay,stride} from '../src/firenze/ride'
import {Hooves} from '../src/firenze/hooves'

test('The horse is on the road from the first practice frame and meets either side of the rider',()=>{
 for(const lane of [-1,0,1])for(const tap of [relay.offer,2586,relay.last]){
   const g=new Dispatch(2)
   g.s=relay.start
   const first=horseTrack(g)!
   assert.ok(first.at>g.s&&first.at-g.s<18&&first.x===laneWidth)
   g.items=[]
   g.s=tap;g.lane=lane;g.x=laneWidth*lane
   const start=horseTrack(g)!
   g.input('up')
   assert.equal(horseTrack(g)!.at,start.at)
   let prev=start,previousX=g.x
   while(g.s<relay.mount){
     g.update(1/120)
     const horse=horseTrack(g)!,pose=transfer(g)
     assert.ok(horse.at>=prev.at&&horse.at-prev.at<=g.speed/120+.0001)
     assert.ok(Math.abs(g.x-previousX)<.14)
     assert.ok(pose.hands>=pose.legs&&pose.arc>=0)
     prev=horse;previousX=g.x
   }
   assert.equal(prev.at,g.s)
   assert.equal(prev.x,g.x)
   assert.equal(g.seat,1)
   assert.equal(transfer(g).arc,0)
 }
})

test('Horse turns into the stable court on a missed mount and on dismount',()=>{
 for(const accepted of [true,false]){
   const g=new Dispatch(9)
   g.s=2586
   if(accepted)g.input('up')
   g.s=accepted?2899:relay.last
   g.items=[]
   let previous=horseTrack(g)!
   let crossed=false
   while(g.s<2920){
     g.update(1/60)
     const horse=horseTrack(g)
     if(!horse)break
     assert.ok(horse.travel>previous.travel&&horse.travel-previous.travel<=g.speed/60+.0001)
     if(horse.x>3.5&&previous.x<=3.5){
       crossed=true
       assert.ok(Math.abs(horse.at-(accepted?2907:2599))<4)
     }
     previous=horse
   }
   assert.ok(crossed&&previous.x>10)
   assert.equal(g.seat,0)
   assert.equal(g.x,0)
 }
})

test('Four varied shoe strikes per stride, silent jumps and a paired landing even at 15 fps',()=>{
 const g=new Dispatch(1)
 g.s=2582;g.input('up')
 const hits:number[][]=[]
 const audio=new Hooves((...hit)=>hits.push(hit))
 const step=()=>audio.step(g,'stone')
 g.s=2640;step()
 for(let i=1;i<=30;i++){g.s=2640+i*stride/6;step()}
 assert.equal(hits.length,20)
 assert.ok(hits.every((h,i)=>h[3]+h[4]<=1.44&&(!i||h[3]!==hits[i-1][3])))
 g.jumpTime=.4
 for(let i=0;i<12;i++){g.s++;step()}
 assert.equal(hits.length,20)
 g.jumpTime=0;g.s++;step()
 assert.equal(hits.length,22)
 assert.ok(hits[21][5]>hits[20][5])
 g.s=relay.end+19;step()
 assert.equal(hits.length,22)
})
