import {station} from '../src/shanghai/metroPath'
import {ribbon} from '../src/shanghai/ribbon'
import {curved} from '../src/shanghai/avenue'
import {front,units,visits,passage} from '../src/shanghai/shops'
import test from 'node:test'
import assert from 'node:assert/strict'
import {at,cellSize,corners,crossings,crossingPhase,heading,slabs,streets,turnSpeed,visibleBlock} from '../src/shanghai/avenue'
import {entry,lane,obstacleX,Run,route} from '../src/shanghai/course'
import {location,residents} from '../src/shanghai/residents'

test('Shanghai · quatre quarts de tour continus, sans obstacle pendant le braquage',()=>{
 assert.deepEqual(corners.map(c=>c.side),[1,-1,-1,1])
 for(const c of corners){
   assert.ok(Math.abs((heading(c.stop)-heading(c.start))*c.side-Math.PI/2)<1e-8)
   assert.ok(turnSpeed(c.s)<.85&&turnSpeed(c.s-20)===1&&turnSpeed(c.s+20)===1)
   assert.ok(route(0).every(o=>Math.abs(o.s-c.s)>=24))
   const g=new Run(0,c.s-22)
   assert.ok(g.cue.includes(c.side>0?'droite':'gauche'))
   g.move('left')
   while(g.distance<c.stop)g.update(1/15)
   assert.equal(g.lane,-1)
   assert.equal(g.hearts,3)
 }
 for(let s=0;s<entry;s+=.125){
   const p=at(s),q=at(s+.125),left=at(s,-lane),right=at(s,lane)
   assert.ok(Math.abs(Math.hypot(p.x-q.x,p.z-q.z)-.125)<1e-7)
   assert.ok(Math.abs(q.a-p.a)<.011)
   assert.ok(Math.abs(Math.hypot(left.x-right.x,left.z-right.z)-2*lane)<1e-7)
 }
 assert.deepEqual(at(entry),{x:0,z:entry,a:0})
})

test('Shanghai · un sol visible sous les trois voies jusqu’au parvis, y compris au mètre 303',()=>{
 const curvedTiles=new Map<number,ReturnType<typeof ribbon>>()
 const tiles=streets.flatMap(([l,r])=>slabs(l,r)).map(t=>({mid:t.mid,q:at(t.mid),half:t.depth/2,width:9.5}))
 for(const {mid,half} of tiles)if(curved(mid-half,mid+half))curvedTiles.set(mid,ribbon(mid,2*half))
 for(const c of corners)tiles.push({mid:c.s,q:c,half:c.radius,width:c.radius})
 for(const {s} of crossings)tiles.push({mid:s,q:at(s),half:6,width:74})
 for(const t of slabs(station,entry-3))tiles.push({mid:t.mid,q:at(t.mid),half:t.depth/2,width:5})
 tiles.push({mid:entry,q:at(entry),half:3,width:3.39})
 for(let s=0;s<=entry;s+=.25)for(const x of [-lane,0,lane]){
   const p=at(s,x)
   assert.ok(tiles.some(({mid,q,half,width})=>{
     if(!visibleBlock(Math.floor(mid/cellSize),s))return false
     const dx=p.x-q.x,dz=p.z-q.z,a=Math.sin(q.a),b=Math.cos(q.a)
     const tile=curvedTiles.get(mid)
     const x=dx*b-dz*a,y=dx*a+dz*b
     if(!tile)return Math.abs(y)<=half+1e-6&&Math.abs(x)<=width+1e-6
     if(Math.abs(s-mid)>half+.1)return false
     const points=tile.geo.attributes.position,indices=tile.geo.index!
     const edge=(u:number,v:number)=>(points.getX(v)-points.getX(u))*(y-points.getY(u))-
       (points.getY(v)-points.getY(u))*(x-points.getX(u))
     // Test the actual triangles, including the two seams between render cells.
     const row=Math.min(tile.n-1,Math.max(0,Math.floor((mid+half-s)*tile.n/(2*half))))
     for(let i=row*72;i<(row+1)*72;i+=3){
       const u=indices.getX(i),v=indices.getX(i+1),w=indices.getX(i+2)
       if(Math.min(edge(u,v),edge(v,w),edge(w,u))>=-1e-5)return true
     }
     return false
   }),'mètre '+s+' / voie '+x)
 }
})

test('Shanghai · les carrefours signalent toutes les voies bloquées, y compris le taxi qui tourne',()=>{
 for(let seed=0;seed<8;seed++)for(const c of crossings){
   const o=route(seed).find(o=>o.s===c.s)!
   assert.equal(o.kind,c.kind)
   assert.equal(crossingPhase(-35),'stop')
   assert.equal(crossingPhase(-22),'wait')
   assert.equal(crossingPhase(0),'walk')
   assert.ok(Math.abs(obstacleX(o,c.s-22))>10)
   for(const direction of [-1,0,1]){
     const g=new Run(seed,c.s-14)
     if(direction)g.move(direction<0?'left':'right')
     g.update(.38)
     const blocked=direction===o.lane||!!o.turn&&direction===0
     assert.equal(g.cue.includes('Esquive'),blocked)
     while(g.distance<c.s+1)g.update(1/15)
     assert.equal(g.hearts,blocked?2:3)
   }
 }
})

test('Shanghai · passants reproductibles, dialogues alternés et trottoirs dégagés',()=>{
 for(const seed of [0,1,7,28]){
   const people=residents(seed)
   assert.deepEqual(people,residents(seed))
   assert.equal(new Set(people.map(a=>a.role)).size,7)
   for(const [i,p] of people.entries()){
     for(const delta of [-55,-12,0,4]){
       const v=location(p,p.s+delta,seed)
       assert.ok(Number.isFinite(v.cycle+v.x+v.z+v.yaw))
       assert.ok(Math.abs(v.side)>lane+1)
       assert.ok(v.walk>=0&&v.walk<=1)
     }
     if(p.partner===1&&p.role==='chat'){
       const partner=people[i+1]
       assert.equal(partner.phase,p.phase)
       assert.equal(partner.partner,-1)
       assert.equal(partner.role,'chat')
       for(let s=p.s-20;s<=p.s+8;s+=.5){
         const a=location(p,s,seed),b=location(partner,s,seed)
         assert.ok(!(a.talking&&b.talking))
         assert.equal(a.gaze,b.gaze)
       }
     }
   }
 }
 assert.notDeepEqual(residents(0),residents(1))
})

test('Shanghai · les piétons attendent le vert et la libération de leur côté',()=>{
 for(const seed of [0,1])for(const c of crossings){
   const people=residents(seed).filter(a=>a.role==='cross'&&a.s===c.s)
   assert.equal(people.length,2)
   for(const p of people){
     assert.equal(location(p,c.s-20,seed).walk,0)
     const blocked=p.partner===(seed?-c.side:c.side)
     assert.equal(location(p,c.s,seed).walk,blocked?0:1)
   }
 }
})

test('Shanghai · coupes et accessoires variés, indépendants du choix du visage',()=>{
 const faces=new Map<number,Set<number>>()
 for(const seed of [0,1,2,3,4]){
   const people=residents(seed)
   assert.equal(new Set(people.map(p=>p.cut)).size,10)
   assert.equal(new Set(people.map(p=>p.build)).size,12)
   assert.equal(new Set(people.map(p=>p.hair)).size,20)
   for(const [i,p] of people.entries()){
     assert.notEqual(p.cut,people[i-1]?.cut)
     assert.ok(!p.skirt||!p.shorts)
     assert.ok(p.cut!==3||p.skirt)
     assert.ok(p.tile>=0&&p.tile<36)
     assert.ok(p.length>0&&p.stride>0&&p.swing>0)
     if(!faces.has(p.tile))faces.set(p.tile,new Set())
     faces.get(p.tile)!.add(p.cut)
   }
 }
 assert.equal(faces.size,36)
 for(const looks of faces.values())assert.ok(looks.size>=3)
})

test('Shanghai · vitrines, entrée, sortie et portes synchronisées sur les deux trottoirs',()=>{
 assert.equal(new Set(units.map(u=>u.kind)).size,7)
 for(let seed=0;seed<12;seed++){
   const guests=residents(seed).filter(p=>p.visit)
   assert.equal(guests.length,visits(seed).length)
   const cases=new Set()
   for(const p of guests){
     const visit=p.visit!,shop=visit.shop
     cases.add([visit.exiting,shop.sliding].join())
     const {x,z,a}=shop.frame
     const plane={x:x+shop.offset*Math.sin(a)+front*shop.side*Math.cos(a),
       z:z+shop.offset*Math.cos(a)-front*shop.side*Math.sin(a)}
     const mid=location(p,visit.at,seed)
     assert.ok(Math.hypot(plane.x-mid.x,plane.z-mid.z)<.001)
     assert.equal(passage(visit,visit.at-24).open,0)
     assert.equal(passage(visit,visit.at+24).open,0)
     for(let d=-23;d<=23;d+=.25){
       const f=passage(visit,visit.at+d)
       if(Math.abs(Math.abs(f.x)-front)<.43)assert.equal(f.open,1)
       assert.equal(location(p,visit.at+d,seed).side,f.x)
     }
     assert.equal(Math.abs(location(p,visit.at+16,seed).side)<front,visit.exiting)
   }
   assert.ok(cases.size>=2)
 }
})

test('Shanghai · les marcheurs ralentissent sans saut de pose et dégagent le passage',()=>{
 for(const seed of [0,1,7]){
   const walkers=residents(seed).filter(p=>p.speed>0&&!p.visit&&p.role!=='cross')
   const close=walkers.filter(p=>Math.abs(p.x)<3.6)
   assert.ok(close.length>0)
   for(const p of close){
     assert.ok(Math.abs(location(p,p.s,seed).side)>Math.abs(p.x)+.20)
   }
   for(const p of walkers){
     let prev=location(p,p.s-30,seed)
     for(let i=-119;i<=18;i++){
       const v=location(p,p.s+i*.25,seed)
       assert.ok(Math.hypot(v.x-prev.x,v.z-prev.z)<.07)
       assert.ok(v.cycle>=prev.cycle&&v.cycle-prev.cycle<.05)
       assert.ok(Math.abs(v.side)>lane+1)
       prev=v
     }
   }
 }
})
