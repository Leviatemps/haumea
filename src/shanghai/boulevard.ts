import * as T from 'three'
import {Parts,cube,glow,flat,quad} from './geometry'
import {random,paint} from './materials'


type Site=(s:number,x?:number)=>Parts
const metal=0x293340,concrete=0x928e84
const shops=[
 ['鲜果铺','FRESH FRUIT','#f56b36','#49201a'],['弄堂生煎','SHENG JIAN','#ffd090','#911f13'],
 ['便利店','24H  •  MART','#a3f6e1','#00635e'],['江南药房','PHARMACY','#b1ffd0','#155449'],
 ['花店','FLOWERS','#ffc2c4','#672b46'],['老街面馆','NOODLES','#ffbb64','#64191a'],
 ['小满茶坊','TEA HOUSE','#ebd6b7','#244545'],['书店','BOOKS','#c9deff','#173e79']
]
function lit(p:Parts,c:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
 p.put(cube,glow,c,x,y,z,w,h,d,rx,ry,rz)
}

// A strip for each shop, with the projecting lightbox and window sharing
// the same material. Leave a gutter to keep adjacent signs out of the mipmaps.
function atlas(){
 const r=random(569)
 return new T.MeshBasicMaterial({side:T.DoubleSide,map:paint(2048,1024,c=>{
   const rect=(color:string,x:number,y:number,w:number,h:number)=>{
     c.fillStyle=color;c.fillRect(x,y,w,h)
   }
   for(const [i,[name,en,tint,board]] of shops.entries()){
     c.save();c.translate(i%4*512,Math.floor(i/4)*384)
     rect(board,0,0,512,384)
     const wash=c.createLinearGradient(0,0,0,284)
     wash.addColorStop(0,tint);wash.addColorStop(.21,'#be9c7e');wash.addColorStop(1,'#291c24')
     c.fillStyle=wash;c.fillRect(0,0,512,284)
     for(let j=0;j<4;j++){
       const x=7+j*126
       rect('#2a1921a0',x,53,117,185)
       // Backlit shelving, baskets of fruit, spines, display cards.
       for(let y=91;y<=221;y+=43){
         for(let u=x+4;u<x+106;){
           const w=5+r()*9,h=9+r()*(i===7?30:19)
           const col=['#cda574','#dfcf96',tint,'#cd5139','#689476','#b68443','#f2d9be'][Math.floor(r()*7)]
           if(i===0||i===4){
             c.fillStyle=col;c.beginPath();c.arc(u+5,y-7-r()*11,w*.72,0,Math.PI*2);c.fill()
           }else{
             rect(col,u,y-h,w,h);rect('#fff9e885',u,y-h*.72,w,3)
           }
           u+=w+2
         }
         rect('#271824',x,y,119,7);rect('#ffefbe',x,y,119,1.3)
         rect('#ffe1a5',x+18,y+1,19,6)
       }
       rect('#3d2833',x+43,0,2,21)
       rect('#fff8d5',x+24,21,41,6)
       if(i%2&&j>0){
         rect(board,x+21,36,73,98)
         c.fillStyle=tint;c.font='bold 47px sans-serif';c.textAlign='center'
         c.fillText(name[(j-1)%name.length],x+57,105)
       }
     }
     rect('#0b192c75',0,0,512,284)
     for(let j=0;j<14;j++)rect('#d2dee21c',512*r(),0,1+r()*27,270)
     rect('#1f151d',0,242,512,42);rect(board,0,251,512,30)
     rect(tint,0,289,512,3);rect(tint,0,376,512,2)
     c.textAlign='center';c.shadowColor=tint;c.shadowBlur=6;c.fillStyle=tint
     c.font='bold 62px "Noto Sans CJK SC",sans-serif';c.fillText(name,163,355,275)
     c.font='bold 21px sans-serif';c.fillText(en,399,341,183)
     c.restore()
   }
   // Overhead guide, tiled service wall, and recesses for extinguishers.
   rect('#144869',0,768,2048,256)
   c.strokeStyle='#e3faff';c.lineWidth=4;c.strokeRect(9,777,622,237)
   c.fillStyle='#feffff';c.textAlign='center';c.font='bold 106px sans-serif'
   c.fillText('滨江通道',320,903);c.font='bold 40px sans-serif';c.fillText('RIVERSIDE PASSAGE',320,975)
   for(let j=0;j<2;j++){
     const x=640+j*704
     rect('#67787d',x,768,704,256)
     for(let a=0;a<8;a++)for(let b=0;b<10;b++){
       const v=151+r()*13
       rect('rgb('+v+','+(v+14)+','+(v+20)+')',x+88*a,768+26*b,87,25)
     }
     rect('#19404e',x,934,704,90);rect('#38949e',x,921,704,10)
     rect('#f1b347',x,945,704,6)
     for(let u=0;u<500;u++)rect('#15232913',x+r()*700,768+227*r(),1+r()*1.7,r()*59)
     if(j){
       rect('#2d3340',x+291,827,122,196);rect('#ad3932',x+299,834,106,178)
       rect('#622525',x+312,852,80,54);rect('#e0b699',x+351,907,2,105)
       c.font='bold 25px sans-serif';c.fillStyle='#ffedde';c.fillText('消防',x+352,888)
     }
     const g=c.createLinearGradient(0,768,0,1024)
     g.addColorStop(0,'#121d33d9');g.addColorStop(.32,'#17243b38');g.addColorStop(1,'#071424ab')
     c.fillStyle=g;c.fillRect(x,768,704,256)
   }
 })})
}
function panel(x:number,y:number,w:number,h:number){
 const geo=quad((x+1)/2048,(x+w-1)/2048),uv=geo.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setY(i,1-(y+h-1-uv.getY(i)*(h-2))/1024)
 return geo
}
const rim=new T.TorusGeometry(.298,.032,4,14)
const windows=shops.map((_,i)=>panel(i%4*512,Math.floor(i/4)*384,512,281))
const blades=shops.map((_,i)=>panel(i%4*512,Math.floor(i/4)*384+285,512,96))
const overhead=panel(0,768,640,256),tiles=[panel(640,768,704,256),panel(1344,768,704,256)]

export function boulevard(site:Site,pool:T.Material,shadow:T.Material,tree:T.Material){
 const map=atlas(),r=random(6774)
 const history:number[]=[]
 function nextShop(){
   const options=shops.map((_,i)=>i).filter(i=>!history.includes(i))
   const choice=options[Math.floor(options.length*r())]
   history.push(choice)
   if(history.length>4)history.shift()
   return choice
 }
 function store(p:Parts,k:number,s:number,i:number){
   const a=-k*Math.PI/2,tint=Number('0x'+shops[i][2].slice(1))
   const shade=Number('0x'+shops[i][3].slice(1))
   const closed=r()<.12,awning=!closed&&i%2===1
   const door=k*(r()<.5?2.16:-2.16)
   p.box(metal,k*7.36,1.94,0,.32,3.8,10.21)
   if(closed){
     p.box(0x6a7579,k*7.11,1.49,0,.17,2.88,9.81)
     for(let j=0;j<15;j++)p.box(0x373f4a,k*7.01,.22+j*.18,0,.07,.032,9.8)
   }else{
     for(const j of [-1,1]){
       p.put(windows[i],map,j===1?0xffead5:0xb1b5c3,k*7.16,1.51,j*2.46,4.92,2.83,1,0,a)
       p.box(metal,k*6.99,1.53,j*4.92,.56,3.06,.24)
       p.box(metal,k*7.09,1.47,j*2.48,.15,2.92,.08)
     }
     p.box(metal,k*7.09,1.54,0,.19,3.08,.12)
     p.box(0x24222a,k*6.99,.23,0,.37,.31,9.94)
     p.box(0x171e25,k*7.01,1.36,door,.19,2.55,1.85)
     p.put(windows[i],map,0x69727c,k*6.89,1.35,door,1.63,2.38,1,0,a)
     p.box(0xb09777,k*6.82,1.22,door+.59,.08,.61,.054)
     p.put(flat,pool,tint,k*5.87,.113,door,4.1,5.63,1,-Math.PI/2)
     if(awning){
       p.box(shade,k*6.27,2.83,0,1.86,.13,9.57,0,0,k*.22)
       p.box(shade,k*5.37,2.49,0,.105,.29,9.55)
       for(let n=-3;n<=3;n++)p.box(0xf0cd91,k*6.27,2.91,n*1.41,1.91,.033,.091,0,0,k*.22)
     }
   }
   const power=closed?0x706578:0xffffff
   p.box(metal,k*6.97,3.41,0,.77,1.01,10.24)
   p.put(blades[i],map,power,k*6.56,3.41,0,7.33,.96,1,0,a)
   p.box(concrete,k*6.88,4.01,0,1.38,.21,10.34)
   if(!closed&&r()<.69){
     const x=k*5.74
     p.box(metal,k*6.34,5.48,2.13,2.47,.112,.12)
     p.box(metal,x,4.99,2.13,2.72,.88,.17)
     p.put(blades[i],map,power,x,4.99,2.03,2.62,.8,1)
     p.put(flat,pool,tint,x,4.99,1.99,3.82,1.57,1)
   }
   for(let j=0;j<2;j++){
     const y=5.52+j*3.13
     for(const z of [-3.23,0,3.23]){
       const on=r()<.34
       p.box(metal,k*7.33,y,z,.48,1.96,2.29)
       if(on)lit(p,r()<.54?0xf9bd72:0x9ab4c1,k*7.07,y,z,.044,1.65,2.09)
       p.box(metal,k*7.01,y,z,.094,1.84,.086)
       p.box(concrete,k*7,y-.98,z,.8,.147,2.47)
       if(r()<.22){
         p.box(0xb9b8a7,k*6.84,y-.62,z-.48,.41,.62,.92)
         p.box(metal,k*6.61,y-.62,z-.35,.046,.39,.53)
       }
     }
   }
   const verge=r()
   if(verge<.34){
     p.box(metal,k*5.85,.32,-2.86,1.03,.47,1.56)
     const size=5.47+r()*2.2
     for(const yaw of [.14,1.54])p.put(flat,tree,0x698778,k*5.85,.45+size/2,-2.86,size*.64,size,1,0,yaw)
   }else if(verge<.64){
     // Use just the silhouette for the parked cycles in the static batches.
     const bike=site(s+2,k*5.9),body=i%2?0xf2bc2b:0x49b8cb
     bike.put(flat,shadow,0xffffff,0,.111,0,1.04,2.38,1,-Math.PI/2)
     for(const side of [-1,1]){
       bike.put(rim,glow,0x171625,0,.43,side*.54,1,1,1,0,Math.PI/2)
       bike.box(body,0,.61,side*.41,.048,.52,.052,-side*.65)
       bike.box(metal,0,.43,side*.54,.047,.55,.018,.78)
       bike.box(metal,0,.43,side*.54,.047,.55,.018,-.78)
     }
     bike.box(body,0,.56,-.1,.052,.054,.92,.35)
     bike.box(body,0,.658,-.13,.052,.54,.052,.43)
     bike.box(0x281c24,0,.91,-.26,.19,.076,.24)
     bike.box(metal,0,.96,.29,.042,.41,.048,.31)
     bike.box(metal,0,1.16,.22,.52,.046,.048)
     bike.box(metal,0,.89,.53,.32,.217,.3)
   }
 }

 // Tiled service bays, ventilation and maintenance lighting. The wall
 // itself follows the curved road in short strips behind the tile panels.
 function tunnel(p:Parts,s:number,k:number){
   const angle=-k*Math.PI/2,emergency=(s-5+(k>0?10:0))%40===0
   p.put(tiles[emergency?1:0],map,0xffffff,k*4.55,2.24,0,10.94,4.27,1,0,angle)
   p.box(concrete,k*4.47,.36,0,.61,.66,11.06)
   p.box(0x26373e,k*4.49,2.53,-5,.34,4.92,.17)
   p.box(0x687683,k*3.97,4.97,-5,.47,2.22,.28,0,0,k*.73)
   if(k===1)p.box(0x6c7477,0,5.63,-5,6.91,.37,.31)
   const warm=s%30===5
   lit(p,warm?0xffdda3:0xe4faff,k*3.17,5.16,0,.27,.11,6.74)
   for(const z of [-3,3]){
     p.box(metal,k*3.17,5.52,z,.093,.78,.08)
     p.put(flat,pool,warm?0xffc478:0xbfe9ff,k*3.17,5.14,z,2.7,1.73,1)
     lit(p,0xffac41,k*4.09,.59,z,.055,.097,.34)
   }
   p.put(flat,pool,warm?0xb08f65:0x6691ab,k*2.7,.039,.85,5.67,8.8,1,-Math.PI/2)
   if(emergency){
     p.box(0x16332f,k*4,3.37,0,1.27,.64,.18)
     lit(p,0x68ffc5,k*4,3.36,-.101,.76,.092,.055)
     for(const j of [-1,1])lit(p,0x68ffc5,k*3.73,3.36+j*.099,-.117,.32,.09,.04,0,0,j*k*.69)
     p.put(flat,pool,0x55ffb4,k*4,3.37,-.16,2.09,1.22,1)
   }
 }
 for(const s of [4650,4760]){
   const p=site(s)
   p.box(concrete,0,7.17,0,20,3.38,1.76)
   p.box(metal,0,8.92,0,20.44,.24,2.09)
   p.box(0x172a36,0,6.99,-.92,9.43,2.72,.24)
   if(s===4650)p.put(overhead,map,0xffffff,0,7.03,-1.06,5.46,2.26,1)
   for(const k of [-1,1]){
     p.box(concrete,k*7.24,2.84,0,5.49,5.68,1.76)
     p.box(0x6e7780,k*4.39,4.95,0,1.04,2.84,1.77,0,0,k*.78)
     p.box(metal,k*4.47,1.89,-1,.59,3.78,.41)
     for(let j=0;j<6;j++)p.box(0xffb637,k*4.47,.29+j*.607,-1.23,.63,.24,.062,0,0,k*.39)
     lit(p,0xffd588,k*4.52,4.13,-1.16,.41,.186,.19)
     p.put(flat,pool,0xffc566,k*4.52,4.13,-1.31,2.91,2.04,1)
   }
 }
 for(const s of [4650,4704,4759]){
   const p=site(s)
   p.box(metal,0,5.27,-1.06,7.71,.19,.19)
   for(const x of [-2.26,0,2.26]){
     p.box(0x151d27,x,4.92,-1.14,.92,.78,.21)
     lit(p,0x52ffa6,x,4.96,-1.26,.092,.48,.043)
     for(const j of [-1,1])lit(p,0x52ffa6,x+j*.122,4.85,-1.27,.43,.09,.04,0,0,j*.84)
     p.put(flat,pool,0x3cfa9e,x,4.92,-1.32,1.44,1.38,1)
   }
 }
 return {store,tunnel,nextShop}
}
