import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {center,level,Dispatch,wire} from '../src/firenze/course'
import {streetLife} from '../src/firenze/life'
import {wildlife} from '../src/firenze/wildlife'
import {StreetSounds} from '../src/firenze/sound'

class Param{
 value=0
 setTargetAtTime(v:number){this.value=v}
}
class Channel{
 pan=new Param()
 gain=new Param()
 playbackRate=new Param()
 connect(dest:Channel){return dest}
 disconnect(){}
}
class Source extends Channel{
 buffer!:string
 stopped=false
 start(){played.push(this)}
 stop(){this.stopped=true}
}
const played:Source[]=[]
const count=(name:string)=>played.filter(v=>v.buffer.endsWith(name+'.mp3')).length
let now=0
class Context{
 get currentTime(){return now}
 createGain(){return new Channel()}
 createStereoPanner(){return new Channel()}
 createBufferSource(){return new Source()}
 async decodeAudioData(bytes:string){return bytes}
 async resume(){}
 async suspend(){}
}

test('Firenze plays local cues from actual movement, and stops the pulley on release',async t=>{
 const original=globalThis.AudioContext
 Object.assign(globalThis,{AudioContext:Context})
 t.after(()=>Object.assign(globalThis,{AudioContext:original}))
 t.mock.method(globalThis,'fetch',async(url:string)=>({ok:true,arrayBuffer:async()=>url}))
 const audio=new StreetSounds(),g=new Dispatch()
 audio.enable(75)
 await new Promise(resolve=>setImmediate(resolve))
 const frame=()=>{audio.mix(g.onWire,g.speed);now+=.05}
 g.s=wire.catch
 frame()
 assert.equal(played.length,0)
 g.tookWire=true
 frame();frame()
 assert.equal(count('cable'),1)
 assert.equal(played[0].stopped,false)
 g.s=wire.release
 frame()
 assert.ok(played[0].stopped)

 const person={}
 const walk=(cycle:number,motion:number)=>{
   audio.begin(0)
   audio.person(person,-3,1,0,false,cycle,motion)
   frame()
 }
 walk(.4,1);walk(.47,1);walk(.53,1);walk(.58,1);walk(1.03,0)
 assert.equal(count('passi'),1)
 audio.reset()
 played.length=0
 const life=streetLife(new T.Scene(),undefined,[],true,audio)
 const flock=wildlife(12)
 const market=(s:number)=>{
   g.s=s
   audio.begin(level(s))
   life(s,now,center(s),flock,1,g.speed,g.items)
   frame()
 }
 for(let s=985;s<1002;s+=.5)market(s)
 assert.equal(count('gallo'),0)
 for(let s=1002;s<1100;s+=.5)market(s)
 assert.equal(count('gallo'),1)
 assert.ok(count('passi')>0)
 assert.ok(count('piazza')>0)
 assert.equal(count('cable'),0)
 audio.reset()
 assert.ok(played.every(v=>v.stopped))
 audio.enable(0)
 const total=played.length
 for(let s=1002;s<1040;s+=1)market(s)
 assert.equal(played.length,total)
})
