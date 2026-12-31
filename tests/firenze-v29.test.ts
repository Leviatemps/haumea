import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {finish,roadSpeed,type Branch} from '../src/firenze/course'
import {places,perspective,Soundscape,surroundings,type Place} from '../src/firenze/soundscape'

function gain(s:number,b:Branch,key:Place){
 const {left,right,blend}=surroundings(s,b)
 const amount=left===key?Math.cos(blend*Math.PI/2):right===key?Math.sin(blend*Math.PI/2):0
 return Math.abs(amount)<1e-8?0:amount
}

test('Every quarter has a local clip and crossfades smoothly through both paths and delivery seams',()=>{
 for(const [i,key] of places.entries()){
   assert.ok(statSync('public/assets/audio/firenze/'+key+'.mp3').size>100000)
   assert.equal(gain(i*500+100,0,key)>0,true)
 }
 for(const b of [-1,1] as const){
   let last=places.map(k=>gain(finish-.5,b,k))
   for(let s=0;s<=finish;s+=.5){
     const current=places.map(k=>gain(s,b,k))
     assert.ok(Math.abs(current.reduce((sum,n)=>sum+n*n,0)-1)<1e-8)
     assert.ok(current.filter(Boolean).length<=2)
     current.forEach((v,i)=>assert.ok(Math.abs(v-last[i])<.05,'abrupt change at '+s))
     last=current
   }
 }
 assert.equal(gain(281,-1,'mercato'),1)
 assert.equal(gain(281,1,'arno'),1)
 assert.equal(gain(4980,0,'tetti')>0,true)
})

test('Workshops, river, dome, balconies and the downhill respond to position and speed',()=>{
 const at=(key:Place,s:number,b:Branch=0,x=0,speed=14)=>perspective(key,s,b,x,speed)
 assert.ok(at('arti',613).pan<0&&at('arti',637).pan>0)
 assert.ok(at('arno',1700).pan>0&&at('duomo',3935).pan<0)
 assert.ok(at('arno',1700,1).gain>at('arno',1700,-1).gain)
 assert.ok(at('mercato',1170,1).gain<at('mercato',1170,-1).gain)
 assert.ok(at('discesa',4260,0,0,19).gain>at('discesa',4260,0,0,13).gain)
 for(const key of places)assert.ok(at(key,540,0,-1.9).pan>at(key,540,0,1.9).pan)
})

test('River, birds and market ambience are 20% louder without raising bells or wheels',()=>{
 const level=(key:Place,s:number)=>perspective(key,s,0,0,14).gain
 for(const [key,s,base] of [
   ['tetti',18,.85],['mercato',1270,.87],['arno',281,.87],['arno',1785,.87],['giardino',2095,.93*.93]
 ] as const)assert.ok(Math.abs(level(key,s)-base*1.2)<1e-8)
 assert.equal(level('duomo',3935),.85)
 assert.equal(perspective('discesa',4260,0,0,12).gain,.68*.85)
})

class Param{
 value=0
 setTargetAtTime(v:number){this.value=v}
}
class Channel{
 pan=new Param();gain=new Param();playbackRate=new Param()
 delayTime=new Param();frequency=new Param();Q=new Param()
 connect(dest:Channel){return dest}
 disconnect(){}
}
class Source extends Channel{
 loop=false
 active=false
 start(){assert.ok(this.loop);this.active=true}
 stop(){this.active=false}
}
class Context{
 currentTime=0
 sources:Source[]=[]
 filters:Channel[]=[]
 createBufferSource(){const v=new Source();this.sources.push(v);return v}
 createGain(){return new Channel()}
 createDelay(){return new Channel()}
 createStereoPanner(){return new Channel()}
 createBiquadFilter(){const v=new Channel();this.filters.push(v);return v}
 async decodeAudioData(){return {duration:14}}
}

test('The city streams ahead, shades vaults, bounds active sources and stops on restart',async t=>{
 const seen=new Set<string>()
 t.mock.method(globalThis,'fetch',async(url:string)=>{
   seen.add(url)
   return {ok:true,arrayBuffer:async()=>new ArrayBuffer(16)}
 })
 const ctx=new Context()
 const city=new Soundscape(ctx as unknown as AudioContext,new Channel() as unknown as GainNode)
 const playing=()=>ctx.sources.filter(v=>v.active).length
 for(let s=0;s<=finish;s++){
   const tick=()=>city.update(s,-1,0,roadSpeed(s)/3.6)
   tick()
   await new Promise(resolve=>setImmediate(resolve))
   assert.equal(tick(),true)
   assert.ok(playing()>=1&&playing()<=2)
   if(s===510)assert.ok(ctx.filters[0].frequency.value<4000)
   if(s===550)assert.ok(ctx.filters[0].frequency.value>9000)
   ctx.currentTime+=.06
 }
 assert.equal(seen.size,10)
 assert.ok(ctx.sources.length<24)
 city.reset()
 assert.equal(playing(),0)
})

test('Missing audio never blocks progress or makes a request on every frame',async t=>{
 const mock=t.mock.method(globalThis,'fetch',async()=>({ok:false}))
 const city=new Soundscape(new Context() as unknown as AudioContext,new Channel() as unknown as GainNode)
 city.update(1720,0,0,14)
 await new Promise(resolve=>setImmediate(resolve))
 for(let i=0;i<60;i++)assert.equal(city.update(1720,0,0,14),'unavailable')
 assert.equal(mock.mock.callCount(),1)
})
