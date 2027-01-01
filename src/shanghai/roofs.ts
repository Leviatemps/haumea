import * as T from 'three'
import {cradle,lane,exit,garden,height as h,obstacleX,type Hazard,type Run} from './course'
import {Parts,cube,flat,glow,matte} from './geometry'
import {paint,random} from './materials'

const carbon=0x203040,zinc=0xb6c1bf,brass=0xffac20,ochre=0xc36727,ivory=0xfff0cc,teal=0x154e52
const drum=new T.CylinderGeometry(.31,.31,1,24)
const ring=new T.TorusGeometry(.68,.023,6,36)
function deck(){
 const r=random(555)
 const map=paint(1024,512,c=>{
   c.fillStyle='#402e26';c.fillRect(0,0,1024,512)
   for(let j=0;j<16;j++){
     const x=j*64,y=r()*512
     c.fillStyle=['#a86c45','#98603f','#935e3b','#b1774c'][Math.floor(r()*4)]
     c.fillRect(x+1,0,61,512)
     for(let i=0;i<200;i++){
       c.fillStyle=r()<.5?'#512f231c':'#f9d4a51e'
       c.fillRect(x+2+r()*57,r()*512,1+r()*2,6+r()*104)
     }
     c.fillStyle='#513329';c.fillRect(x+1,y,61,2)
     c.fillStyle='#fcdab36b';c.fillRect(x+1,0,2,512)
     for(const a of [-8,8])for(const b of [9,52]){
       c.fillStyle='#553932';c.fillRect(x+b,y+a,3,3)
     }
   }
 })
 map.repeat.set(2,2)
 return new T.MeshPhongMaterial({map,shininess:12,specular:0x49332b})
}
export function foliage(){
 const r=random(853)
 const map=paint(512,256,c=>{
   for(let i=0;i<650;i++){
     const x=r()*512,y=240-r()*150,dx=(r()-.5)*68
     c.strokeStyle=['#677932','#465d29','#273c28'][i%3]
     c.lineWidth=2;c.beginPath();c.moveTo(x,256);c.lineTo(x+dx,y);c.stroke()
     for(let j=0;j<6;j++){
       c.fillStyle=['#3d592e','#6d812a','#354b1c','#869c3a','#4d672b'][Math.floor(5*r())]
       c.beginPath();c.ellipse(x+dx*j/5,y+(5-j)*10,4+r()*5,10+r()*21,(j%2?1:-1)*.92,0,7);c.fill()
     }
     if(i%9===0){
       c.fillStyle=i%2?'#f4af63':'#fff4c9'
       for(let j=0;j<6;j++){c.beginPath();c.arc(x+dx+r()*14,y-13*r(),2+r()*4,0,7);c.fill()}
     }
   }
 })
 return new T.MeshLambertMaterial({map,alphaTest:.49,side:T.DoubleSide})
}
function bed(p:Parts,leaves:T.Material,x:number,z:number,across=false){
 const w=across?1.84:1.13,d=across?1.08:3.34
 p.box(carbon,x,h+.08,z,w-.19,.16,d-.19)
 p.box(0xad7045,x,h+.45,z,w,.62,d)
 for(let i=1;i<=4;i++)p.box(0x683e2c,x,h+.14+i*.123,z,w+.01,.013,d+.01)
 p.box(teal,x,h+.77,z,w+.07,.093,d+.07)
 for(let j=-1;j<=1;j++){
   p.put(flat,leaves,j===1?0xffffff:0xcdddab,x+j*w*.26,h+1.23,z,d,1,1,0,1.57+j*.14)
   p.put(flat,leaves,0xffffff,x,h+1.18,z+j*d*.369,w,.91,1,0,j*.09)
 }
}
// Roof furniture is static and batched in the same visibility cells as the floor.
export function rooftops(tree:T.Texture,shade:T.Material,leaves:T.Material){
 const wood=deck(),r=random(819)
 const crown=new T.MeshBasicMaterial({map:tree,alphaTest:.49,side:T.DoubleSide})
 const panel=flat.clone().rotateX(-Math.PI/2)
 const solar=new T.MeshPhongMaterial({shininess:54,specular:0xabc8e2,side:T.DoubleSide,map:paint(256,512,c=>{
   c.fillStyle='#a5bdc6';c.fillRect(0,0,256,512)
   for(let i=0;i<6;i++)for(let j=0;j<12;j++){
     const x=4+i*41.4,y=4+j*42
     c.fillStyle=r()<.5?'#11365d':'#163f69'
     c.fillRect(x,y,40,41);c.fillStyle='#aac1d385'
     for(let b=0;b<4;b++)c.fillRect(x+5+b*10,y,1,41)
   }
 })})
 function side(p:Parts,s:number,z:number,k:number){
   const x=k*4.04
   if(garden(s)){
     if(s>exit+109&&s<exit+122)return
     if(k<0?s===exit+103||s===exit+151:s===exit+127){
       for(const a of [-1,1])p.box(teal,x,h+.233,z+a*1.14,.55,.466,.125)
       for(let a=-2;a<=2;a++)p.box(0xb67542,x+.128*a,h+.49,z,.117,.088,2.77)
       for(let a=0;a<3;a++)p.box(0x9d5730,x+.29*k,h+.62+.12*a,z,.089,.111,2.77)
     }else{
       bed(p,leaves,x,z)
       const size=3.5+2.35*r()
       p.put(flat,crown,0xfffcde,x,h+.68+size/2,z,size*.84,size,1,0,.26*k)
       p.put(flat,crown,0xf5edce,x,h+.68+size/2,z,size*.72,size,1,0,1.47)
       p.put(flat,shade,0xffffff,x-1.08,h+.025,z-1.9,5,7,1,-Math.PI/2)
     }
   }else if(s<exit+86){
     for(const a of [-1,1]){
       p.rod(a===1?0x85969d:0x41637b,x+.253*a,h+.41,z,.32,8,.32,Math.PI/2)
       for(const b of [-3,0,3])p.rod(zinc,x+.253*a,h+.41,z+b,.4,.11,.4,Math.PI/2)
     }
     for(const b of [-3,0,3])p.box(carbon,x,h+.137,z+b,1.1,.274,.25)
     if(r()<.44&&!(k<0&&s>exit+28&&s<exit+45)){
       const wide=r()>.5
       p.box(wide?zinc:0x81919b,x,h+1.2,z,1.11,1.42,wide?3.54:2.05)
       p.box(carbon,x,h+1.94,z,1.17,.085,wide?3.58:2.1)
       for(let q=0;q<11;q++)p.box(0x324a5b,x-k*.556,h+.75+q*.087,z,.05,.056,wide?3.18:1.75)
     }
   }else if(s<exit+314){
     if(k===1&&s>exit+246&&s<exit+278)return
     p.put(flat,shade,0xffffff,x-.62,h+.023,z-.29,3.01,10,1,-Math.PI/2)
     for(const a of [-2.49,0,2.49]){
       p.box(carbon,x,h+.46,z+a,.12,.92,.14)
       p.box(zinc,x,h+.96,z+a,1.44,.086,2.44,0,0,k*.53)
       p.put(panel,solar,0xffffff,x-.031*k,h+1.013,z+a,1.36,1,2.39,0,0,k*.53)
       p.box(carbon,x+.47*k,h+.6,z+a,.071,1.2,.071)
     }
   }else if(s<exit+401){
     if(s<exit+327||s>exit+340){
       for(let j=0;j<4;j++)p.box(j%2?ochre:0x965324,x,h+.095+.18*j,z,.94,.17,4.52)
       for(const j of [-1,1])p.box(0x334857,x,h+.374,z+j*1.49,.96,.75,.084)
     }
     for(const a of [-4,0]){
       p.rod(brass,x+.37*k,h+1.58,z+a,.104,3.16,.104)
       p.rod(ochre,x+.37*k,h+1.69,z+a+2,.067,4.84,.067,k*.97)
     }
     if(s+12>exit+401)p.rod(brass,x+.37*k,h+1.58,z+4,.104,3.16,.104)
     for(const y of [.35,1.51,3.08])p.rod(brass,x+.37*k,h+y,z,.09,8,.09,Math.PI/2)
   }else{
     for(let j=-3;j<=3;j+=2)p.put(cube,glow,0x68ffdc,x,h+.038,z+j,.16,.075,.36)
     p.box(ivory,k*3.13,h+.017,z,.19,.021,3.81)
     if(k===-1&&s<exit+472){
       p.rod(zinc,x,h+1.56,z,.066,3.12,.066)
       p.put(cube,glow,0xff512d,x,h+3.16,z,.117,.16,.117)
     }
   }
 }
 return {wood,side}
}

// The cells, collector bars and glass reflection share one instanced
// material. Only the steel frames need their own geometry.
function photovoltaic(){
 return new T.MeshPhongMaterial({shininess:58,specular:0x738999,map:paint(320,288,c=>{
   c.fillStyle='#8098ad';c.fillRect(0,0,320,288)
   for(let j=0;j<9;j++)for(let i=0;i<10;i++){
     const x=32*i,y=32*j
     c.fillStyle=(j+i*3)%7?'#0c2242':'#102b4b'
     c.beginPath();c.roundRect(x+1,y+1,30,30,3);c.fill()
     c.fillStyle='#345574'
     for(let q=3;q<32;q+=4)c.fillRect(x+q,y+1,.7,30)
     c.fillStyle='#90b1c8'
     for(let q=8;q<32;q+=16)c.fillRect(x+1,y+q,30,.8)
   }
   const sky=c.createLinearGradient(10,0,195,292)
   sky.addColorStop(0,'#c9eeff78');sky.addColorStop(.55,'#8ad6ff1a')
   sky.addColorStop(.56,'#44699642');sky.addColorStop(1,'#0e284211')
   c.fillStyle=sky;c.fillRect(0,0,320,288)
 })})
}
function workZone(p:Parts,shade:T.Material,panel:T.Material,o:Hazard,g:Run){
 const pass=o.lane*lane
 for(const k of [-1,1]){
   for(let j=0;j<2;j++)p.put(cube,glow,0x68f7bb,pass+k*.224,h+.034,-1.7-j*.78,.106,.022,.705,0,k*.76)
 }
 if(o.kind==='solar'){
   for(const side of [-1,0,1]){
     if(o.lane===side)continue
     const x=side*lane
     p.put(flat,shade,ivory,x-.14,h+.028,-.16,2.6,2.3,1,-Math.PI/2)
     for(const k of [-1,1]){
       p.box(zinc,x+k*.66,h+.074,0,.117,.148,1.32)
       p.box(carbon,x+k*.66,h+.585,.395,.073,1.17,.085)
       p.box(brass,x+k*.66,h+.166,-.462,.108,.352,.095)
     }
     p.box(zinc,x,h+.86,0,1.8,1.68,.105,-.675)
     p.put(flat,panel,0xffffff,x,h+.903,-.054,1.723,1.602,1,-.675)
     for(const k of [-1,1])p.put(cube,glow,0xffbc47,x+k*.79,h+.282,-.608,.108,.097,.012)
   }
   return
 }
 const {x,y,half}=cradle(o,g.distance)
 const steel=h+y
 p.put(flat,shade,ivory,x-.25,h+.025,-.11,4.87,2.2,1,-Math.PI/2)
 // Twin trolleys suspend a maintenance cradle from the overhead rail.
 for(const k of [-1,1]){
   p.box(carbon,k*3.67,h+2.13,0,.193,4.26,.243)
   p.box(ochre,k*3.67,h+.53,0,.29,1.06,.38)
   p.box(carbon,k*3.67,h+.086,0,.56,.172,1.61)
   const end=x+k*(half-.115)
   p.box(ochre,end,h+3.947,0,.49,.32,.49)
   for(const j of [-1,1]){
     p.rod(carbon,end+j*.089,(h+3.86+steel+1.23)/2,0,.033,3.86-y-1.23,.033)
     p.box(zinc,end,steel+.66,j*.472,.071,1.24,.066)
     p.box(ochre,end,steel+1.223,j*.226,.118,.115,.568)
   }
   p.box(carbon,end,steel+1.084,0,.29,.39,.33)
   p.put(cube,glow,Math.sin(g.time*7)>0?0xffcc48:0xff7e25,end,steel+1.335,0,.135,.134,.135)
 }
 p.box(brass,0,h+4.15,0,7.77,.249,.19)
 p.box(carbon,0,h+4.003,0,7.77,.076,.349)
 p.box(ochre,x,steel,0,half*2,.213,1.13)
 for(const j of [-1,1]){
   for(const dy of [.56,1.17])p.box(zinc,x,steel+dy,j*.47,half*2,.055,.064)
   for(const k of [-1,0,1])p.box(carbon,x+k*.83,steel+.61,j*.47,.056,1.16,.057)
 }
 for(let i=-6;i<=6;i++)p.box(carbon,x+i*.259,steel,-.574,.117,.208,.016,0,0,-.52)
 p.box(teal,x-.86,steel+.39,0,.98,.569,.65)
 p.box(zinc,x-.86,steel+.69,0,1.04,.08,.729)
 p.box(ochre,x,steel+.79,-.528,.773,.636,.055)
 for(const k of [-1,1])p.put(cube,glow,ivory,x,steel+.79+k*.119,-.563,.406,.078,.018,0,0,-k*o.lane*.708)
}
export function roofEquipment(leaves:T.Material){
 const panel=photovoltaic()
 const signs=['空中花园','施工通道','设备机房'].map((name,i)=>new T.MeshLambertMaterial({map:paint(512,128,c=>{
   c.fillStyle=['#13463d','#ad471d','#364d55'][i];c.fillRect(0,0,512,128)
   c.strokeStyle='#ffe2a8';c.lineWidth=3;c.strokeRect(7,7,498,114)
   c.fillStyle='#ffedcd';c.textAlign='center';c.font='bold 80px sans-serif';c.fillText(name,256,93,460)
 })}))
 return (p:Parts,shade:T.Material,o:Hazard,g:Run)=>{
   if(o.kind==='platform'||o.kind==='solar')return workZone(p,shade,panel,o,g)
   const x=obstacleX(o,g.distance),s=o.s,t=g.time
   if(o.kind==='beam'){
     const gazebo=garden(s),metal=gazebo?teal:carbon,rim=gazebo?0x9b5432:brass
     for(const k of [-1,1]){
       for(const j of [0,1.9]){
         p.box(metal,3.32*k,h+1.53,j,.183,3.06,.185)
         p.box(rim,3.32*k,h+.27,j,.32,.54,.32)
         p.box(rim,3.32*k,h+2.55,j,.23,.076,.23)
       }
       if(gazebo)bed(p,leaves,k*4.05,.89)
       else for(let j=0;j<6;j++)p.rod(zinc,k*3.32,h+.6+.36*j,.96,.08,1.94,.08,Math.PI/2)
     }
     p.put(flat,shade,0xffffff,-.43,h+.023,.28,10,5,1,-Math.PI/2)
     for(const j of [0,1.9])p.box(metal,0,h+2.86,j,7.36,.23,.21)
     for(let j=-9;j<=9;j++)p.box(rim,j*.397,h+3.03,.96,.19,.16,2.52)
     for(const k of [-1,1])p.rod(metal,k*2.9,h+2.44,0,.068,.86,.068)
     p.box(metal,0,h+1.69,0,6.53,.81,.19)
     p.box(rim,0,h+1.316,0,6.56,.088,.24)
     p.put(flat,signs[gazebo?0:1],0xffffff,0,h+1.76,-.099,2.35,.59,1)
     for(const k of [-1,1])for(const a of [-1,1])
       p.put(cube,glow,ivory,k*2.27+a*.22,h+1.727,-.12,.582,.105,.05,0,0,a*.632)
     if(gazebo)for(let j=-3;j<=3;j++)p.put(flat,leaves,0xedfcb7,j,h+3.23,-.145,1.32,.82,1)
   }else if(o.kind==='duct'){
     const conduit=s<exit+320
     for(const k of [-1,1]){
       p.box(carbon,k*3.15,h+.426,0,.35,.852,.75)
       p.put(cube,glow,brass,k*3.15,h+.88,0,.29,.09,.69)
     }
     for(const k of [-1,1]){
       const y=h+.411+k*.17
       if(conduit){
         p.rod(k>0?brass:0x5c7382,0,y,0,.306,6.5,.306,0,0,Math.PI/2)
         for(let j=-2;j<=2;j++)p.rod(carbon,j*1.16,y,0,.357,.112,.357,0,0,Math.PI/2)
       }else{
         p.box(k>0?brass:carbon,0,y,0,6.43,.284,.34)
         for(let j=-7;j<=7;j++)p.box(k>0?carbon:brass,j*.4,y,-.177,.172,.29,.02,0,0,-.42)
       }
     }
     p.put(flat,shade,0xffffff,0,h+.029,-.27,8.52,1.63,1,-Math.PI/2)
   }else{
     p.put(flat,shade,0xffffff,x-.18,h+.034,-.22,3.78,2.86,1,-Math.PI/2)
     if(o.kind==='planter'){
       bed(p,leaves,x,0,true)
       for(let j=-1;j<=1;j++){
         p.rod(0x694637,x+j*.51,h+1.21,.08,.066,.95,.066)
         p.put(flat,leaves,0xdaefb5,x+j*.51,h+1.66,.08,.776,.92,1,0,j*.22)
       }
     }else if(o.kind==='hoist'){
       for(const j of [-1,1]){
         p.box(zinc,0,h+.022,j*.49,6.83,.042,.135)
         p.box(carbon,x+j*.71,h+.62,0,.16,.92,1.28)
         p.rod(brass,x+j*.643,h+.96,0,1.13,.089,1.13,0,0,Math.PI/2)
         p.rod(carbon,x+j*.81,h+.96,0,.29,.22,.29,0,0,Math.PI/2)
         p.put(cube,glow,Math.sin(t*9)>0?0xffdc67:0xfa680b,x+j*.79,h+.61,-.65,.17,.22,.065)
       }
       p.box(ochre,x,h+.19,0,1.89,.32,1.34)
       p.put(drum,matte,carbon,x,h+.96,0,1.38,1.25,1.38,0,0,Math.PI/2)
       for(let j=-8;j<=8;j++)p.rod(zinc,x+j*.072,h+.96,0,.882,.053,.882,0,0,Math.PI/2)
     }else if(o.kind==='cargo'){
       for(const k of [-1,1])for(const j of [-1,1])p.rod(carbon,x+k*.74,h+.15,j*.442,.3,.135,.3,0,0,Math.PI/2)
       p.box(brass,x,h+.31,0,1.92,.17,1.15)
       for(let j=0;j<3;j++){
         const a=x+(j===2?-.11:(j*2-1)*.456),y=h+.663+(j===2?.554:0)
         p.box(j===1?teal:0x375369,a,y,0,.875,.541,.951)
         for(const k of [-1,1]){
           p.box(zinc,a+k*.356,y,0,.062,.56,.967)
           p.box(zinc,a,y+k*.241,0,.885,.035,.969)
         }
         p.box(ivory,a,y,-.483,.337,.153,.022)
       }
       for(const k of [-1,1])p.box(ochre,x+k*.258,h+.95,0,.055,1.134,1.027)
     }else{
       p.box(0x99a8ac,x,h+1.075,0,1.84,2.15,1.08)
       p.box(zinc,x,h+2.168,0,1.93,.098,1.16)
       p.rod(carbon,x,h+1.193,-.55,1.46,.06,1.46,Math.PI/2)
       for(let i=0;i<6;i++)p.box(0x647682,x,h+1.193,-.59,.188,1.34,.036,0,0,t*3+i*Math.PI/6)
       for(const radius of [1,.81,.62,.43])p.put(ring,matte,zinc,x,h+1.193,-.623,radius,radius,1)
       p.rod(zinc,x,h+1.193,-.632,.276,.067,.276,Math.PI/2)
       p.put(flat,signs[2],0xffffff,x,h+.257,-.56,1.3,.326,1)
     }
   }
 }
}
