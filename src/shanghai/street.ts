import * as T from 'three'
import {along,center,entry,floor,obstacleX,type Run} from './course'
import {cube,drum,flat,glow,Parts,shadowMaterial} from './geometry'
import {disc,random} from './materials'

const dark=0x203042,yellow=0xffac20,red=0xe74828
export function street(scene:T.Scene){
 const seed=random(217)
 const p=new Parts(scene,true)
 const shade=shadowMaterial()
 const token=new T.MeshBasicMaterial({map:disc(),transparent:true,depthWrite:false,side:T.DoubleSide})
 const tires=new T.MeshLambertMaterial()
 const coats=[0x336175,0xe9aa28,0xeeece8,0x29354a,0x9c5048,0x5c635f,0xae9e87,0x497e84]
 const people=Array.from({length:88},(_,i)=>{
   const side=seed()<.5?1:-1
   const walk=seed()<.2?0:(seed()<.5?1:-1)*(.78+seed()*.55)
   return {z:seed()*392+8,side,x:walk?5.4+seed()*1.04:6.9,walk,phase:seed()*6.28,coat:coats[i%8],scale:.85+seed()*.22,hair:i%3}
 })
 function scooter(x:number,z:number,rider:boolean){
   p.put(flat,shade,0xffffff,x,.033,z,1.52,2.52,1,-Math.PI/2)
   for(const k of [-1,1]){
     p.put(drum,tires,0x1e222b,x,.255,z+k*.54,.5,.13,.5,0,0,Math.PI/2)
     p.put(drum,tires,0x8c979d,x,.255,z+k*.54,.28,.16,.28,0,0,Math.PI/2)
   }
   p.ellipse(0x246177,x,.49,z+.24,.53,.49,.95)
   p.box(dark,x,.35,z,.51,.12,1.17)
   p.ellipse(0x272026,x,.74,z+.33,.49,.16,.86)
   p.ellipse(red,x,.72,z-.55,.56,.9,.42,-.22)
   p.rod(dark,x,1.11,z-.53,.075,.49,.075,-.21)
   p.ellipse(red,x,1.22,z-.57,.48,.31,.32)
   p.put(cube,glow,0xffefbf,x,1.22,z-.742,.3,.135,.05)
   p.box(dark,x,1.2,z-.52,.88,.066,.059)
   if(rider){
     p.box(yellow,x,1.05,z+.78,.77,.62,.65)
     p.ellipse(yellow,x,1.13,z+.09,.49,.78,.4,-.17)
     p.ellipse(0xc38567,x,1.63,z,.267,.33,.32)
     p.ellipse(yellow,x,1.75,z,.34,.23,.37)
     for(const k of [-1,1]){
       p.ellipse(dark,x+k*.24,.62,z-.07,.19,.56,.32)
       p.ellipse(yellow,x+k*.26,1.29,z-.23,.16,.68,.15,-1.34)
     }
   }
 }
 return (g:Run)=>{
   p.reset()
   const s=g.distance,t=g.time
   for(const a of people){
     const z=a.z+g.time*a.walk
     if(z<s-7||z>s+77||z>392||z<0)continue
     const x=center(z)+a.side*a.x,u=a.scale
     const step=Math.sin(a.phase+t*4.8*Math.abs(a.walk))*a.walk
     const bounce=.04*step*step
     const turn=a.walk?0:-a.side*1.3
     const skin=0xd79872
     p.put(flat,shade,0xffffff,x,.026,z,.98,1.09,1,-Math.PI/2)
     p.ellipse(a.coat,x,(1.18+bounce)*u,z,.45*u,.76*u,.34*u,0,turn)
     p.ellipse(skin,x,(1.63+bounce)*u,z,.235*u,.318*u,.258*u)
     if(z<s+27){
       const dir=Math.sign(a.walk)||1
       p.rod(skin,x,(1.47+bounce)*u,z,.128*u,.15*u,.13*u)
       p.ellipse(0x271e20,x,(1.65+bounce)*u,z-dir*.067*u,.252*u,.245*u,.177*u)
       if(a.walk<0){
         for(const k of [-1,1])p.ellipse(0x2d1915,x+k*.047*u,(1.638+bounce)*u,z-.121*u,.028*u,.017*u,.018*u)
         p.ellipse(skin,x,(1.61+bounce)*u,z-.121*u,.042*u,.064*u,.054*u)
       }
       if(a.hair===1&&a.walk){
         p.ellipse(0x3c393c,x,(1.19+bounce)*u,z-dir*.175*u,.363*u,.494*u,.21*u)
         for(const k of [-1,1])p.ellipse(dark,x+k*.139*u,(1.29+bounce)*u,z,.04*u,.402*u,.34*u)
       }
     }
     p.ellipse(0x251c1c,x,(1.72+bounce)*u,z,.26*u,.19*u,.28*u)
     if(!a.hair)p.ellipse(0x251c1c,x,1.55*u,z-Math.sign(a.walk)*.096,.28*u,.37*u,.19*u)
     for(const k of [-1,1]){
       const f=step*k
       p.ellipse(dark,x+.109*k*u,.695*u,z+.092*f*u,.194*u,.55*u,.211*u,f*.42)
       p.ellipse(dark,x+.112*k*u,.297*u,z+.217*f*u,.15*u,.54*u,.174*u,.32*f)
       p.ellipse(0xece7db,x+.109*k*u,.078*u,z+(.27*f+.064*Math.sign(a.walk))*u,.159*u,.143*u,.316*u)
       p.ellipse(a.coat,x+.212*k*u*Math.cos(turn),1.23*u,z-.085*f*u+.201*k*u*Math.sin(turn),.138*u,.437*u,.15*u,-f*.48)
       p.ellipse(skin,x+.225*k*u*Math.cos(turn),.968*u,z-.23*f*u+.201*k*u*Math.sin(turn),.099*u,.368*u,.13*u,-f*.38)
     }
   }
   if(s<entry)for(let i=0;i<5;i++){
     const z=21+i*79
     if(z>s-8&&z<s+53)scooter(center(z)+(i%2?-1:1)*6.54,z,false)
   }
   for(const o of g.obstacles){
     if(o.s<s-7||o.s>s+93||o.kind==='crane'||o.kind==='gap')continue
     const x=center(o.s)+obstacleX(o,s),z=along(o.s),y=floor(o.s)
     if(o.kind==='scooter'){scooter(x,z+Math.min(7,(o.s-s)*.4),true);continue}
     if(o.kind==='cart'){
       p.put(flat,shade,0xffffff,x,y+.026,z,2.52,1.88,1,-Math.PI/2)
       p.box(dark,x,y+.26,z,1.67,.1,.91)
       for(const k of [-1,1]){
         for(const d of [-1,1])p.rod(dark,x+k*.65,y+.131,z+d*.33,.244,.09,.244,0,0,Math.PI/2)
         p.box(0x915225,x+.398*k,y+.5,z,.74,.34,.78)
         for(let j=0;j<3;j++)p.box(0xc78d52,x+.4*k,y+.37+j*.129,z-.4,.78,.1,.07)
         for(let j=0;j<10;j++)p.ellipse(j%3?0xff8513:0xffae24,x+.4*k+(j%4-1.5)*.165,y+.683+.062*Math.sin(j),z+Math.cos(j*2.39)*.247,.182,.167,.179)
       }
     }else if(o.kind==='beam'){
       for(const k of [-1,1]){
         p.box(dark,x+3.38*k,y+1.62,z,.19,3.24,.31)
         p.box(yellow,x+3.38*k,y+.37,z,.36,.74,.53)
       }
       // Keep the posts in view, but never let the lintel mask the landing.
       if(s>o.s+.45)continue
       p.box(dark,x,y+2.25,z,6.91,1.94,.27)
       for(let j=-9;j<=9;j++)p.box(yellow,x+j*.35,y+1.52,z-.153,.179,.46,.05,0,0,-.52)
       for(const k of [-1,1])p.put(cube,glow,0xffefda,x+k*.28,y+2.31,z-.157,.72,.127,.05,0,0,k*.61)
     }else if(o.kind==='work'||o.kind==='fan'){
       const fan=o.kind==='fan'
       const h=fan?2.16:2.47
       p.put(flat,shade,0xffffff,x,y+.025,z,3.4,2.7,1,-Math.PI/2)
       p.box(fan?0x9caaaf:0x1b6383,x,y+h/2,z,1.83,h,1.07)
       for(const k of [-1,1])p.box(0xd1dad6,x+k*.87,y+h/2,z-.55,.066,h,.08)
       if(fan){
         p.rod(dark,x,y+1.23,z-.55,1.43,.07,1.43,Math.PI/2)
         for(let k=0;k<4;k++)p.box(0x667587,x,y+1.23,z-.596,.13,1.35,.04,0,0,t*3+.785*k)
         for(let k=-4;k<=4;k++)p.box(0xabb7b5,x,y+1.23+.151*k,z-.63,1.56,.024,.025)
       }else{
         for(const k of [-1,1])for(const j of [-1,1])
           p.put(cube,glow,0xffe6b2,x+k*.44,y+1.4+j*.175,z-.56,.41,.074,.042,0,0,k*j*.71)
       }
       p.box(dark,x,y+.22,z-.55,1.86,.42,.09)
       for(let j=-2;j<=2;j++)p.box(yellow,x+j*.32,y+.22,z-.62,.17,.41,.055,0,0,-.37)
     }else{
       for(const k of [-1,1])p.rod(k>0?yellow:dark,x,y+.46+k*.21,z,.39,6.75,.39,0,0,Math.PI/2)
       for(const k of [-1,1])p.box(iron,x+k*3.22,y+.56,z,.32,1.12,.73)
     }
   }
   for(const a of g.tokens){
     if(a.s>s+64)break
     if(a.taken||a.s<s-4)continue
     p.put(flat,token,0xffffff,center(a.s)+a.x,floor(a.s)+a.y+.065*Math.sin(t*3+a.s),along(a.s),.41,.41,1,0,.62*Math.sin(t*3+a.s))
   }
   p.flush()
 }
}
const iron=0x40525c
