import * as T from 'three'
export function random(seed:number){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
export function paint(w:number,h:number,draw:(p:CanvasRenderingContext2D)=>void,noise=0){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const p=canvas.getContext('2d')!
 draw(p)
 if(noise){
   const f=p.getImageData(0,0,w,h),r=random(805)
   for(let i=0;i<f.data.length;i+=4){
     const n=(r()-.5)*noise
     for(let j=0;j<3;j++)f.data[i+j]+=n
   }
   p.putImageData(f,0,0)
 }
 const map=new T.CanvasTexture(canvas)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
export function tiles(){
 const r=random(11)
 return paint(1024,1024,p=>{
   p.fillStyle='#622911';p.fillRect(0,0,1024,1024)
   for(let i=0;i<32;i++)for(let j=0;j<16;j++){
     const x=i*32,y=j*64
     const g=p.createLinearGradient(x,0,x+32,0)
     for(const [u,c] of [[0,'#4e2118'],[.11,'#aa4e2f'],[.42,'#e08350'],[.59,'#ffb378'],[.74,'#df7546'],[.85,'#963d25'],[1,'#6d2c1e']] as const)g.addColorStop(u,c)
     p.fillStyle=g;p.fillRect(x,y,32,63)
     p.fillStyle=r()<.5?'#ffdd95':'#552015';p.globalAlpha=r()*.32;p.fillRect(x,y,32,63)
     p.globalAlpha=1
     p.fillStyle='#ffde9e88';p.fillRect(x+5,y+59,18,3)
     p.fillStyle='#37130977';p.fillRect(x,y,32,6)
     if(r()<.103){
       p.fillStyle='#502814ae'
       p.beginPath();p.moveTo(x,y+64);p.lineTo(x+7,y+44);p.lineTo(x+11,y+49)
       p.lineTo(x+19,y+36);p.lineTo(x+16,y+56);p.lineTo(x+28,y+64);p.fill()
     }
     for(let k=0;k<8;k++){p.fillStyle='#fff0bb22';p.fillRect(x+r()*31,y+r()*63,r()*5,r()*8)}
   }
 },27)
}
export function masonry(wood=false){
 const r=random(18)
 return paint(512,512,p=>{
   p.fillStyle=wood?'#4c2b19':'#857263';p.fillRect(0,0,512,512)
   for(let i=0;i<16;i++)for(let j=-1;j<5;j++){
     const x=wood?0:128*j+64*(i%2),y=i*32,w=wood?511:126
     p.fillStyle=wood?'#b17f54':'#dac8ab';p.fillRect(x,y,w,30)
     p.fillStyle='rgba(74,38,12,'+r()*.23+')';p.fillRect(x,y,w,30)
     p.fillStyle='#fff7cd88';p.fillRect(x,y,w,2)
     p.fillStyle='#44271955';p.fillRect(x,y+28,w,2)
     if(!wood){
       const cut=1+r()*6
       p.fillStyle='#766252';p.beginPath();p.moveTo(x,y+30);p.lineTo(x+cut,y+30);p.lineTo(x,y+29-cut);p.fill()
       p.fillStyle='#fff2ca88';p.fillRect(x+w-2,y+2,2,25)
       for(let n=0;n<12;n++){
         p.fillStyle=n%2?'#69352222':'#fcf5d435'
         p.fillRect(x+r()*114,y+r()*26,2+r()*10,.6+r()*3)
       }
     }
     if(wood){
       p.save();p.beginPath();p.rect(x,y+1,w,28);p.clip()
       const knot=40+r()*430,mid=y+8+r()*15
       for(let n=0;n<27;n++){
         const base=y+1+n+r(),bend=1+r()*4
         p.beginPath();p.moveTo(0,base)
         for(let u=0;u<=512;u+=8){
           const drift=Math.sign(base-mid)*bend*Math.exp(-((u-knot)**2)/560)
           p.lineTo(u,base+drift+Math.sin(u*.032+i)*1.3+r()*1.14)
         }
         p.strokeStyle=n%3?'#3f1c0c40':'#fff4c35d';p.lineWidth=.35+r()*.94;p.stroke()
       }
       if(r()<.7)for(let k=3;k>0;k--){
         p.beginPath();p.ellipse(knot,mid,k*4,k*1.22,.1,0,Math.PI*2)
         p.strokeStyle='#4b210cab';p.lineWidth=.9;p.stroke()
       }
       for(let j=0;j<2;j++){
         const end=j*512,deep=22+r()*154,base=y+4+r()*22
         p.beginPath();p.moveTo(end,base-1.6)
         for(let t=1;t<=8;t++)p.lineTo(end+(1-2*j)*deep*t/8,base+r()*2)
         p.lineTo(end,base+2);p.fillStyle='#38190998';p.fill()
       }
       p.restore()
       for(const dx of [18,494]){p.fillStyle='#49372a';p.fillRect(dx,y+13,3,3)}
       break
     }
   }
 },33)
}
export function sky(scene:T.Scene,sun:T.Vector3){
 const tex=paint(2048,1024,p=>{
   const r=random(19),g=p.createLinearGradient(0,175,0,524)
   for(const [v,c] of [[0,'#1c518f'],[.46,'#468bcc'],[.68,'#85bfde'],[.84,'#ffdea4'],[.97,'#ffbe77'],[1,'#eed0af']] as const)g.addColorStop(v,c)
   p.fillStyle=g;p.fillRect(0,0,2048,1024)
   const sx=2048*(1+Math.atan2(sun.z,-sun.x)/(2*Math.PI)),sy=1024*(.5-Math.asin(sun.y)/Math.PI)
   function glow(x:number,y:number,d:number,stops:[number,string][]){
     const glow=p.createRadialGradient(x,y,0,x,y,d)
     for(const [at,col] of stops)glow.addColorStop(at,col)
     p.fillStyle=glow;p.fillRect(x-d,y-d,d*2,d*2)
   }
   glow(sx,sy,234,[[0,'#fff9c9'],[.25,'#ffdc87d0'],[.63,'#ffb36650'],[1,'#ffbe8300']])
   for(let i=0;i<64;i++){
     const x=r()*2048,y=308+r()*146
     p.save();p.translate(x,y);p.rotate(r()*.088-.04);p.scale(1,.16)
     for(let j=0;j<16;j++){
       const xx=(r()-.5)*155,yy=(r()-.5)*42,d=18+r()*49
       glow(xx,yy,d,[[0,'#fff9e948'],[.42,'#fff4dc24'],[1,'#ffeeb800']])
     }
     p.restore()
   }
   glow(sx,sy,80,[[0,'#fffff7'],[.10,'#fffcdc'],[.16,'#fff6b8bf'],[.49,'#ffe8a76a'],[1,'#ffdb7b00']])
   p.fillStyle='#fffef0';p.beginPath();p.arc(sx,sy,7,0,7);p.fill()
   for(let i=0;i<4;i++){
     const hill=(x:number)=>459+14*i+Math.sin(.034*x+i)*5+Math.sin(.014*x+3*i)*10+Math.sin(.081*x+i)*1.8
     const bank=p.createLinearGradient(0,449+14*i,0,487+14*i)
     bank.addColorStop(0,['#99889a','#8e8382','#696e70','#5f6858'][i]);bank.addColorStop(1,'#efd1ac')
     p.fillStyle=bank;p.beginPath();p.moveTo(0,1024)
     for(let x=0;x<=2048;x++)p.lineTo(x,hill(x)+r()*1.7)
     p.lineTo(2048,1024);p.fill()
     for(let j=0;j<280;j++){
       const x=2048*r(),y=hill(x),h=r()*4+i
       p.beginPath();p.ellipse(x,y-h*.28,.6+i*.11,h*.52,0,0,7);p.fill()
     }
   }
   const haze=p.createLinearGradient(0,431,0,520)
   haze.addColorStop(0,'#ffdeac00');haze.addColorStop(.52,'#ffdeae65')
   haze.addColorStop(1,'#efd1ac')
   p.fillStyle=haze;p.fillRect(0,431,2048,593)
 },3)
 const dome=new T.Mesh(new T.SphereGeometry(290,64,32),new T.MeshBasicMaterial({map:tex,side:T.BackSide,depthWrite:false,fog:false}))
 dome.renderOrder=-5
 scene.add(dome)
 return dome
}

// Broad, uneven limestone courses for the low parapets.
export function sandstone(){
 const r=random(215)
 return paint(384,192,p=>{
   p.fillStyle='#867767';p.fillRect(0,0,384,192)
   for(let j=0;j<3;j++)for(let i=-1;i<3;i++){
     const x=i*128+62*(j%2),y=j*64
     p.beginPath();p.roundRect(x+1,y+1,126,62,3+r()*6)
     p.fillStyle=['#e4d7be','#ecddc4','#d9c8b3','#e5d5bf'][Math.floor(r()*4)]
     p.fill()
     p.fillStyle='#fffbda9a';p.fillRect(x+6,y+2,116,2)
     for(let q=0;q<45;q++){
       p.fillStyle=q%2?'#55382919':'#fff4cb4a'
       p.beginPath();p.ellipse(x+r()*128,y+r()*64,1+r()*11,1+r()*3,r()*.39,0,7);p.fill()
     }
   }
 },46)
}
export function paving(){
 const r=random(1480)
 return paint(1024,512,p=>{
   p.fillStyle='#725843';p.fillRect(0,0,1024,512)
   for(let j=0;j<10;j++){
     const y=j*51.2
     const start=-22-r()*36
     const stones=10+Math.floor(4*r())
     // Wrap the first block across the border so the pattern tiles at any street width.
     for(let i=0,x=start;i<stones;i++){
       const remaining=stones-i
       const w=(1024+start-x)/remaining+(remaining===1?0:(r()-.5)*Math.min(39,remaining*8))
       const rect=(u:number,v:number,a:number,b:number,color:string)=>{
         p.beginPath();p.roundRect(u,v,a,b,2+r()*4)
         p.fillStyle=color;p.fill()
       }
       rect(x,y,w-.7,50.7,'#634e41')
       rect(x+.7,y+1,w-1.6,48,'#eed5af')
       const t=r()*42-11
       rect(x+1.6,y+3.1,w-3.7,44.1,'rgb('+(177+t)+','+(150+t)+','+(126+t)+')')
       for(let n=0;n<21;n++){
         p.fillStyle=n%2?'#58413910':'#fff4cf19'
         p.beginPath();p.ellipse(x+r()*w,y+48*r(),r()*19,r()*5,r()*.8,0,7);p.fill()
       }
       // Stagger the missing corners and expose dark mortar beneath.
       if(r()<.11){
         const sign=r()<.5?1:-1
         const u=sign===1?x+w-1:x+1,v=y+49,size=4+r()*10
         p.beginPath();p.moveTo(u,v-size);p.lineTo(u,v);p.lineTo(u-sign*size*1.72,v)
         p.lineTo(u-sign*size*.61,v-size*.42);p.closePath()
         p.fillStyle='#594134b3';p.fill();p.lineWidth=1.6;p.strokeStyle='#e7c194aa';p.stroke()
       }
       if(r()<.13){
         const start=r()*.71+.1,drift=r()*.08-.04
         p.strokeStyle='#48352587';p.lineWidth=1.1;p.beginPath();p.moveTo(x+w*start,y)
         for(let q=1;q<=4;q++)p.lineTo(x+w*(start+q*drift)+r()*5,y+q*6)
         p.stroke()
       }
       if(i===0){
         // The canvas clips the negative part. Complete the block at
         // the opposite edge with its original tint and bevel.
         rect(1024+x,y+1,-x+9,48,'#eed5af')
         rect(1024+x+1.6,y+3.1,-x+8,44.1,'rgb('+(177+t)+','+(150+t)+','+(126+t)+')')
       }
       x+=w
     }
   }
 },29)
}

// A continuous field of overlapping pantiles for the long ramps. Lay a
// complete course across the rise, even when a fork changes the deck width.
export function roofCourse(){
 const r=random(1276)
 return paint(512,512,p=>{
   p.fillStyle='#522d20';p.fillRect(0,0,512,512)
   for(let j=0;j<16;j++)for(let i=0;i<16;i++){
     const x=32*i,y=32*j,w=31.25
     const tone=125+r()*66
     p.fillStyle='rgb('+tone+','+tone*.56+','+tone*.374+')'
     p.fillRect(x,y,w,31.7)
     const sun=p.createLinearGradient(x,0,x+w,0)
     sun.addColorStop(0,'#2c140aa0');sun.addColorStop(.24,'#55241622')
     sun.addColorStop(.68,'#ffe19f34');sun.addColorStop(.94,'#72362240');sun.addColorStop(1,'#3b1a14a9')
     p.fillStyle=sun;p.fillRect(x,y,w,31.7)
     for(let q=0;q<16;q++){
       p.fillStyle=q%2?'#5824101c':'#f9d59427'
       p.fillRect(x+r()*26,y+r()*28,r()*6,1+3*r())
     }
     p.fillStyle='#49201675';p.fillRect(x,y,w,2+r()*2)
     p.fillStyle='#ffcb8659';p.fillRect(x+4,y+29,20+r()*6,1.4)
     if(r()<.054){
       const cut=4+r()*8
       p.fillStyle='#49221b';p.beginPath();p.moveTo(x,y+31)
       p.lineTo(x,y+31-cut);p.lineTo(x+cut*.43,y+29-cut*.34)
       p.lineTo(x+cut,y+32);p.fill()
     }
   }
 },26)
}
