import * as T from 'three/webgpu'
import type {Sim,Item} from '../sim'
import {telegraph} from '../sim/duels'
import type {Batch} from './track'
const palettes=[0x147f62,0x645b51,0xaa3021,0x1762a1]
const skins=['jade','granite','emberwing','marine']
const sparks=['venom','amber','flame','foam']
export function installGuardians(b:Batch){
  const sphere=new T.IcosahedronGeometry(1,1),block=new T.DodecahedronGeometry(1)
  for(let i=0;i<4;i++){
    b.add(skins[i],new T.Mesh(i===1?block:sphere,new T.MeshStandardMaterial({color:palettes[i],flatShading:true,roughness:.65})),86,false)
    b.add(sparks[i],new T.Mesh(sphere,new T.MeshBasicMaterial({color:[0xbfff56,0xffac20,0xff6226,0x80faff][i]})),80,false)
  }
  b.add('tusk',new T.Mesh(new T.ConeGeometry(1,2,7),new T.MeshStandardMaterial({color:0xffda88})),48,false)
  b.add('obsidian',new T.Mesh(sphere,new T.MeshStandardMaterial({color:0x132129})),40,false)
}
const unit=(t:number)=>Math.max(0,Math.min(1,t))
export function guardian(b:Batch,g:Sim){
  const a=g.arena
  if(!a)return
  const i=a.boss,t=g.time,k=skins[i],lit=sparks[i]
  const move=g.strike
  const p=move?(move.s-g.s)/g.speed:5
  const windup=Math.sin(Math.PI*unit(2.22-p))
  const lift=7*(1-unit((g.s-a.start)/25))+8*(1-unit((a.end-g.s)/35))
  const z=g.s+12+lift-windup*2
  const x=Math.sin(t*1.6)*(i===1?.4:1.55)
  const y=3.15+lift+Math.sin(t*3)*.25-windup*.52
  const put=(mat:string,d:number,u:number,v:number,w:number,h:number,l:number,roll=0,pitch=0)=>b.put(mat,z+d,x+u,y+v,0,w,h,l,pitch,roll)
  if(i===1){
    put(k,1,0,-1.7,1.9,1.5,1.1)
    put(lit,-.1,0,-1.48,.46,.54,.24)
    for(const s of [-1,1]){
      const punch=(s===((move?.x??0)<0?-1:1)?1:.35)*windup
      put(k,.68,2*s,-.83,1,.95,1)
      put(k,-.22-punch,2.52*s,-1.9+punch*1.7,.76,.93,.84)
      for(let j=0;j<3;j++)put(lit,-.96-punch,s*(2.15+.31*j),-1.77+punch*1.7,.1,.29,.12)
    }
  }else{
    for(let n=0;n<18;n++){
      const q=n/18,r=(1-q*.79)*(i===3?1.18:.82)
      put(k,1+n*.51,Math.sin(t*3-q*8)*q*3,-q*3.1,r,r,.79)
      if(n%2===0)put('tusk',1+n*.51,Math.sin(t*3-q*8)*q*3,-q*3.1+r,.19,r*.71,.18,0,-.52)
    }
    for(const s of [-1,1])for(let n=0;n<8;n++){
      const q=n/8,wing=i===2,flare=wing?Math.sin(t*4)*.7:.34
      const u=wing?1.2+q*4:1+Math.sin(q*2.9)*(i===0?1:1.44)
      const v=wing?flare*u-q*1.35:1-q*2.95
      put(k,1.2+q*.5,s*u,v,.56,.52,wing?2.45-q*2:.61,s*flare)
      put(lit,wing?-.8+q*2.4:.66,s*u,v,.23,.09,.19,s*flare)
    }
  }
  put(k,0,0,0,1.45,1.02,1.17)
  put(k,-.93,0,-.32,.94,.46,.79)
  put('obsidian',-1.18,0,-.65,.85,.23+windup*.24,.44)
  put(lit,-1.57,0,-.66,.59,.056+windup*.19,.12)
  for(const s of [-1,1]){
    put('obsidian',-.9,.69*s,.11,.52,.33,.23,s*.28)
    put(lit,-1.1,.69*s,.12,.34,.14,.12,s*.28)
    put('tusk',.14,.91*s,1,.29,i===2?1.35:.83,.33,-s*.44,-.33)
    put('tusk',-1.56,.63*s,-.79,.14,.38,.14,Math.PI+s*.12)
  }
  put(lit,-.97,0,.62,.18,.32,.13)
}
export function attack(b:Batch,g:Sim,o:Item){
  const a=g.arena
  if(!a)return
  const i=a.boss,k=skins[i],lit=sparks[i],s=o.s,t=g.time
  const d=(s-g.s)/g.speed
  if(d>telegraph)return
  const lane=o.kind==='rock',high=o.kind==='branch'
  b.put('warning',s,o.x,.065,0,lane?2.32:7,3.8,1,-Math.PI/2)
  const flight=unit((d-.52)/1.45)
  const at=s-flight*(s-g.s-10)
  const h=high?1.64:lane?.92:.34
  if(lane&&i===1){
    b.put(k,at,o.x*(1-flight),h+flight*2+Math.sin(flight*Math.PI)*2,0,.96,.98,.91,t*4,t*3)
    b.put(lit,at,o.x*(1-flight),h+flight*2+Math.sin(flight*Math.PI)*2,0,1.01,.22,.97,t*4,t*3)
    return
  }
  const count=lane?5:17
  for(let j=0;j<count;j++){
    const u=j/(count-1)-.5
    const x=o.x+u*(lane?1.35:6.42)
    const y=h+flight*2.6+.065*Math.sin(t*7+j)
    const size=lane?.55:.39
    const pos=i===0?x+(o.x<0?-1:1)*flight*5:x*(1-flight)
    b.put(k,at,pos,y,0,size,size*(lane?1.63:1),size)
    b.put(lit,at-.14,pos,y+size*(lane?1.31:.68),0,size*.8,i===2?size*(1+.66*Math.sin(j+t*8)):.17,size*.71)
    if(i===2)b.put('fire',at-.37,pos,y+.19,0,.84,lane?2.35:.92,1)
    if(i===3)b.put('glow_shield',at,pos,y+.37,0,1.12)
    if(i===0&&j%3===0)b.put('tusk',at,pos,y+size,0,.12,.29,.13)
  }
}
