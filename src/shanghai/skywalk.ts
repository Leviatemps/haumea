import * as T from 'three'
import {bankAt,at,skyStart,skyEnd,radius} from './avenue'
import {height as h} from './course'
import {Parts,cube,glow} from './geometry'

// Shared cross sections keep the floor, kerbs, rails and collision lanes
// concentric. A single indexed mesh carries uninterrupted pavement UVs.
export function skywalk(p:Parts,start:number,end:number,tiles:T.Material){
 const xyz:number[]=[],uv:number[]=[],indices:number[]=[]
 const half=5.25
 let arc=0
 const deck=new T.BufferGeometry()
 for(let i=0;i<=(end-start)*2;i++){
   const s=start+i*.5,q=at(s),prev=at(s-.5)
   const length=Math.hypot(q.x-prev.x,q.z-prev.z)
   if(i)arc+=length
   for(const k of [-1,1]){
     const v=at(s,half*k)
     xyz.push(v.x,h+bankAt(s)*half*k,-v.z);uv.push((k+1)/2,arc/8)
   }
   if(!i)continue
   const j=i*2
   indices.push(j-2,j-1,j,j,j-1,j+1)
   if(i%2)continue
   const a=at(s-1),mid=at(s-.5)
   const len=Math.hypot(q.x-a.x,q.z-a.z)
   p.frame(mid.x,mid.z,mid.a).bank(bankAt(s-.5))
   p.box(0x374b5e,0,h-.34,0,10.48,.61,len*1.41)
   if(i%12===4){
     p.box(0x294155,0,h-1,0,10.64,.72,.57)
     for(const k of [-1,1]){
       p.rod(0x657481,k*3.93,(h-1)/2,0,.81,h-1,.81)
       p.box(0xd29349,k*3.93,h-1.6,0,1.22,.51,1.22)
     }
   }
   for(const k of [-1,1]){
     const b=at(s-1,4.96*k),c=at(s,4.96*k)
     const d=Math.hypot(c.x-b.x,c.z-b.z)
     p.frame((b.x+c.x)/2,(b.z+c.z)/2,mid.a,4.96*k*bankAt(s-.5)).bank(bankAt(s-.5))
     p.box(0x314858,0,h+.083,0,.46,.39,d+.04)
     p.box(0x17616a,0,h+.93,0,.111,.099,d+.02)
     p.put(cube,glow,0xffcb69,0,h+.28,0,.32,.034,d+.01)
     if(i%4===0)p.box(0x79949a,0,h+.57,d*.5,.087,.73,.081)
     if(i%6===0){
       p.box(0xffcc66,-k*1.37,h+.018,0,.124,.019,d*1.97)
       if(Math.abs(q.a-a.a)>.05&&k===-Math.sign(q.a-a.a)){
         p.box(0x173e46,0,h+1.12,0,.12,.87,1.07)
         for(const side of [-1,1])p.put(cube,glow,0xffc248,-k*.084,h+1.12+side*.158,0,.043,.125,.51,side*.73)
       }
     }
   }
 }
 deck.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 deck.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 deck.setIndex(indices);deck.computeVertexNormals()
 p.frame().put(deck,tiles,0xe3e1d7,0,0,0,1,1,1)
 if(start>skyEnd)return
 // Louvred ventilation plant inside the first bend.
 const x=radius-1,z=skyStart+radius*2+4
 p.box(0x395064,x,h*.5+1,z,12,h+2,15)
 for(let i=0;i<8;i++)p.box(0x729094,x,h-1.1+i*.405,z,12.12,.11,15.14)
 p.box(0xd6ac60,x,h+2,z,12.38,.13,15.24)
}

// Adjacent cells share identical cross-sections, including both ends of a
// gap. Subdivide across the deck so texture coordinates follow the curve.
export function ribbon(p:Parts,start:number,end:number,half:number,mat:T.Material,base=start){
 const mesh=new T.PlaneGeometry(1,1,6,(end-start)*2)
 const {position,uv}=mesh.attributes
 for(let i=0;i<position.count;i++){
   const s=start+Math.round(uv.getY(i)*(end-start)*2)*.5
   const x=position.getX(i)*2*half,v=at(s,x)
   position.setXYZ(i,v.x,h,-v.z)
   uv.setY(i,(s-base)/8)
 }
 mesh.computeVertexNormals()
 p.frame().put(mesh,mat,0xffffff,0,0,0,1,1,1)
}

// The inner and outer rails have different lengths around every corner.
export function chord(p:Parts,s:number,end:number,x:number){
 const a=at(s,x),b=at(end,x)
 p.frame((a.x+b.x)*.5,(a.z+b.z)*.5,Math.atan2(b.x-a.x,b.z-a.z),h)
 return Math.hypot(b.x-a.x,b.z-a.z)
}
