import * as T from 'three'
import {Parts,cube,glow,flat} from './geometry'
import {trainStart,trainEnd} from './passengers'
import {paint} from './materials'
import {boarding,leaving,doors,carCenter,depth} from './metroPath'
import {trainShift,railSignal,doorTravel} from './lineTwo'

const half=Math.PI/2,ink=0x102838,silver=0xd4e1e4,lime=0x85d139,amber=0xffb638
const panels={
 arriving:['列车进站','Train arriving'],
 opening:['先下后上','Let passengers off first'],
 open:['南京东路','East Nanjing Road'],
 closing:['请勿靠近车门','Stand clear of doors'],
 departing:['列车开出','Train departing']
}
function display(){
 // Switch a shared UV region when the message changes. No canvas updates
 // or texture uploads while the player is running.
 const texture=paint(1024,800,c=>{
   for(const [i,[cn,en]] of Object.values(panels).entries()){
     c.save();c.translate(0,i*160)
     c.fillStyle='#061826';c.fillRect(0,0,1024,160)
     c.fillStyle=i===2?'#9ee655':'#ffb541'
     c.fillRect(0,4,10,152)
     c.font='bold 54px sans-serif';c.fillText(cn,37,75,642)
     c.fillStyle='#ecfff9';c.font='35px sans-serif';c.fillText(en,38,127,640)
     c.fillStyle='#254250';c.fillRect(703,25,3,111)
     c.fillStyle='#89cc42';c.fillRect(741,30,94,96)
     c.fillStyle='#061826';c.font='bold 76px Arial';c.fillText('2',767,106)
     c.fillStyle='#f0fbff';c.font='bold 67px Arial';c.fillText('→',886,103)
     c.restore()
   }
 })
 texture.repeat.y=1/5
 return new T.MeshBasicMaterial({map:texture})
}
export function lineService(scene:T.Scene){
 const screen=display(),group=new T.Group()
 scene.add(group)
 const p=new Parts(group,true)
 const keys=Object.keys(panels)
 return (s:number)=>{
   group.visible=s>boarding-135&&s<leaving+84
   if(!group.visible)return
   p.reset()
   const shift=trainShift(s),u=doorTravel(s),state=railSignal(s)
   screen.map!.offset.y=(4-keys.indexOf(state))/5
   const color=state==='open'?lime:state==='closing'?0xff6337:amber
   for(const z of [boarding-56,boarding-16,leaving+15]){
     if(z<s-8||z>s+79)continue
     p.frame(-.5,z,0,-depth)
     p.box(ink,0,4.14,0,5.6,1.02,.16)
     p.put(flat,screen,0xffffff,0,4.14,-.095,5.34,.83,1)
     for(const k of [-1,1])p.rod(silver,k*2,4.99,0,.048,.8,.048)
   }
   for(let bay=trainStart+6;bay<trainEnd;bay+=12){
     const z=bay+shift
     if(z<s-12||z>s+103||(bay>=boarding-12&&bay<=leaving+12))continue
     p.frame(carCenter-2.125,z,0,-depth)
     for(const side of [-1,1]){
       const d=side*(.694+1.4*u)
       p.box(silver,-.14,1.63,d,.072,3.25,1.38)
       p.box(ink,-.14,1.9,d,.084,1.51,1.07)
       p.box(0x2a5667,-.14,1.9,d,.097,1.34,.94)
       p.box(lime,-.14,.57,d,.086,.41,1.37)
       p.box(ink,-.14,1.63,d-side*.669,.095,3.24,.049)
     }
     p.put(cube,glow,color,-.091,3.38,0,.1,.087,1.04)
   }
   for(const door of doors){
     const z=door+shift
     if(z<s-15||z>s+105)continue
     p.frame(carCenter-2.125,z,0,-depth)
     // Three pairs of telescoping leaves stack outside the running line.
     // Each pair slides into its own recess rather than crossing a bench.
     for(const side of [-1,1]){
       for(let j=0;j<3;j++){
         const x=-.17-j*.069,d=side*((j*2+1)*(1-u)+(6.37+.26*j)*u)
         p.box(silver,x,1.68,d,.053,3.32,1.994)
         p.box(ink,x,1.92,d,.059,1.67,1.56)
         p.box(0x2a5667,x,1.92,d,.063,1.48,1.38)
         p.box(lime,x,.58,d,.062,.41,1.995)
         if(j===0)p.box(amber,x,1.66,d-side*.96,.072,3.29,.073)
       }
       p.put(cube,glow,color,-.06,3.44,side*3,.27,.12,5.89)
       p.put(cube,glow,color,-.092,1.68,side*5.91,.182,3.29,.065)
     }
     p.put(flat,screen,0xffffff,-.18,3.5,0,3.12,.477,1,0,-half)
   }
   p.flush()
 }
}
