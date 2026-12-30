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
     if(wood){
       for(let n=0;n<45;n++){p.fillStyle='#3f1c0c2e';p.fillRect(r()*512,y+r()*30,r()*176,r()*2)}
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

// A panel is two metres long. Join the course boundaries exactly and vary
// the dressed stones along each row, keeping the joints narrow in portrait.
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
 return paint(1536,256,p=>{
   p.fillStyle='#725843';p.fillRect(0,0,1536,256)
   for(let j=0;j<5;j++){
     const y=j*51.2
     for(let x=-90*r();x<1536;){
       const w=62+r()*65
       const rect=(u:number,v:number,a:number,b:number,color:string)=>{
         p.beginPath();p.roundRect(u,v,a,b,2+r()*4)
         p.fillStyle=color;p.fill()
       }
       rect(x,y,w-.7,50.7,'#86644b')
       rect(x+.7,y+1,w-1.6,48,'#eed5af')
       const t=r()*26
       rect(x+1.4,y+2.9,w-2.9,45.9,'rgb('+(177+t)+','+(150+t)+','+(126+t)+')')
       for(let n=0;n<21;n++){
         p.fillStyle=n%2?'#58413910':'#fff4cf19'
         p.beginPath();p.ellipse(x+r()*w,y+48*r(),r()*19,r()*5,r()*.8,0,7);p.fill()
       }
       if(r()<.24){
         p.strokeStyle='#48352555';p.beginPath();p.moveTo(x+w*.34,y)
         for(let q=1;q<=4;q++)p.lineTo(x+w*(.34+q*.029)+r()*5,y+q*6)
         p.stroke()
       }
       x+=w
     }
   }
   const edge=p.createLinearGradient(0,0,1536,0)
   edge.addColorStop(0,'#3f2a2a82');edge.addColorStop(.24,'#59352b0b')
   edge.addColorStop(.76,'#ad743500');edge.addColorStop(1,'#48263167')
   p.fillStyle=edge;p.fillRect(0,0,1536,256)
 },31)
}

// A soft, ragged stain with loose straw and grit. Individual patches
// are scaled and scattered along the street, away from the tile atlas.
export function streetDust(){
 const r=random(2181)
 return paint(512,256,p=>{
   for(let j=0;j<68;j++){
     const x=256+(r()-.5)*312,y=126+(r()-.5)*84+Math.sin(x*.013)*15
     const size=13+r()*47
     const g=p.createRadialGradient(x,y,0,x,y,size)
     g.addColorStop(0,j%3?'#553c242e':'#8c704d22');g.addColorStop(1,'#67473000')
     p.fillStyle=g;p.fillRect(x-size,y-size,size*2,size*2)
   }
   for(let j=0;j<920;j++){
     const x=256+(r()-.5)*375,y=128+(r()-.5)*152
     const w=1+r()**4*5
     p.fillStyle=['#311c1270','#83603e76','#e4bc806a'][j%3]
     p.beginPath();p.ellipse(x,y,w,w*.69,r()*3,0,7);p.fill()
   }
   for(let i=0;i<38;i++){
     const x=256+(r()-.5)*331,y=128+(r()-.5)*131
     p.strokeStyle=i%3?'#e4b466bb':'#b98146af';p.lineWidth=1.1+r()*2
     p.beginPath();p.moveTo(x,y);p.lineTo(x+r()*61-32,y+r()*38-19);p.stroke()
   }
 })
}
