import test from 'node:test'
import assert from 'node:assert/strict'
import {Color} from 'three/webgpu'
import {atmosphere} from '../src/render/motion'
import {daylightSky,flight,splash} from '../src/render/seasons'

test('outdoor sky stays at full daylight over repeated runs through the former night interval',()=>{
  const color=new Color()
  for(let s=0;s<=6300;s+=5){
    const {shade,fire}=atmosphere({s,loopStart:636,biome:()=> 'lake'})
    assert.equal(daylightSky(color,shade,fire).getHex(),0xffffff)
  }
  assert.ok(daylightSky(color,1,0).r<.2)
  assert.ok(daylightSky(color,0,1).b<.2)
  assert.equal(daylightSky(color,0,0).getHex(),0xffffff)
})

test('birds fly clear of the lanes and recycle only while invisible',()=>{
  for(let i=0;i<5;i++){
    let last=flight(0,i)
    for(let d=0;d<500;d+=.25){
      const bird=flight(d,i)
      assert.ok(Math.abs(bird.x)>3.4)
      if(Math.abs(bird.at-last.at)>2)assert.equal(last.size+bird.size,0)
      last=bird
    }
  }
})

test('spray stays outside the raft and falls back into the water',()=>{
  for(let i=0;i<48;i++){
    for(let t=0;t<1;t+=.01){
      const p=splash(t,i,21,true)
      assert.ok(Math.abs(p.x)>=.7&&p.y>0&&p.y<1&&p.z>=0&&p.z<6)
      assert.ok(p.size>=0&&p.size<.05)
    }
  }
})
