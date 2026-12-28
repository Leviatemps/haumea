import test from 'node:test'
import assert from 'node:assert/strict'
import {Sound} from '../src/audio'

test('mobile preparation decodes once per asset and respects mute',async()=>{
  const original=globalThis.fetch
  const files:string[]=[]
  let decoded=0
  class Decoder {
    async decodeAudioData(){decoded++;return {}}
  }
  Object.defineProperty(globalThis,'window',{value:{OfflineAudioContext:Decoder},configurable:true})
  Object.defineProperty(globalThis,'OfflineAudioContext',{value:Decoder,configurable:true})
  globalThis.fetch=async url=>{
    files.push(String(url))
    return new Response(new Uint8Array([0]))
  }
  try{
    const audio=new Sound()
    audio.set(1,1,true)
    await audio.prepare()
    assert.equal(files.length,0)
    audio.set(1,1,false)
    await Promise.all([audio.prepare(),audio.prepare()])
    assert.equal(decoded,4)
    assert.equal(new Set(files).size,4)
    assert.equal(files.length,4)
  }finally{
    globalThis.fetch=original
    Reflect.deleteProperty(globalThis,'window')
    Reflect.deleteProperty(globalThis,'OfflineAudioContext')
  }
})
