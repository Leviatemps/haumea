import * as T from 'three'
import {Parts,cube,glow,flat,quad} from './geometry'
import {paint,random} from './materials'
import {finish} from './course'
import {lilong} from './lilong'
import {nightStalls} from './evening'

// One packed texture for the whole neighbourhood. R is ground-in dirt,
// G is wet grease and B is loose grit. Sample in road space, not screen space.
export function grime(){
 const r=random(641)
 const texture=paint(512,1024,c=>{
   c.fillStyle='#000';c.fillRect(0,0,512,1024)
   c.globalCompositeOperation='lighter'
   for(let j=0;j<79;j++){
     const x=r()*512,y=r()*1024,radius=6+r()*67,oil=r()<.27
     for(let i=0;i<80;i++){
       const a=r()*6.28,d=r()*radius,w=radius*(.07+.32*r())
       c.beginPath()
       c.ellipse(x+d*Math.cos(a),y+d*Math.sin(a),w,w*(.27+r()),a,0,7)
       c.fillStyle=oil?'#0c1800':'#100200';c.fill()
     }
   }
   for(let i=0;i<9000;i++){
     c.fillStyle=r()<.2?'#0000bb':'#550011'
     c.fillRect(512*r(),1024*r(),1+r()*2,1+r()*3)
   }
 })
 texture.colorSpace=T.NoColorSpace
 texture.wrapS=texture.wrapT=T.MirroredRepeatWrapping
 return texture
}

function brickwork(){
 const r=random(5442)
 const map=paint(1024,512,c=>{
   c.fillStyle='#503e39';c.fillRect(0,0,1024,512)
   for(let j=0;j<24;j++)for(let i=-1;i<17;i++){
     const x=i*64+j%2*32,y=j*21.34,v=62+r()*52
     c.fillStyle='rgb('+v+','+v*.74+','+v*.66+')'
     c.fillRect(x,y,62,19)
     c.fillStyle='#fad9b522';c.fillRect(x,y,61,1)
   }
   for(let i=0;i<70;i++){
     const x=r()*1024
     c.fillStyle='#1f17172e';c.fillRect(x,0,3+r()*15,52+430*r())
   }
   const g=c.createLinearGradient(0,260,0,512)
   g.addColorStop(0,'#1b142000');g.addColorStop(1,'#0d161bd9')
   c.fillStyle=g;c.fillRect(0,260,1024,252)
   for(let i=0;i<11;i++){
     const x=70+r()*886,y=167+r()*180
     c.save();c.translate(x,y);c.rotate((r()-.5)*.49)
     c.fillStyle=['#7c232f','#ceb48a','#282331','#315659'][i%4]
     c.fillRect(-18,-29,36,58)
     c.fillStyle=i%4===1?'#2a2530':'#eec8ad'
     c.font='bold 12px sans-serif';c.fillText(['现场','出租','演出','音乐'][i%4],-12,-11)
     for(let j=0;j<7;j++)c.fillRect(-13,2+j*3,11+14*r(),1.3)
     c.restore()
   }
   for(let i=0;i<12000;i++){
     c.fillStyle=r()>.5?'#0c101535':'#ebd3ab29'
     c.fillRect(r()*1024,r()*512,1+r()*7,r()*3)
   }
 })
 return new T.MeshLambertMaterial({map})
}
type Site=(s:number,x?:number)=>Parts
type Pool=(p:Parts,c:number,x:number,y:number,z:number,w:number,h:number,d:number)=>void
type Sign=(p:Parts,i:number,x:number,y:number,z:number,w:number,angle?:number)=>void

export function afterHours(site:Site,light:Pool,sign:Sign,halo:T.Material,shadow:T.Material){
 const r=random(29713),brick=brickwork()
 const areas=[flat,quad(.06,.68),quad(.59,.986),quad(.374,.81)]
 const panel=()=>areas[Math.floor(r()*areas.length)]
 const black=0x141521,steel=0x596071,cyan=0x51efff,pink=0xff2685,amber=0xffae46
 const screen=new T.MeshBasicMaterial({map:paint(512,256,c=>{
   c.fillStyle='#0c071b';c.fillRect(0,0,512,256)
   for(let i=0;i<88;i++){
     const h=12+Math.sin(i*.22)**2*67+r()*104
     c.fillStyle=i%3?'#7b21cc':'#fd2a8e';c.fillRect(6*i,256-h,4,h)
   }
   c.textAlign='center';c.fillStyle='#fff4f7';c.font='bold 67px sans-serif'
   c.fillText('月  色',256,111);c.font='bold 28px sans-serif';c.fillText('L U N E    /    上海',256,161)
 })})
 // Proscenium, balcony and acoustic baffles, with a clear 6.6 m aisle.
 for(let s=3450;s<3630;s+=5){
   const p=site(s+2.5),hall=s<3560
   const x=hall?6.62:5.12,h=hall?9:5.82
   p.box(black,0,h,0,x*2+.6,.41,7.88)
   for(const k of [-1,1]){
     const neon=k>0?pink:cyan
     p.box(black,k*x,h/2,0,.68,h,7.62)
     if(hall){
       const i=(s-3450)/5
       p.box(0x291238,k*5.94,4.27,0,2.4,.32,6.42)
       light(p,neon,k*4.74,4.24,0,.068,.071,6.42)
       for(let j=-2;j<=2;j++){
         p.box(steel,k*4.81,4.91,j,.065,1.12,.08)
         light(p,neon,k*6.22,2.13,j,.056,1.87+r()*2,.095)
       }
       p.box(steel,k*4.81,5.48,0,.1,.1,6.55)
       if(i%6===(k>0?4:1)){
         p.box(black,k*6.11,2.38,0,.29,2.86,4.87)
         p.put(flat,screen,0xffffff,k*5.93,2.42,0,4.61,2.32,1,0,-k*Math.PI/2)
         p.box(0x34142a,k*5.78,.53,0,.93,1.06,4.7)
         light(p,pink,k*5.29,.87,0,.036,.083,4.7)
       }
       if(i%3===0){
         p.box(black,k*5.22,6.69,0,1.16,2.28,1.35)
         for(const y of [6.19,7.15])p.rod(steel,k*5.22,y,-.68,.78,.073,.78,Math.PI/2)
       }
       const y=6.67+.78*Math.cos(i*.51)
       light(p,neon,k*2.15,y,0,4.48,.085,.136)
       light(p,neon,k*4.33,y-.46,0,.113,.98,.14)
       p.put(flat,halo,neon,k*3.76,y-.4,-.14,4,3,1)
       p.put(cube,glow,i%2?neon:0x9f60ff,k*2.4,5.48,0,4.36,.046,.048,0,0,.43*k*(i%2?1:-1))
     }else{
       p.put(panel(),brick,r()<.57?0xd4cacc:0x9aafbd,k*4.73,2.83,0,6.35,5.81,1,0,-k*Math.PI/2)
       for(const y of [4.57,5.03])p.rod(y>5?steel:0xb34228,k*4.46,y,0,.236,6.6,.236,Math.PI/2)
       p.box(steel,k*4.49,4.78,0,.42,1.06,.12)
       if(r()<.59){
         p.box(0x31443f,k*4.61,1.58,0,.17,3.16,2.21)
         light(p,0x72ffcf,k*4.5,3.38,0,.12,.19,.68)
         p.box(steel,k*4.47,1.27,0,.13,.083,2.05)
       }
     }
   }
   if(!hall){
     p.box(steel,0,5.44,0,10.36,.33,.32)
     light(p,s%15?0xffdda9:0x70e2ff,0,5.23,0,2.8,.07,.29)
     p.put(flat,halo,0xf5bd82,0,5.16,-.19,5,1.6,1)
   }
 }
 // The backstage corridor empties into service lanes, then food stalls.
 for(let s=3630;s<3910;s+=5){
   const market=s>=3780
   for(const k of [-1,1]){
     const p=site(s+2.5),x=market?6.88:5.3
     const width=6.98
     p.box(0x322636,k*(x+1.02),6.43,0,2,13,width)
     p.put(panel(),brick,r()<.61?0xf9d1c9:0xa1adbe,k*x,2.52,0,width,5.08,1,0,-k*Math.PI/2)
     for(const y of [6.61,9.43,12.01]){
       if(r()<.28)continue
       p.box(black,k*(x-.14),y,0,.23,1.84,2.85)
       if(r()<.6)light(p,r()<.7?0xf9b363:0x7ab5d3,k*(x-.27),y,0,.03,1.53,2.5)
       p.box(black,k*(x-.32),y,0,.076,1.58,.096)
       p.box(steel,k*(x-.27),y-.91,0,.65,.14,3.21)
     }
     if(!market){
       if(r()<.52){
         p.box(steel,k*5,1.84,0,.31,3.67,3.26)
         for(let j=0;j<16;j++)p.box(0x353544,k*4.83,j*.21+.21,0,.07,.062,3.16)
       }else{
         p.rod(0x975339,k*4.99,3.63,1.13,.16,7.27,.16)
         p.box(0x9e9794,k*4.87,3.91,-.76,.7,.74,1.26)
         for(let j=0;j<7;j++)p.box(black,k*4.51,3.64+j*.082,-.76,.043,.039,1.08)
       }
       if(s%20===(k>0?5:15)){
         p.box(steel,k*4.38,4.58,0,1.94,.09,.13)
         light(p,amber,k*3.68,4.46,0,.61,.19,.43)
         p.put(flat,halo,amber,k*3.68,4.35,-.28,3.91,3.4,1)
       }
     }else{
       if(!nightStalls.some(([at,side])=>s===at&&side===k)){
         p.box(0x282e37,k*6.63,1.71,0,.44,3.42,3.98)
         const closed=r()<.6
         for(let j=0;j<12;j++)p.box(closed?0x535164:0x664332,k*6.34,.16+j*.254,0,.14,.204,3.83)
         if(!closed){
           for(let j=0;j<3;j++){
             p.box(0x9e7246,k*(5.79+j*.079),.235+j*.45,.67,.91,.445,1.29)
             p.box(0x362b26,k*(5.32+j*.079),.31+j*.45,.67,.026,.072,.46)
           }
         }
         continue
       }
       const color=[0xcc2b38,0x125552,0xa8502c,0x8c1a32][Math.floor(r()*4)]
       p.box(color,k*5.65,3.05,0,2.79,.16,4.96,0,0,k*.17)
       for(const a of [-1,1]){
         p.rod(steel,k*4.48,1.43,a*2.15,.079,2.86,.079)
         p.box(black,k*5.52,2.74,a*2.15,2.16,.071,.093)
       }
       p.put(flat,halo,0xff9632,k*5.18,2.16,-1.98,2.48,2.53,1)
       p.box(color,k*4.28,2.64,0,.09,.43,4.94)
       light(p,amber,k*4.46,2.55,0,.09,.062,4.86)
       p.box(0x763a21,k*5.3,.52,0,1.24,1.04,4.48)
       const food=r()
       if(food<.37){
         for(const j of [-1,0,1]){
           p.rod(steel,k*5.25,1.25,j*1.21,.84,.42,.84)
           p.rod(0xaaa79a,k*5.25,1.47,j*1.21,.88,.068,.88)
           p.rod(black,k*5.25,1.56,j*1.21,.15,.13,.15)
         }
       }else for(const j of [-1,0,1]){
         p.box(0xc87e48,k*5.26,1.06,j*1.4,1.31,.24,1.34)
         const fruit=[0xe8a31e,0x76a638,0xd94721][Math.floor(r()*3)]
         if(food>.75){
           for(let n=-2;n<=2;n++)p.box(0xe4c793,k*5.22,1.28,j*1.4+.25*n,.77,.21,.21,0,r()*.12)
         }else for(let n=0;n<8;n++){
           const size=.212+r()*.154
           p.ellipse(fruit,k*(5.02+.41*(n%2)),1.18+size*.43,j*1.4+.31*(Math.floor(n/2)-1.5),size,size*.86,size)
         }
       }
       if(r()<.58){
         p.box(steel,k*5.64,3.86,-1.54,2.54,.106,.08)
         sign(p,food<.37?4:food>.75?8:5,k*4.63,3.86,-1.62,2.32)
       }
     }
   }
   if(s%15===0){
     const p=site(s)
     for(let j=-6;j<=6;j++){
       const y=5.1+j*j*.026
       p.box(black,j*.876,y,0,.945,.041,.045,0,0,j*.06)
       if(market&&j%2===0){
         light(p,j%4?0xff5523:0xffbd5b,j*.876,y-.38,0,.32,.6,.32)
         p.put(flat,halo,0xff5418,j*.876,y-.42,-.22,1.65,1.82,1)
       }
     }
   }
 }
 for(let s=3910;s<4000;s+=10){
   const p=site(s+5)
   p.box(steel,0,8.52,0,26,1.56,14)
   for(const k of [-1,1]){
     p.box(0x655f60,k*5.58,3.83,0,1.51,7.68,1.81)
     p.box(0x464049,k*5.58,7.09,0,4.87,1.35,2.62)
     for(let j=0;j<5;j++)p.box(j%2?black:0xe8a525,k*5.58,.27+j*.27,-.92,1.5,.27,.055)
     light(p,cyan,k*3.31,7.61,0,.196,.1,11.38)
     p.box(steel,k*6.3,.52,0,.42,1.04,12.8)
     light(p,k>0?pink:amber,k*6.06,.78,0,.088,.098,12.8)
   }
 }
 lilong(site,sign,halo,brick,shadow)
 const end=site(finish)
 for(const k of [-1,1])end.box(black,k*4.33,3,0,.36,6,.47)
 end.box(black,0,5.71,0,9,.93,.49)
 sign(end,12,0,5.43,-.35,4.54)
 for(let i=-7;i<=7;i++)for(let j=0;j<2;j++)light(end,(i+j)%2?0xefe9cd:0x231631,i*.54,.021,j*.54,.54,.028,.54)
 litter(site,shadow)
}

// Place debris in irregular pockets, never as a row across the running lanes.
function litter(site:Site,shadow:T.Material){
 const r=random(8376)
 for(const k of [-1,1])for(let s=3166+r()*10;s<3998;s+=7+r()*19){
   const hall=s>3449&&s<3560,alley=s>=3560&&s<3780
   if(hall&&r()<.65)continue
   const x=alley?3.53:3.26
   const p=site(s,k*x)
   const bags=!hall&&r()<(alley?.69:.29)
   if(bags&&!(s>3777&&s<3911)){
     const y=s<3450?.11:0
     p.put(flat,shadow,0xffffff,k*.64,y+.018,0,1.8,2.52,1,-Math.PI/2)
     const stack=2+Math.floor(r()*3)
     for(let i=0;i<stack;i++){
       const z=i*.46-.61,w=.39+r()*.26,u=k*(.55+r()*.34),col=i%2?0x232531:0x343d3a
       p.ellipse(col,u,y+w*.42,z,w,w*.92,w*1.1,0,r(),r()*.32)
       p.rod(col,u,y+w*.9,z,.128,.145,.117)
       p.box(0x95816f,u,y+w*.82,z,.152,.04,.16)
     }
     if(r()<.64){
       p.box(0xa07248,k*.72,y+.24,-1.34,.62,.48,.73,0,.13)
       p.box(0xd2a266,k*.72,y+.48,-1.34,.11,.015,.73,0,.13)
       p.box(0xe4d6ad,k*.72,y+.24,-1.717,.25,.16,.026,0,.13)
     }
   }
   const count=3+Math.floor(r()*(bags?13:7))
   for(let j=0;j<count;j++){
     const a=k*(r()-.9)*(j%3===0?2.16:.83),z=(r()-.5)*5.4
     const angle=r()*6.28
     if(r()<.31){
       const color=r()<.5?0xc44431:0xaba9a4
       p.rod(color,a,.054,z,.094,.18,.094,Math.PI/2,angle)
       p.rod(0xe2d6ad,a,.054,z,.096,.041,.096,Math.PI/2,angle)
     }else{
       const w=.074+r()*.15
       p.box([0xd7cbb0,0x92725a,0xb33e38,0xc0bfb7][j%4],a,.027,z,w,.017,w*1.47,.07,angle,r()*.28)
     }
   }
 }
}
