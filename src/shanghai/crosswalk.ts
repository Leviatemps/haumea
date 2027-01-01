import type {Texture} from 'three'
import {paint,random} from './materials'

// Metres across the junction. The centre panel includes both the bitumen
// and its paint, so the two stay registered at oblique viewing angles.
const repairs=[
 [[-3.1,-3.6,2.4,1.3],[2.65,2.3,.76,3.8]],
 [[1.7,-2.8,4.7,1.76],[-1.95,1.2,1.45,2.1],[-3.1,4.4,3.34,.83]],
 [[-3.83,1.6,1.75,2.84]],
 [[2.7,.56,2,2.6],[-1.85,-3.3,1.76,1.3]],
 [[-.91,2.8,4.52,.88],[3.1,-2.61,1.6,3.8]]
]
export function crossingPaint(asphalt:Texture,index:number){
 const r=random(31973+index*61819)
 const width=[7.6,6.94,8.14,7.26,7.83][index],wear=[.66,1,.43,.84,.59][index]
 const scale=48
 return paint(16*scale,12*scale,p=>{
   for(let j=0;j<2;j++)for(let i=0;i<2;i++)
     p.drawImage(asphalt.image,i*8*scale,j*8*scale,8*scale,8*scale)
   p.translate(8*scale,6*scale)
   p.scale(scale,scale)
   for(const [x,y,w,h] of repairs[index]){
     p.save();p.translate(x,y);p.rotate((r()-.5)*.11)
     p.beginPath()
     for(const k of [1,-1]){
       for(let i=0;i<24;i++)p.lineTo(k*w*(i/24-.5),k*(-h/2+r()*.053))
       for(let i=0;i<16;i++)p.lineTo(k*(w/2-r()*.064),k*h*(i/16-.5))
     }
     p.closePath();p.strokeStyle='#16171c85';p.lineWidth=.043;p.stroke()
     p.fillStyle=r()<.7?'#24272f92':'#8c82764d';p.fill()
     for(let i=0;i<w*h*90;i++){
       p.fillStyle=r()<.5?'#bdb3a724':'#080a153e'
       p.fillRect((r()-.5)*w,(r()-.5)*h,.012+r()*.043,.024)
     }
     p.restore()
   }
   const tracks=[-4.1,-2.52,1.48,3.1].map(y=>y+r()*.57)
   // Punch chips through the emulsion before compositing it on the road.
   const layer=document.createElement('canvas')
   layer.width=p.canvas.width;layer.height=p.canvas.height
   const c=layer.getContext('2d')!
   c.setTransform(p.getTransform())
   for(let i=-6;i<=6;i++){
     const y=i*.86
     c.globalCompositeOperation='source-over'
     c.fillStyle='rgba(232,227,211,'+(.96-wear*(.04+r()*.16))+')'
     c.fillRect(-width/2,y-.2175,width,.435)
     c.globalCompositeOperation='destination-out'
     const worn=tracks.some(t=>Math.abs(t-y)<.46)
     for(let j=0;j<wear*(worn?460:138);j++){
       c.fillStyle='rgba(0,0,0,'+(.18+r()*.69)+')'
       c.fillRect((r()-.5)*width,y+(r()-.5)*.48,r()*(worn?.18:.084),.009+r()*.035)
     }
     for(const k of [-1,1])for(let j=0;j<95;j++)
       c.fillRect((r()-.5)*width,y+k*.215-.043*r(),.016+r()*.12,r()*.074)
   }
   p.drawImage(layer,-8,-6,16,12)
   for(const y of tracks){
     const x=r()*5-2.5
     const g=p.createLinearGradient(x-5,0,x+5,0)
     g.addColorStop(0,'#16171c00');g.addColorStop(.52,'#16171c38');g.addColorStop(1,'#16171c00')
     p.strokeStyle=g
     for(let j=0;j<10;j++){
       if(j===3||j===7||r()<.14)continue
       const t=y+j*.022
       p.lineWidth=.013+r()*.021;p.beginPath();p.moveTo(x-5,t+.15)
       p.quadraticCurveTo(x,t-.18,x+5,t);p.stroke()
     }
   }
 })
}
