import * as T from 'three'
import {Parts,cube,flat,glow,matte,quad} from './geometry'
import {paint,random} from './materials'

// Ground floors, cornices and window bays follow the proportions in the
// existing heritage atlas. Bake the light falloff into the masonry once.
export function bundFronts(heritage:T.Texture,pool:T.Material){
 const rand=random(1963)
 const map=paint(1774,887,c=>{
   c.drawImage(heritage.image,0,0,1774,887)
   c.globalCompositeOperation='multiply'
   const light=c.createLinearGradient(0,0,0,887)
   light.addColorStop(0,'#efbc84');light.addColorStop(.21,'#856d6a')
   light.addColorStop(.55,'#625469');light.addColorStop(.69,'#e7b77d')
   light.addColorStop(.82,'#a4949a');light.addColorStop(1,'#686075')
   c.fillStyle=light;c.fillRect(0,0,1774,887)
   c.globalCompositeOperation='screen'
   for(let i=0;i<4;i++){
     c.save();c.translate(i*443.5,0)
     for(const x of [51,222,391]){
       const spill=c.createRadialGradient(x,735,0,x,735,144)
       spill.addColorStop(0,'#ffb35a50');spill.addColorStop(1,'#fa831100')
       c.fillStyle=spill;c.fillRect(0,541,443.5,345)
     }
     for(const y of [195,419])for(const x of [97,222,351]){
       if(rand()>.55)continue
       const wash=c.createRadialGradient(x,y,0,x,y,69)
       wash.addColorStop(0,'#ffa94e61');wash.addColorStop(1,'#fa984100')
       c.fillStyle=wash;c.fillRect(x-69,y-69,138,138)
     }
     c.restore()
   }
 })
 const facade=new T.MeshBasicMaterial({map})
 const faces=Array.from({length:4},(_,i)=>quad((i+.002)/4,(i+.998)/4))
 const ivory=0xffd69a,iron=0x232433,gilt=0xba854b
 const labels=['华亭酒店','江岸咖啡','浦江画廊','和平书局','外滩茶社','江畔餐厅']
 const signs=labels.map((_,i)=>quad((i+.005)/labels.length,(i+.995)/labels.length))
 const enamel=new T.MeshBasicMaterial({map:paint(3072,112,c=>{
   for(const [i,name] of labels.entries()){
     c.save();c.translate(i*512,0)
     c.fillStyle=i%2?'#153738':'#491a21';c.fillRect(0,0,512,112)
     c.strokeStyle='#e7ae56';c.lineWidth=2;c.strokeRect(7,7,498,98)
     c.shadowBlur=6;c.shadowColor='#ff8a28';c.fillStyle='#ffdf95'
     c.font='bold 72px "Noto Sans CJK SC",sans-serif';c.textAlign='center'
     c.fillText(name.split('').join(' '),256,81,462)
     c.restore()
   }
 })})
 const clock=new T.MeshBasicMaterial({map:paint(256,256,c=>{
   c.translate(128,128)
   c.fillStyle='#ffe3ac';c.beginPath();c.arc(0,0,126,0,7);c.fill()
   c.fillStyle='#292130'
   for(let i=0;i<60;i++){
     c.fillRect(-2,-118,i%5===0?7:3,i%5===0?24:9);c.rotate(Math.PI/30)
   }
   c.rotate(-1.48);c.fillRect(-6,-64,12,74);c.rotate(2.42);c.fillRect(-4,-91,8,105)
 }),transparent:true,alphaTest:.5})
 const dial=new T.CircleGeometry(.5,40)
 const portico=new T.CylinderGeometry(.405,.5,1,12)
 const roof=new T.CylinderGeometry(.17,.79,1,4,1,false,Math.PI/4)
 const pattern=[1,0,2,2,3,1,0,3,2,2,1,3,0,2,3,1,0,2,2,3,0,1,2,3]
 return (p:Parts,s:number,k:number)=>{
   const n=(s-4820)/10,i=pattern[(n+(k>0?9:0))%pattern.length]
   const a=-k*Math.PI/2,stone=i>=2?0xd4b68e:0x90614b
   const hotel=i===2,arcade=i===3
   const h=[14.2,13.3,16.3,15.2][i]
   const x=k*7.26,depth=10.84
   p.box(0x503b3c,k*12.39,h*.5,0,10.03,h,10.49)
   p.put(faces[i],facade,0xffffff,x,h*.5+.09,0,depth,h,1,0,a)
   for(const y of [h*.335,h-.12,h+.32]){
     p.box(stone,k*7.14,y,0,.91,.29,10.24)
     p.put(cube,glow,0xc3894e,k*6.67,y-.14,0,.061,.041,10.21)
   }
   for(const z of [-4.91,4.91]){
     p.box(stone,k*7.11,h*.5,z,.43,h,.33)
     p.box(iron,k*6.89,h*.47,z*.94,.088,h*.94,.08)
     p.put(flat,pool,0xe3934b,k*6.86,h*.39,z,2.77,h*.43,1,0,a)
   }
   if(hotel){
     // Recessed entrance behind freestanding stone piers.
     for(const z of [-4.46,-2.14,2.14,4.46]){
       p.put(portico,matte,0xecd4aa,k*6.64,2.73,z,.53,5.12,.53)
       for(const y of [.29,.61,4.98,5.28])p.box(stone,k*6.64,y,z,.71,.25,.71)
       p.put(cube,glow,ivory,k*6.28,4.91,z,.045,.089,.51)
       p.put(flat,pool,0xb87336,k*6.24,4.91,z,1.52,3.98,1,0,a)
     }
     p.box(stone,k*6.75,5.18,0,1.84,.49,10.03)
   }else if(arcade){
     for(const z of [-3.09,3.09]){
       p.box(iron,k*6.97,7.15,z,.55,.18,2.65)
       for(let j=-5;j<=5;j++)p.box(gilt,k*6.69,7.62,z+j*.24,.039,.93,.039)
       p.box(iron,k*6.68,8.07,z,.081,.084,2.61)
     }
   }else{
     const fabric=i===0?0x205651:0x922934
     p.box(fabric,k*6.43,3.58,0,1.82,.14,8.6,0,0,k*.29)
     p.box(fabric,k*5.57,3.18,0,.097,.38,8.62)
     for(let j=-5;j<=5;j++)p.box(0xd9ae72,k*5.51,3.18,j*.81,.029,.38,.084)
   }
   if(n%3!==0||k>0){
     const idx=(n+(k>0?1:0))%6,y=hotel?3.97:arcade?3.64:4.24
     p.box(iron,k*6.27,y,0,2.27,.15,4.39)
     p.box(gilt,k*5.19,y+.39,0,.12,.88,4.27)
     p.put(signs[idx],enamel,0xffffff,k*5.11,y+.41,0,4.2,.82,1,0,a)
     for(const z of [-1.76,1.76])p.box(iron,k*6.13,y+.69,z,2.54,.069,.069,0,0,k*.39)
     p.put(flat,pool,0xef9949,k*5.42,.133,0,4.74,6.43,1,-Math.PI/2)
   }
   for(const z of hotel?[-3.61,3.61]:[-3.95,3.95]){
     p.box(iron,k*6.84,2.74,z,.71,.12,.13)
     p.box(iron,k*6.44,2.45,z,.34,.66,.36)
     for(const side of [-1,1])p.box(iron,k*6.23,2.46,z+side*.154,.044,.52,.039)
     p.box(gilt,k*6.44,2.16,z,.418,.051,.42)
     p.box(gilt,k*6.44,2.72,z,.418,.056,.42)
     p.put(cube,glow,ivory,k*6.44,2.46,z,.37,.45,.39)
     p.put(flat,pool,0xffac55,k*6.33,2.46,z-.21,1.82,1.96,1)
   }
   if((s===4960&&k<0)||(s===4860&&k>0)){
     // The clock projects across the sidewalk, visible from the bend.
     p.box(iron,k*6.09,6.74,-2.86,2.62,.147,.152)
     p.box(gilt,k*5.12,6.34,-2.86,.1,.79,.099)
     p.rod(gilt,k*5.12,5.92,-2.86,1.63,.32,1.63,Math.PI/2)
     p.put(dial,clock,0xffffff,k*5.12,5.92,-3.04,1.44,1.44,1)
     p.put(flat,pool,0xe3aa74,k*5.12,5.92,-3.09,2.9,2.9,1)
   }
   if((n+2)%5===0){
     p.box(stone,k*10.17,h+1.93,0,5.4,4.01,5.41)
     for(const j of [-1,0,1]){
       for(const front of [true,false]){
         const x=front?k*10.17+j*1.29:k*7.44,z=front?-2.73:j*1.29
         p.box(iron,x,h+1.87,z,front?.94:.14,2.34,front?.14:.94)
         p.put(cube,glow,0xb87e43,x+(front?0:-k*.09),h+1.92,z-(front?.09:0),front?.63:.043,1.79,front?.043:.63)
       }
     }
     p.box(stone,k*10.17,h+3.89,0,6.07,.26,6.07)
     p.put(roof,matte,0x36746d,k*10.17,h+6.32,0,5.46,4.82,5.46)
     p.rod(gilt,k*10.17,h+9.58,0,.11,2.13,.11)
     p.put(cube,glow,0xff6557,k*10.17,h+10.71,0,.21,.23,.21)
   }
 }
}
