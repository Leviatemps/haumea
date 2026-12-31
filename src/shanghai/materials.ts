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
     const x=128*i+(j%2)*64,y=64*j,u=151+r()*22,tone=r()*9
     p.fillStyle='rgb('+u+','+(u-3)+','+(u-6-tone)+')'
     p.fillRect(x+1,y+1,126.6,62.7)
     p.fillStyle='#fff9e355';p.fillRect(x+1,y+1,125,1.1);p.fillRect(x+1,y+1,1,62)
     p.fillStyle='#372f2440';p.fillRect(x+1,y+62,126,1.3);p.fillRect(x+126,y,1.3,64)
     for(let k=0;k<8;k++){
       p.fillStyle=r()<.5?'#695e5070':'#efe6cb50'
       p.fillRect(x+1+r()*122,y+(r()<.5?1:61),r()*5,.8+r()*1.7)
     }
   }
   const img=p.getImageData(0,0,1024,1024)
   for(let i=0;i<img.data.length;i+=4){
     const d=(r()+r()-1)*28+(r()<.048?(r()-.53)*108:0)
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

// Sealed concrete panels, inset anchors, aggregate and a darker expansion joint.
export function roofSlabs(){
 const r=random(1727)
 return paint(1024,1024,c=>{
   c.fillStyle='#41474c';c.fillRect(0,0,1024,1024)
   for(let x=0;x<1024;x+=128)for(let y=0;y<1024;y+=128){
     const n=145+Math.floor(r()*14),edge=c.createLinearGradient(x,y,x+128,y+128)
     edge.addColorStop(0,'rgb('+n+','+(n+4)+','+(n+6)+')')
     edge.addColorStop(1,'rgb('+(n-9)+','+(n-6)+','+(n-4)+')')
     c.fillStyle=edge;c.fillRect(x+1,y+1,126.8,126.8)
     c.fillStyle='#f0ecde99';c.fillRect(x+1,y+1,126,1.22);c.fillRect(x+1,y+1,1,126)
     c.fillStyle='#14233356';c.fillRect(x+126,y,1.4,128);c.fillRect(x,y+126,128,1.4)
     for(const dx of [7,121])for(const dy of [7,121]){
       c.fillStyle='#ece9dd';c.fillRect(x+dx-1.6,y+dy,3.2,2)
       c.fillStyle='#4b4d51';c.beginPath();c.arc(x+dx,y+dy,1.75,0,Math.PI*2);c.fill()
       c.fillStyle='#999895';c.fillRect(x+dx-1,y+dy-1,2,1.4)
     }
   }
   const img=c.getImageData(0,0,1024,1024)
   for(let i=0;i<img.data.length;i+=4){
     const d=(r()+r()-1)*21+(r()<.032?-26:0)
     for(let k=0;k<3;k++)img.data[i+k]+=d
   }
   c.putImageData(img,0,0)
   for(let j=0;j<620;j++){
     const x=r()*1024,y=r()*1024,w=r()*88+4
     const g=c.createRadialGradient(x,y,0,x,y,w)
     g.addColorStop(0,r()>.52?'#fff5d918':'#36312914');g.addColorStop(1,'#65533700')
     c.fillStyle=g;c.fillRect(x-w,y-w,2*w,2*w)
   }
 })
}
