import * as T from 'three'
import {at} from './avenue'
import {along,forks,height} from './course'
import {Parts,cube,flat,glow} from './geometry'
import {paint,random} from './materials'

// Static fittings are built once. One batch per material and fork, using
// the same curved street frame as the runner, passengers and collectibles.
export function arcades(scene:T.Scene,leaves:T.Material){
 const sites=[forks[0],forks[2]].map((f,i)=>{
   const root=new T.Group(),p=new Parts(root),r=random(846+i)
   scene.add(root)
   const ink=0x20323d,gold=0xd79842,cedar=0x82422b,mint=0x64ffce
   const sign=new T.MeshBasicMaterial({map:paint(768,128,c=>{
     c.fillStyle=i?'#0c433d':'#7a1d1b';c.fillRect(0,0,768,128)
     c.fillStyle='#ffe1a0';c.textAlign='center';c.font='bold 64px sans-serif'
     c.fillText(i?'空中花园   GARDEN':'商场   GALLERIA',384,88)
   })})
   const start=f.end+12,end=f.merge-16
   for(let s=start;s<=end;s++){
     const q=at(along(s))
     p.frame(q.x,q.z,q.a,i?height:0)
     p.box(ink,0,.136,0,.29,.27,1.02)
     p.box(i?mint:gold,0,.28,0,.32,.034,1.02)
     const j=s-start
     if(i){
       for(let j=0;j<4;j++)p.box([0x864932,0x904c30,0x77412c][Math.floor(3*r())],2.13,.012,(j-1.5)*.25,3.98,.022,.244)
       for(const x of [0,4.14]){
         p.box(0x27463b,x,.349,0,.36,.33,1.02)
         p.put(flat,leaves,0xe4f992,x,.75+.08*Math.cos(s),0,1.4,.74,1,0,1.13)
         if(j%5===1&&r()>.32){
           const h=1.27+r()*.94
           p.rod(cedar,x,.45+h*.5,0,.087,h,.087)
           for(let k=0;k<6;k++){
             const a=k*2.39
             p.put(flat,leaves,k%2?0xa2cd8a:0xbfdf91,x+Math.cos(a)*.16,h+.42+k*.064,Math.sin(a)*.26,1.37-k*.108,.89+r()*.47,1,.23,a)
           }
         }
       }
     }else{
       // A segmented arcade follows the curve without a straight chord.
       p.box(ink,2.22,4.23,0,4.62,.17,1.23)
       for(const x of [.48,3.93])p.put(cube,glow,0xffdb94,x,4.123,0,.103,.057,1.18)
       if(j%5===0){
         for(const x of [0,4.41]){
           p.box(cedar,x,2.1,0,.217,4.2,.23)
           p.box(gold,x,3.75,0,.313,.32,.32)
           p.box(ink,x,.435,0,.337,.86,.337)
           const dx=x?3.92:.51
           p.rod(gold,dx,3.58,0,.042,.86,.042)
           p.ellipse(0xca311e,dx,3.27,0,.49,.59,.49)
           p.put(cube,glow,0xffba57,dx,2.978,0,.17,.078,.17)
         }
         p.box(cedar,2.21,3.95,0,4.6,.24,.31)
       }
     }
     if(j===0||j===30){
       if(i)for(const x of [0,4.14])p.box(ink,x,2.02,0,.132,4.04,.132)
       p.box(ink,2.11,3.79,0,4.29,.781,.153)
       p.put(flat,sign,0xffffff,2.11,3.79,-.079,4.18,.704,1)
     }
   }
   return {root,start,end}
 })
 return (s:number)=>{for(const a of sites)a.root.visible=s>a.start-155&&s<a.end+14}
}
