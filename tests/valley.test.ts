import test from 'node:test'
import assert from 'node:assert/strict'
import {rosette,swifts} from '../src/render/valley'
import {Course} from '../src/sim/course'
import {Track} from '../src/render/track'
import {populate} from '../src/render/layout'
test('roadside flowers and birds stay within the mobile geometry budget',()=>{
 const flower=rosette().geometry,wing=swifts().geometry
 for(const g of [flower,wing]){
   g.computeBoundingSphere()
   assert.ok(Number.isFinite(g.boundingSphere?.radius))
 }
 const c=new Course();c.reset(1403)
 const track=new Track(c)
 let peak=0
 for(let d=0;d<3000;d+=3){
   c.extend(d)
   let plants=0,masks=0
   populate(d,{divideStart:c.divideStart,items:c.items,seed:1403,place:x=>c.place(x),height:x=>c.height(x),biome:x=>c.biome(x)},track,{
     begin(){},end(){},slope(){},
     put(id,s,x=0){
       if(id==='bloom'){plants++;assert.ok(Math.abs(x)>3.4)}
       if(id==='shade')masks++
     }
   },0,[])
   peak=Math.max(peak,plants*flower.index!.count/3+masks*2+12*wing.index!.count/3)
 }
 console.log('Additional triangles at peak',peak+192)
 assert.ok(peak>100&&peak<2600)
})
