import {paint,random} from './paint'

// The marble bands wrap around an octagon. Paint the tracery once per
// elevation so even the distant lancets retain their interior shadows.
const green='#294e47',ivory='#fff4db',coral='#cd8679',ink='#29262c'
type Brush=CanvasRenderingContext2D
function stone(p:Brush,w:number,h:number){
 const r=random(w+h)
 p.fillStyle='#efe1c9';p.fillRect(0,0,w,h)
 for(let y=0;y<h;y+=26)for(let x=-(y%52?36:0);x<w;x+=72){
   p.fillStyle=r()<.5?'#64423a10':'#ffffff44';p.fillRect(x,y,71,25)
   p.strokeStyle='#65443815';p.lineWidth=1;p.strokeRect(x,y,72,26)
   p.beginPath();p.moveTo(x,y+21)
   for(let j=0;j<12;j++)p.lineTo(x+j*6,y+19-j+r()*7)
   p.stroke()
 }
}
function frame(p:Brush,x:number,y:number,w:number,h:number,size=1){
 for(const [d,c] of [[11,green],[6,ivory],[3,coral]] as const){
   p.lineWidth=d*size;p.strokeStyle=c;p.strokeRect(x,y,w,h)
 }
}
function tracery(p:Brush,x:number,y:number,r:number){
 p.save();p.translate(x,y);p.scale(r/100,r/100)
 const disk=(rad:number,c:string)=>{
   p.beginPath();p.arc(0,0,rad,0,Math.PI*2);p.fillStyle=c;p.fill()
 }
 disk(100,green);disk(95,ivory);disk(91,coral);disk(84,green);disk(80,ivory);disk(73,ink)
 for(let i=0;i<16;i++){
   p.rotate(Math.PI/8)
   p.fillStyle=i%2?'#724533':'#36606b'
   p.beginPath();p.ellipse(0,46,9,25,0,0,7);p.fill()
   p.strokeStyle='#e3c39c';p.lineWidth=2.7;p.stroke()
   p.fillStyle=green;p.fillRect(-3,85,6,6)
   p.fillStyle=ivory;p.fillRect(-1,15,2,48)
 }
 disk(23,ivory);disk(18,coral);disk(12,green);disk(5,'#ffcb71')
 p.restore()
}
function lancet(p:Brush,x:number,y:number,w:number,h:number){
 p.save();p.translate(x,y)
 for(const [pad,c] of [[10,green],[7,ivory],[4,coral],[2,ivory],[0,ink]] as const){
   const b=w/2+pad
   p.fillStyle=c;p.beginPath();p.moveTo(-b,h+pad);p.lineTo(-b,w)
   p.quadraticCurveTo(-b,w*.35,0,-pad);p.quadraticCurveTo(b,w*.35,b,w)
   p.lineTo(b,h+pad);p.fill()
 }
 tracery(p,0,w*.64,w*.29)
 for(const a of [-1,1]){
   const u=a*w*.235
   p.fillStyle='#151924';p.strokeStyle='#efd4aa';p.lineWidth=w*.05
   p.beginPath();p.moveTo(u-w*.21,h);p.lineTo(u-w*.21,w*1.35)
   p.quadraticCurveTo(u-w*.21,w*1.11,u,w*.96);p.quadraticCurveTo(u+w*.21,w*1.11,u+w*.21,w*1.35)
   p.lineTo(u+w*.21,h);p.fill();p.stroke()
   p.fillStyle='#9faeb325';p.fillRect(u-w*.16,w*1.42,w*.09,h-w*1.42)
 }
 p.fillStyle='#3d222688';p.fillRect(-w*.68,h+7,w*1.5,12)
 p.fillStyle=ivory;p.fillRect(-w*.68,h+3,w*1.36,6)
 p.restore()
}
function border(p:Brush,y:number){
 for(let x=0;x<512;x+=32){
   p.fillStyle=green;p.fillRect(x,y,32,31)
   p.save();p.translate(x+16,y+16);p.rotate(Math.PI/4)
   p.fillStyle=ivory;p.fillRect(-10,-10,20,20)
   p.fillStyle=coral;p.fillRect(-6,-6,12,12);p.restore()
 }
}
export function cupolaPanel(){
 return paint(512,320,p=>{
   stone(p,512,320)
   for(const x of [22,386]){
     frame(p,x,26,104,260)
     p.fillStyle=coral;p.fillRect(x+12,38,80,236)
     frame(p,x+21,51,62,210,.77)
     for(const y of [83,157,231])tracery(p,x+52,y,25)
   }
   for(const x of [154,358])for(const y of [48,264])tracery(p,x,y,17)
   tracery(p,256,156,117)
   border(p,289)
 },17)
}
export function belfry(){
 return paint(512,2048,p=>{
   stone(p,512,2048)
   for(let i=0;i<5;i++){
     p.save();p.translate(0,i*409.6)
     border(p,16);border(p,372)
     for(const x of [12,449]){
       frame(p,x,56,51,305)
       p.fillStyle=coral;p.fillRect(x+10,68,31,280)
       for(let j=0;j<6;j++)tracery(p,x+25,88+j*46,15)
     }
     if(i===0)lancet(p,256,65,215,275+65)
     else if(i<4)for(const x of [167,345]){
       frame(p,x-77,62,154,284)
       lancet(p,x,90,106,228)
       tracery(p,x,322,24)
     }
     else for(const x of [144,256,368])for(const y of [139,283]){
       frame(p,x-51,y-69,102,138);tracery(p,x,y,44)
     }
     const g=p.createLinearGradient(0,0,0,95)
     g.addColorStop(0,'#2f1823b0');g.addColorStop(1,'#48252700')
     p.fillStyle=g;p.fillRect(0,0,512,95);p.restore()
   }
 },18)
}
export function chapel(){
 return paint(512,768,p=>{
   stone(p,512,768)
   border(p,16);border(p,717)
   for(const x of [138,374]){
     frame(p,x-112,59,224,646)
     for(const dx of [-91,91]){
       p.fillStyle=coral;p.fillRect(x+dx-10,74,20,614)
       frame(p,x+dx-10,74,20,614,.6)
     }
     tracery(p,x,156,65);lancet(p,x,248,112,274)
     frame(p,x-61,563,122,107);tracery(p,x,617,44)
   }
 },17)
}
