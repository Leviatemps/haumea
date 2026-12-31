import test from 'node:test'
import assert from 'node:assert/strict'
import {StreetSounds} from '../src/firenze/sound'
import {workShift} from '../src/firenze/daily'
import {mixer} from '../src/firenze/mixer'
import {storage} from '../src/config'

class Param{
 value=0
 setTargetAtTime(v:number){this.value=v}
}
class Channel{
 pan=new Param();gain=new Param();playbackRate=new Param()
 delayTime=new Param();frequency=new Param();Q=new Param()
 next!:Channel
 connect(dest:Channel){this.next=dest;return dest}
 disconnect(){}
}
class Source extends Channel{
 buffer!:{key:string,duration:number}
 stopped=false
 start(){played.push(this)}
 stop(){this.stopped=true}
}
const played:Source[]=[]
const cues=(key:string)=>played.filter(e=>e.buffer.key.endsWith('/'+key+'.mp3'))
const song=new Channel()
class Context{
 currentTime=0
 destination=new Channel()
 createMediaElementSource(){return song}
 createBufferSource(){return new Source()}
 createGain(){return new Channel()}
 createDelay(){return new Channel()}
 createStereoPanner(){return new Channel()}
 createBiquadFilter(){return new Channel()}
 async decodeAudioData(key:string){return {key,duration:12}}
 async resume(){}
 async suspend(){}
}

test('Firenze sound controls preserve custom silences and check saved volumes',t=>{
 t.mock.method(storage,'read',()=>({music:0,city:111,effects:-2}))
 assert.deepEqual(mixer().levels,{music:0,city:100,effects:0})
})

test('Street actions follow visible events, speaker position and independent volume controls',async t=>{
 const original=globalThis.AudioContext
 Object.assign(globalThis,{AudioContext:Context})
 t.after(()=>Object.assign(globalThis,{AudioContext:original}))
 t.mock.method(globalThis,'fetch',async(url:string)=>({ok:true,arrayBuffer:async()=>url}))
 const audio=new StreetSounds(),music={} as HTMLAudioElement
 audio.enable(75,90,music,32)
 await new Promise(resolve=>setImmediate(resolve))
 const dog={}
 for(let i=0;i<12;i++)audio.bark(dog,2,4,4)
 assert.equal(cues('cane').length,1)
 assert.ok(cues('cane')[0].next.next.pan.value>0)
 const worker={}
 for(let i=0;i<200;i++){
   const shift=workShift(0,i/30)
   const before=cues('martello').length
   audio.hammer(worker,-5,2,shift.cycle,shift.active)
   if(cues('martello').length>before){
     assert.ok(shift.hammer<.02&&shift.active>=.6)
     assert.ok(cues('martello').at(-1)!.next.next.pan.value<0)
   }
 }
 assert.ok(cues('martello').length>=5)
 const frame=()=>audio.mix(false,12)
 audio.begin(0)
 audio.person({},-4,1,0,true,.2,0,1)
 audio.person({},4,1,0,true,.2,0,.2)
 audio.cock({},2,5,12)
 audio.cart(-4,17,2)
 frame()
 const [left,right]=cues('piazza')
 assert.ok(left.next.next.pan.value<0&&right.next.next.pan.value>0)
 assert.ok(left.next.gain.value>right.next.gain.value)
 assert.equal(cues('gallo')[0].next.gain.value,.88*1.2)
 const expected=(1-Math.hypot(4,1)/19)*1.2
 assert.ok(Math.abs(left.next.gain.value-expected)<1e-8)
 assert.ok(Math.abs(right.next.gain.value-expected*Math.sqrt(.12+.88*.2))<1e-8)
 const wheel=cues('carro')[0],far=wheel.next.gain.value,rate=wheel.playbackRate.value
 assert.ok(wheel.next.next.pan.value<0)
 audio.begin(0)
 audio.cart(1,1,3)
 frame()
 assert.equal(cues('carro').length,1)
 assert.ok(wheel.next.next.pan.value>0&&wheel.next.gain.value>far&&wheel.playbackRate.value>rate)
 audio.begin(0);frame()
 assert.ok(wheel.stopped)
 assert.equal(left.next.gain.value,0)
 assert.equal(cues('gallo')[0].next.gain.value,0)
 for(const s of [0,45,46,90,116,3500,3881,3900,3960])audio.district(s,0,0,14,false)
 const bells=cues('campana')
 assert.equal(bells.length,2)
 assert.ok(bells[0].next.gain.value<bells[1].next.gain.value)
 audio.mix(true,12)
 const fx=cues('cable')[0].next.next.next.gain
 const city=wheel.next.next.next.gain
 assert.deepEqual([fx.value,city.value,song.next.gain.value],[.75,.9,.32])
 audio.enable(0,83,music,0)
 assert.deepEqual([fx.value,city.value,song.next.gain.value],[0,.83,0])
 audio.enable(55,0,music,44)
 assert.deepEqual([fx.value,city.value,song.next.gain.value],[.55,0,.44])
 audio.reset()
 assert.ok(played.every(source=>source.stopped))
})
