import * as T from 'three'
import {Parts,cube,glow,flat,matte} from './geometry'
import {paint,random} from './materials'
import {at} from './avenue'
import {smooth,along,type Hazard} from './course'
import {vanSwing,vanX,gateHalf,kitchens,tables,wheelRepairs,tireX,leafAngle,reverseX} from './evening'
import {deliveryTruck} from './streetEvents'
import {automobile} from './vehicles'
import {parked} from './couriers'
import {settings} from '../config'

type Site=(s:number,x?:number)=>Parts
type Sign=(p:Parts,i:number,x:number,y:number,z:number,w:number,angle?:number)=>void
const iron=0x26303b,rust=0x8c4c30,wood=0x70342a,tile=0x26303f,linen=0xe6d7bd,red=0xc3301e
const sodium=0xffb664,cyan=0x8adeee,amber=0xff832e,black=0x131320
const wheel=new T.TorusGeometry(.258,.078,8,22)
function led(p:Parts,c:number,x:number,y:number,z:number,w:number,h:number,d:number){
 p.put(cube,glow,c,x,y,z,w,h,d)
}
function concrete(){
 const r=random(173)
 const map=paint(768,768,c=>{
   c.fillStyle='#938e83';c.fillRect(0,0,768,768)
   for(let i=0;i<24000;i++){
     c.fillStyle=r()<.5?'#332b2627':'#ddd6c423'
     c.fillRect(768*r(),768*r(),1+7*r(),1+4*r())
   }
   for(let i=0;i<5;i++){
     const x=768*r()
     for(let j=0;j<20;j++){
       c.fillStyle='#35271519';c.fillRect(x+136*r(),0,1+r()*17,60+577*r())
     }
     c.beginPath();c.moveTo(x,0)
     for(let j=1;j<26;j++)c.lineTo(x+Math.cos(j*.46)*20+19*r(),j*22)
     c.strokeStyle='#403326aa';c.lineWidth=1.94;c.stroke()
   }
   c.save();c.translate(368,538);c.rotate(-.08)
   c.font='italic 1000 126px sans-serif';c.textAlign='center'
   c.strokeStyle='#261f28';c.lineWidth=21;c.strokeText('弄堂  26',0,0)
   c.fillStyle='#91b6ae';c.fillText('弄堂  26',0,0)
   c.strokeStyle='#c46540';c.lineWidth=6;c.beginPath();c.moveTo(-265,53)
   c.quadraticCurveTo(32,-10,268,16);c.stroke();c.restore()
   const g=c.createLinearGradient(0,479,0,768)
   g.addColorStop(0,'#1f221500');g.addColorStop(1,'#182217dc')
   c.fillStyle=g;c.fillRect(0,479,768,289)
 })
 return new T.MeshLambertMaterial({map})
}
function lantern(p:Parts,x:number,y:number,z:number,halo:T.Material){
 p.rod(iron,x,y+.51,z,.04,.48,.04)
 p.ellipse(red,x,y,z,.54,.73,.54)
 for(const j of [-1,1])p.rod(0x883919,x,y+j*.31,z,.32,.076,.32)
 p.rod(amber,x,y-.47,z,.052,.25,.052)
 p.put(flat,halo,0xff682a,x,y,z-.32,1.98,2.1,1)
}
function shikumen(p:Parts,w:number,h:number,halo:T.Material){
 for(const k of [-1,1]){
   const x=k*(w+1.91)
   p.box(0x504144,x,h/2,0,3.83,h,1.04)
   p.box(linen,k*(w+.15),h/2,-.44,.32,h,.34)
   for(let j=0;j<4;j++)p.box(0x94867b,k*(w+.23),.24+j*.44,-.48,.46,.411,.28)
   lantern(p,k*(w+.79),h-.82,-.94,halo)
   p.box(iron,k*(w+.79),h-.13,-.72,.076,.08,.91)
   p.box(linen,k*w*.49,h+.87,-.57,w*1.07,.21,.39,0,0,-k*.21)
 }
 p.box(0x776a5d,0,h+.3,0,2*w+2,.64,1.14)
 p.box(linen,0,h+.014,-.48,2*w+.8,.21,.31)
 p.box(tile,0,h+1.45,0,2*w+5,.24,2.34)
 for(let j=-13;j<=13;j++)p.rod(0x505568,j*(w+2.32)/13,h+1.59,0,.187,2.55,.187,Math.PI/2)
}
export function lilong(site:Site,sign:Sign,halo:T.Material,brick:T.Material,shadow:T.Material){
 const r=random(63537),wall=concrete()
 // Short bays overlap on the outside of each S bend, with pillars clear
 // of the camera even on the inside of a ninety-degree turn.
 for(let s=4000;s<4200;s+=5){
   const p=site(s+2.5),i=(s-4000)/5
   p.box(0x605a5b,0,8.52,0,26,1.56,10.8)
   p.box(iron,0,7.56,0,18,.54,.41)
   for(const k of [-1,1]){
     const garage=Math.abs(s+2.5-4026)<4||i%7===2
     if(!garage){
       p.box(0x44424a,k*8.01,3.91,0,.7,7.82,8.23)
       p.put(flat,i%5===1?wall:brick,0xcac0b2,k*7.64,3.82,0,8.25,7.7,1,0,-k*Math.PI/2)
     }else{
       p.box(iron,k*10.48,2.23,0,.47,4.46,7.31)
       p.box(0x685d56,k*7.94,5.63,0,.75,4.22,8)
       p.box(0x4d5659,k*8.28,.01,0,3.6,.062,8.2)
       for(let j=0;j<7;j++)p.box(0x888983,k*7.4,3.56+j*.19,0,.14,.167,7.4)
       led(p,cyan,k*7.24,3.43,0,.22,.11,4.3)
       p.box(iron,k*6.28,5.96,0,3.29,.129,.11)
       sign(p,13,k*5.9,5.92,-.13,2.97)
     }
     if(i%2===1&&Math.abs(s+2.5-4026)>5){
       p.box(0x777170,k*5.97,3.67,0,1.36,7.34,1.57)
       p.put(flat,i%6===1?wall:brick,i%4===1?0xa9a5ae:0xc2b8a5,k*5.97,3.62,-.798,1.37,7.29,1)
       p.box(iron,k*5.97,6.81,0,4.04,1.05,2.33)
       for(let j=0;j<4;j++)p.box(j%2?black:0xe6972f,k*5.97,.18+j*.28,-.813,1.37,.28,.044)
     }
     for(const y of [6.9,7.24])p.rod(y>7?rust:iron,k*4.44,y,0,.234,7.4,.234,Math.PI/2)
     if(i%3===(k>0?1:2)){
       const c=r()<.54?cyan:sodium
       p.box(iron,k*3.47,7.04,0,2.3,.22,.44)
       led(p,c,k*3.47,6.91,0,2.13,.084,.34)
       p.put(flat,halo,c,k*3.47,6.86,-.18,4,2.83,1)
     }
     if(r()<.6){
       const x=k*(3.28+r()*.73)
       p.put(flat,shadow,0xffffff,x,.023,.8,2.76,3.36,1,-Math.PI/2)
       for(let j=0;j<3;j++)p.box(0xa6a09a,x,.036,j*.14,.065+r()*.32,.033,.074)
     }
   }
 }
 for(const [s,k] of wheelRepairs){
   const p=site(s,k*4.94)
   p.box(iron,0,.46,0,.74,.92,2.21)
   for(let j=0;j<4;j++)p.box(j%2?red:rust,-k*.377,.16+.217*j,0,.05,.187,2.1)
   for(let j=0;j<3;j++)p.put(wheel,matte,black,0,1.013+j*.159,.39,1,1,1,Math.PI/2)
   for(let j=-2;j<2;j++)p.rod(j%2?steel:rust,-k*.17,1.03,-.73+.133*j,.094,.22,.094)
   const q=at(along(s+2.21),k*4.21)
   parked(site(s+2.21).frame(q.x,q.z,q.a-k*1.04),shadow,Math.floor(r()*5),s!==4138)
 }
 for(const [s,k] of [[4044,1],[4178,-1]]){
   const p=site(s,k*4.36)
   p.box(0x996c49,0,.045,0,1.05,.069,2.32,0,-.08)
   p.ellipse(0x9a8b7b,.03,.17,.76,.58,.23,.49)
   p.ellipse(0xbd825d,0,.306,.748,.224,.24,.31)
   p.ellipse(black,0,.33,.825,.237,.241,.205)
   p.ellipse(0x293d54,0,.239,.23,.46,.36,.83)
   p.ellipse(0x485d54,.02,.262,-.339,.543,.427,1.45)
   p.ellipse(0x293941,.128,.213,-.76,.286,.316,.67)
   p.box(0x825c43,k*.68,.312,.712,.61,.62,.77)
 }
 for(let s=4200;s<4540;s+=5){
   const kitchen=s>=4350&&s<4420
   for(const k of [-1,1]){
     const p=site(s+2.5),h=kitchen?6:9.66+r()*3.34
     const x=kitchen?5.44:5.72
     p.box(0x55403a,k*(x+.96),h/2,0,1.92,h,7.26)
     p.put(flat,brick,r()<.57?0xefdbd2:0xb6bdca,k*(x-.05),h/2,0,6.34,h,1,0,-k*Math.PI/2)
     if(kitchen){
       p.box(0x626568,0,5.96,0,11.31,.45,6.56)
       p.box(0xb7af98,k*5.29,1.48,0,.22,2.96,6.5)
       p.box(iron,k*3.24,.473,0,1.14,.94,5.22)
       p.box(0xa8ada4,k*3.24,1.01,0,1.21,.153,5.18)
       const stove=kitchens.some(([d,side])=>side===k&&d>=s&&d<s+5)||r()<.21
       if(stove){
         p.box(0x414347,k*3.24,3.39,0,1.47,.65,4.76)
         led(p,0xffe6a3,k*3.08,3.033,0,.83,.082,4.52)
         p.rod(steel,k*3.39,4.44,0,.76,1.97,.76)
       }else{
         p.box(wood,k*4.74,2.52,0,.13,.19,4.4)
         for(let j=0;j<4;j++){
           const z=3.88*r()-1.94
           p.rod(iron,k*4.7,2.276,z,.048,.51,.048)
           p.rod(j%2?steel:rust,k*4.7,2.032,z,.391,.103,.39,0,0,Math.PI/2)
         }
       }
       p.box(steel,k*5.12,2.16,0,.47,.11,5.31)
       for(let j=0;j<6;j++){
         const h=.14+.36*r()
         p.rod(r()<.48?linen:rust,k*5,2.21+h/2,2*r()-1.6+j*.4,.156,h,.156)
       }
       for(const j of [-1.62,0,1.62]){
         if(stove&&(j===0||r()<.42)){
           p.rod(black,k*3.24,1.12,j,.86,.089,.86)
           const bamboo=r()<.39
           for(let n=0;n<(bamboo?3:1);n++)p.rod(bamboo?0xc68a4d:steel,k*3.24,1.31+n*.19,j,.72,bamboo?.17:.38,.72)
           if(!bamboo){
             led(p,amber,k*3.24,1.19,j,.67,.061,.67)
             for(const a of [-1,1])p.box(iron,k*3.24,1.425,j+.39*a,.21,.062,.17)
           }
         }else if(r()<.42){
           p.box(0xbd8b52,k*3.24,1.11,j,.73,.081,.91)
           for(let n=0;n<6;n++)p.ellipse(n%3?0x699547:0xd25924,k*(3.09+.35*r()),1.239,j+.63*r()-.32,.18,.18,.23)
         }else if(r()<.6){
           const n=2+Math.floor(6*r())
           for(let i=0;i<n;i++)p.rod(i%3?linen:0x7087aa,k*3.24,1.115+i*.066,j,.56,.056,.56)
         }
       }
       if(k===1){
         p.box(iron,0,5.56,0,11,.27,.25)
         led(p,0xffe4be,0,5.39,0,2.18,.08,.16)
       }
       continue
     }
     p.box(tile,k*5.29,h,0,1.27,.28,6.17,0,0,k*.27)
     for(const y of [4.04,7.52]){
       p.box(0x8c7262,k*5.52,y-.23,0,.58,.176,6.44)
       const open=r()<.33
       p.box(wood,k*5.54,y+1.14,0,.34,2.32,2.76)
       if(r()<.62)led(p,r()<.8?0xffbe72:0x8bbadb,k*5.33,y+1.14,0,.071,2,2.46)
       for(let j=-3;j<=3;j++)p.box(black,k*5.239,y+1.14,j*.364,.078,2.17,.055)
       for(const a of [-1,1]){
         p.box(black,k*5.215,y+1.14+a*.47,0,.089,.055,2.57)
         if(open)p.box(0x426058,k*4.92,y+1.14,a*1.71,.12,2.35,.96,0,-a*k*.76)
       }
     }
     if(r()<.56){
       p.box(iron,k*5.48,1.56,0,.55,3.12,2.51)
       for(const a of [-1,1]){
         p.box(wood,k*5.13,1.52,a*.54,.17,2.96,1.04)
         p.rod(0xbb9555,k*5,1.34,a*.14,.069,.29,.069)
       }
       p.box(linen,k*5.17,3.18,0,.74,.213,2.67)
     }else{
       p.rod(rust,k*5.39,3.19,1.85,.13,6.36,.13)
       p.box(0xa2978a,k*5.18,3.41,0,.95,.77,1.36)
       for(let j=-2;j<=2;j++)p.box(0x413b39,k*4.692,3.4+j*.117,0,.06,.052,1.12)
     }
     if((s+(k>0?0:10))%20===0){
       p.box(iron,k*4.9,3.62,0,1.58,.08,.08)
       lantern(p,k*4.21,2.93,0,halo)
       p.put(flat,halo,amber,k*3.64,.045,0,2.02,4,1,-Math.PI/2)
     }
   }
   if(kitchen||s%10)continue
   const p=site(s)
   for(let n=0;n<2;n++)for(let j=-5;j<=5;j++){
     const y=5.56+n*.49+.024*j*j
     p.box(black,j,y,n*.37,1.06,.044,.042,0,0,j*.048)
     if(n===0&&Math.abs(j)>=2&&r()<.5){
       p.box([0x99a9b5,0xa65243,0xc9c3aa,0x446a81][Math.floor(r()*4)],j,y-.57,0,.87,1.15,.06,.09)
     }
   }
 }
 for(const [s,k] of tables){
   const p=site(s,4.34*k)
   p.put(flat,shadow,0xffffff,0,.021,0,2.52,2.46,1,-Math.PI/2)
   p.box(wood,0,.37,0,.49,.74,.49)
   p.box(0x215744,0,.745,0,1.1,.111,1.1)
   for(let j=0;j<4;j++){
     const a=j*Math.PI/2,ca=Math.cos(a),sa=Math.sin(a)
     p.box(wood,-.82*sa,.224,-.82*ca,.38,.45,.38)
     for(let n=-4;n<5;n++)p.box(linen,n*.073*ca-.35*sa,.848,-.35*ca-n*.073*sa,.061,.091,.048,0,-a)
   }
 }
 for(const [s,w,h] of [[4200,3.21,5.26],[4295,gateHalf,5.04],[4350,2.67,5.19],[4420,2.71,5.14],[4486,3.27,5.38]]){
   const p=site(s)
   shikumen(p,w,h,halo)
   if(s===4200||s===4350)sign(p,s===4200?14:15,0,h+.78,-.76,3.63)
 }
}
const steel=0x858585

function frame(p:Parts,s:number,x=0,a=0,y=0){
 const q=at(along(s),x)
 return p.frame(q.x,q.z,q.a+a,y)
}
export function localObstacle(p:Parts,shadow:T.Material,o:Hazard,s:number,t:number){
 const d=s-o.s,k=o.lane
 frame(p,o.s)
 switch(o.evening){
   case 'reverse':{
     const x=-k*reverseX(d)
     frame(p,o.s,x,-k*Math.PI/2)
     p.put(flat,shadow,0xffffff,0,.03,0,3.2,5.87,1,-Math.PI/2)
     automobile(p,0xb5bbae,false,reverseX(d)-7.1,{reverse:d>=-52,braking:d>=-9})
     if(d>=-52&&d< -9)for(const a of [-1,1])led(p,0xfffcde,.64*a,.62,-2.36,.253,.099,.063)
     break
   }
   case 'tire':{
     const x=tireX(d)*k
     p.put(wheel,matte,black,x,.337,0,1,1,1,0,0,-x/.34)
     for(let j=0;j<5;j++){
       const a=j*1.257-x/.34
       p.put(cube,glow,j===0?amber:0xbba672,x+.257*Math.cos(a),.337+.257*Math.sin(a),-.076,.114,.052,.018,0,0,a)
     }
     p.put(flat,shadow,0xffffff,x,.034,0,1.14,.63,1,-Math.PI/2)
     break
   }
   case 'van':
     frame(p,o.s,-k*vanX)
     p.put(flat,shadow,0xffffff,0,.02,0,3.54,5.89,1,-Math.PI/2)
     deliveryTruck(p,true,Math.sin(t*7)>0,false,k*vanSwing(d))
     break
   case 'doorway':{
     const a=leafAngle(d)
     p.box(0x43312b,k*4.57,1.54,-1.69,2.84,3.08,.23)
     p.box(black,k*3.39,1.45,-.78,.09,2.9,1.62)
     p.box(0x956749,k*3.23,1.54,.34,.21,3.08,.74)
     p.box(iron,k*4.43,3.19,-.09,2.99,.27,2.43)
     led(p,amber,k*3.45,3.02,-1.27,.39,.093,.09)
     // Hinge at 3.14 m. The outer stile traces the same arc as the contact.
     for(const [u,y,w,h,c] of [[.81,1.32,1.62,2.64,wood],[.81,1.89,1.34,.87,0xcb9657],
        [.81,1.9,.062,.91,iron],[.81,1.91,1.42,.057,iron],[1.56,1.32,.081,2.64,linen],[1.37,1.064,.147,.147,amber]]){
       p.box(c,k*(3.14-u*Math.sin(a)),y,-u*Math.cos(a),c===wood?.142:.178,h,w,0,-k*a)
     }
     break
   }
   case 'wash':
     for(const a of [-1,1])p.rod(iron,3.44*a,1.71,0,.092,3.42,.092)
     p.box(iron,0,3.1,0,6.91,.068,.071)
     for(let j=-3;j<=3;j++){
       const wave=settings.motion?.117*Math.sin(t*2.7+j):0
       p.box([0x698498,0x985251,0xd7b690,0x607a8d][(j+4)%4],j*.93,2.19,wave,.968,1.86,.064,wave)
       p.box(linen,j*.93,1.32,wave*1.94,.97,.077,.081,wave)
     }
     break
   case 'pot':
     for(let j=-3;j<=3;j++){
       p.box(j%2?0xa64a26:0x366257,.78*j,.282,0,.753,.56,.678)
       for(let n=0;n<3;n++)p.box(0xd2984e,.78*j,.11+n*.187,-.35,.76,.048,.045)
       for(const a of [-1,1])p.ellipse(0x93aa4b,.78*j+a*.18,.544,0,.31,.19,.39)
     }
     break
   case 'hood':
     p.box(steel,0,2.23,0,5.99,1.95,.61)
     for(let j=-10;j<=10;j++)p.box(iron,j*.24,2.23,-.33,.092,1.53,.031)
     led(p,amber,0,1.27,-.34,5.99,.101,.082)
     p.box(iron,0,4.35,0,2.03,2.33,.59)
     break
 }
}

const mist=new T.MeshBasicMaterial({transparent:true,opacity:.18,depthWrite:false,
 map:paint(64,64,c=>{
   const g=c.createRadialGradient(32,32,1,32,32,32)
   g.addColorStop(0,'#ffffff');g.addColorStop(1,'#ffffff00')
   c.fillStyle=g;c.fillRect(0,0,64,64)
 })})
function animal(p:Parts,cat:boolean,phase:number,t:number){
 const c=cat?0xc08c5e:0x65594f,scale=cat?1:.53
 const ball=(x:number,y:number,z:number,w:number,h:number,l:number,col=c)=>
   p.ellipse(col,x*scale,y*scale,z*scale,w*scale,h*scale,l*scale)
 ball(0,.202,0,.215,.218,.441)
 ball(0,.311,.214,.212,.211,.204)
 ball(0,.292,.307,.13,.099,.084,0xd8b9a2)
 for(const k of [-1,1]){
   ball(k*.069,.406,.198,.064,cat?.115:.074,.079)
   ball(k*.049,.335,.305,.028,.027,.02,0x302318)
   for(const a of [-1,1])ball(.063*k,.092,.146*a+.046*Math.sin(phase)*a*k,.058,.191,.076)
 }
 for(let j=0;j<6;j++)ball(.031*j*Math.sin(j*.52+t*3),.17-.021*j,-.21-.051*j,.051,.056,.104)
}
export function neighbourhood(p:Parts,s:number,t:number){
 if(s<3940)return
 const clock=settings.motion?t:0
 for(const [at,k] of [[4038,-1],[4083,1],[4180,-1],[4270,1]]){
   const d=s-at
   if(d< -35||d>4)continue
   const flee=smooth(d,-23,-1)
   frame(p,at+1.57*flee,k*(.69+3.41*flee),k*1.11)
   animal(p,false,flee*36,clock)
 }
 for(const [at,k] of [[4217,1],[4283,-1],[4476,1]]){
   if(s<at-39||s>at+5)continue
   frame(p,at,k*5.2)
   p.box(iron,0,2.887,0,1.86,.084,1.14)
   frame(p,at,k*4.75,-k*Math.PI/2,3.59)
   p.box(0xbab6b0,0,-.34,0,1.04,.68,1.16)
   for(let j=-2;j<=2;j++)p.box(iron,0,-.35+.095*j,.59,.78,.046,.048)
   frame(p,at,k*4.75,-k*(2.29+.17*Math.sin(clock+at)),3.59)
   animal(p,true,0,clock+at)
 }
 for(const [at,k] of kitchens){
   if(s<at-39||s>at+5)continue
   frame(p,at,k*3.23)
   for(let j=0;j<6;j++){
     const a=(clock*.66+j/6)%1,w=.44+a*.86
     p.put(flat,mist,0xffefd7,.12*Math.sin(a*7+j),1.53+a*1.43,j*.041,w,w*1.22,1)
   }
 }
 for(const at of [4018,4094,4174]){
   if(s<at-42||s>at+6)continue
   const k=at===4094?1:-1
   frame(p,at,3.06*k)
   p.box(iron,0,7.23,0,2.7,.58,.47)
   const dim=settings.motion&&Math.sin(clock*4.02+at)+Math.sin(clock*2.15)<-1.42
   led(p,dim?0x746657:0xffe6b3,0,6.913,0,2.46,.079,.35)
   for(let j=0;j<5;j++){
     const a=(clock*.72+j/5)%1
     p.rod(0x97abc3,0,6.87*(1-a*a),.03*j,.018,.11,.016)
   }
 }
}
