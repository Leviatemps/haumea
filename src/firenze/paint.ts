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
export function facade(k:number){
 const r=random(68+k)
 return paint(512,768,p=>{
   const rect=(c:string,x:number,y:number,w:number,h:number)=>{p.fillStyle=c;p.fillRect(x,y,w,h)}
   rect(['#eac99b','#d3905b','#ffddaa','#e2a76e'][k],0,0,512,768)
   for(let i=0;i<5000;i++)rect(r()<.5?'#57240208':'#fff4c008',r()*512,r()*768,r()*33,r()*20)
   for(const x of [0,487])for(let i=0;i<24;i++){
     rect('#9e7b5b88',x,i*32,26,31)
     rect('#ffefc880',x,i*32,26,2)
   }
   for(let j=0;j<4;j++){
     const y=j*192+34
     rect('#73503288',0,y-34,512,10);rect('#ffe4b9',0,y-34,512,3)
     for(const x of [66,222,378]){
       rect('#7e563d',x-8,y-6,84,124);rect('#f2d5a9',x-6,y-5,80,120)
       rect('#2b2924',x,y,68,108)
       for(let a=0;a<2;a++)for(let b=0;b<3;b++)
         rect(r()<.17?'#9b7955':'#47413b',x+3+a*32,y+4+b*34,29,30)
       const open=r()<.67
       for(const side of [-1,1]){
         const l=x+34+side*(open?52:17)-16
         rect('#36312688',l+5,y+5,33,111);rect(k%2?'#743e26':'#38483c',l,y,32,108)
         for(let n=0;n<15;n++)rect('#efdda72e',l+3,y+6+n*7,26,2)
       }
       rect('#57382380',x-8,y+119,99,10);rect('#a37c58',x-12,y+108,92,12);rect('#f7deb0',x-12,y+108,92,4)
       if(r()<.25)for(let n=0;n<48;n++)rect(r()<.2?'#b52e25':'#445228',x+r()*67,y+93+r()*14,8,7)
     }
   }
   const shade=p.createLinearGradient(0,0,0,768)
   shade.addColorStop(0,'#472d2099');shade.addColorStop(.05,'#51332100');shade.addColorStop(.6,'#51332112');shade.addColorStop(1,'#351c1488')
   p.fillStyle=shade;p.fillRect(0,0,512,768)
 },22)
}
export function sky(scene:T.Scene){
 const tex=paint(2048,1024,p=>{
   const r=random(19),g=p.createLinearGradient(0,120,0,552)
   for(const [v,c] of [[0,'#214993'],[.62,'#609ada'],[.82,'#a8c9ea'],[.94,'#ffdeaf'],[1,'#ffcf97']] as const)g.addColorStop(v,c)
   p.fillStyle=g;p.fillRect(0,0,2048,1024)
   for(let i=0;i<110;i++){
     const x=r()*2048,y=305+r()*167
     p.save();p.translate(x,y);p.scale(1,.1);p.rotate(r()*.35)
     const glow=p.createRadialGradient(0,0,0,0,0,100)
     glow.addColorStop(0,'#fff7dd88');glow.addColorStop(1,'#fff0c800')
     p.fillStyle=glow;p.fillRect(-100,-100,200,200);p.restore()
   }
   for(let i=0;i<3;i++){
     p.fillStyle=['#a2afbf','#888e99','#697671'][i]
     p.beginPath();p.moveTo(0,1024)
     for(let x=0;x<=2048;x++)p.lineTo(x,471+14*i+Math.sin(.034*x+i)*5+Math.sin(.014*x+3*i)*10+Math.sin(.081*x+i)*2+r()*2)
     p.lineTo(2048,1024);p.fill()
   }
   const haze=p.createLinearGradient(0,430,0,521)
   haze.addColorStop(0,'#f8e6cc00');haze.addColorStop(.48,'#ffe9c434')
   haze.addColorStop(.89,'#d7c6a9c2');haze.addColorStop(1,'#c8bcac')
   p.fillStyle=haze;p.fillRect(0,430,2048,594)
 },4)
 const dome=new T.Mesh(new T.SphereGeometry(290,64,32),new T.MeshBasicMaterial({map:tex,side:T.BackSide,depthWrite:false,fog:false}))
 dome.renderOrder=-5
 scene.add(dome)
 return dome
}

// Polychrome inlay on the lower walls of the octagonal drum.
export function marble(){
 return paint(512,768,p=>{
   p.fillStyle='#ffefd6';p.fillRect(0,0,512,768)
   for(const [w,c] of [[11,'#385548'],[6,'#fffae5'],[2,'#aa6549']] as const){
     p.lineWidth=w;p.strokeStyle=c
     for(const x of [32,254])p.strokeRect(x,64,222,652)
     for(const x of [60,196,282,418])p.strokeRect(x,90,30,601)
     for(const y of [22,44,734,746])p.strokeRect(0,y,512,2)
     for(const x of [142,364]){
       for(const y of [175,569,642]){
         p.beginPath();p.moveTo(x,y-38);p.lineTo(x+32,y);p.lineTo(x,y+38);p.lineTo(x-32,y);p.closePath()
         p.stroke()
       }
       p.beginPath();p.moveTo(x-42,510);p.lineTo(x-42,305);p.quadraticCurveTo(x-42,268,x,227)
       p.quadraticCurveTo(x+42,268,x+42,305);p.lineTo(x+42,510);p.closePath()
       p.fillStyle='#322b2d';p.fill();p.stroke()
       p.fillStyle='#c59564';p.fillRect(x-2,271,4,236);p.fillRect(x-42,317,84,5)
     }
   }
 },21)
}

// A panel is two metres long. Join the course boundaries exactly and vary
// the dressed stones along each row, keeping the joints narrow in portrait.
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
