import * as T from 'three'

export function random(seed:number){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
export function paint(w:number,h:number,draw:(p:CanvasRenderingContext2D)=>void){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 draw(c.getContext('2d')!)
 const t=new T.CanvasTexture(c)
 t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
 return t
}
export function pavement(){
 const r=random(321)
 return paint(1024,1024,p=>{
   p.fillStyle='#504c47';p.fillRect(0,0,1024,1024)
   for(let j=0;j<16;j++)for(let i=-1;i<8;i++){
     const x=128*i+(j%2)*64,y=64*j,u=150+r()*24
     p.fillStyle='rgb('+u+','+(u-4)+','+(u-9)+')'
     p.fillRect(x+1,y+1,126.6,62.7)
     p.fillStyle='#fff9e355';p.fillRect(x+1,y+1,125,1.1);p.fillRect(x+1,y+1,1,62)
   }
   const img=p.getImageData(0,0,1024,1024)
   for(let i=0;i<img.data.length;i+=4){
     const d=(r()+r()-1)*31
     for(let k=0;k<3;k++)img.data[i+k]+=d
   }
   p.putImageData(img,0,0)
   for(let j=0;j<1800;j++){
     const x=r()*1024,y=r()*1024,w=r()*55+2
     const g=p.createRadialGradient(x,y,0,x,y,w)
     g.addColorStop(0,r()>.6?'#fff4d818':'#362e2314');g.addColorStop(1,'#65533700')
     p.fillStyle=g;p.fillRect(x-w,y-w,2*w,2*w)
   }
 })
}
export function glass(skyline:HTMLImageElement){
 const r=random(611)
 return paint(512,1024,p=>{
   const g=p.createLinearGradient(0,0,0,1024)
   g.addColorStop(0,'#89b2cd');g.addColorStop(.46,'#bbcfd4');g.addColorStop(.69,'#547189');g.addColorStop(1,'#233c55')
   p.fillStyle=g;p.fillRect(0,0,512,1024)
   p.save()
   p.globalAlpha=.46
   p.translate(512,0);p.scale(-1,1)
   p.drawImage(skyline,-720,-25,1920,970)
   p.restore()
   for(let x=0;x<512;x+=32){
     const floor=240+r()*560
     p.fillStyle='#2c455d50';p.fillRect(x,floor,32,1024-floor)
     for(let y=0;y<1024;y+=64){
       p.fillStyle=r()<.089?'#ffcd8254':r()<.32?'#18335346':'#d0efef13';p.fillRect(x+2,y,30,61)
       p.fillStyle='#17263388';p.fillRect(x,y,2,64);p.fillRect(x,y+54,32,10)
       p.fillStyle='#def1ff88';p.fillRect(x+2,y,1,54);p.fillRect(x,y+62,32,2)
     }
   }
 })
}
export function signs(){
 return paint(1024,512,p=>{
   const signs=['上海','百货','食品','茶馆','书店','和平','珠宝','商场']
   signs.forEach((s,i)=>{
     const x=i*128
     p.fillStyle=['#a9231b','#fcdfaa','#c41d15','#124945','#122a3a','#f7e3bc','#951f26','#d65518'][i]
     p.fillRect(x,0,128,512);p.strokeStyle=p.fillStyle=i===1||i===5?'#b5271a':'#ffe6b4'
     p.lineWidth=4;p.strokeRect(x+9,9,110,494)
     p.textAlign='center';p.font='bold 92px "Noto Serif CJK SC",serif'
     p.fillText(s[0],x+64,212);p.fillText(s[1],x+64,350)
     for(const y of [63,449]){p.beginPath();p.arc(x+64,y,18,0,Math.PI*2);p.stroke()}
   })
 })
}
export function disc(){
 return paint(128,128,p=>{
   const g=p.createRadialGradient(64,64,0,64,64,64)
   g.addColorStop(0,'#ffec92');g.addColorStop(.54,'#ff9716');g.addColorStop(.65,'#fe6a10');g.addColorStop(.7,'#fff2b0');g.addColorStop(.76,'#ffc635');g.addColorStop(.79,'#ff95098f');g.addColorStop(1,'#ff950900')
   p.fillStyle=g;p.fillRect(0,0,128,128);p.translate(64,64);p.rotate(Math.PI/4)
   p.fillStyle='#fffbd6';p.fillRect(-15,-15,30,30)
 })
}
export function shade(){
 return paint(128,128,p=>{
   const g=p.createRadialGradient(64,64,4,64,64,64)
   g.addColorStop(0,'#1b1110df');g.addColorStop(.53,'#22141777');g.addColorStop(1,'#25111300')
   p.fillStyle=g;p.fillRect(0,0,128,128)
 })
}
