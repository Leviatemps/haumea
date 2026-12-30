import {windowState,hingedBay} from './windows'
import * as T from 'three'
import {paint,random} from './paint'

// All elevations use the same coordinates as the plaster maps. Inset the
// first two storeys on the approach and street sides. Keep the same UVs
// on the flat distant mesh so the panes and shutters never change places.
export function palazzo(){
 const pos:number[]=[],uv:number[]=[],indices:number[]=[]
 for(let i=0;i<4;i++){
   const a=i*Math.PI/2,c=Math.cos(a),s=Math.sin(a)
   const vertex=(x:number,y:number,d:number,u=x,v=y)=>{
     const l=x/512-.5
     pos.push(l*c+(.5+d)*s,.5-y/768,-l*s+(.5+d)*c)
     uv.push(u/512,1-v/768)
   }
   function quad(points:number[][]){
     const n=pos.length/3
     for(const [x,y,z,u,v] of points)vertex(x,y,z,u,v)
     indices.push(n,n+1,n+2,n,n+2,n+3)
   }
   const rect=(x:number,y:number,w:number,h:number,z=0)=>
     quad([[x,y,z],[x,y+h,z],[x+w,y+h,z],[x+w,y,z]])
   if(i!==0&&i!==1){rect(0,0,512,768);continue}
   let top=0
   for(const y of [34,226]){
     rect(0,top,512,y-top)
     let left=0
     for(const x of [66,222,378]){
       rect(left,y,x-left,108)
       const a=x+68,b=y+108,z=-.034
       rect(x,y,68,108,z)
       // Bevels sample a narrow strip of the stone window surround.
       quad([[x,y,0],[x,b,0],[x,b,z,x-6,b],[x,y,z,x-6,y]])
       quad([[a,y,z,a+6,y],[a,b,z,a+6,b],[a,b,0],[a,y,0]])
       quad([[x,y,0],[x,y,z,x,y-4],[a,y,z,a,y-4],[a,y,0]])
       quad([[x,b,z,x,b+6],[x,b,0],[a,b,0],[a,b,z,a,b+6]])
       left=a
     }
     rect(left,y,512-left,108)
     top=y+108
   }
   rect(0,top,512,768-top)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices);geo.computeVertexNormals()
 return geo
}

export function ironwork(){
 return paint(512,128,p=>{
   const rust=p.createLinearGradient(0,0,0,128)
   for(const [u,c] of [[0,'#84604b'],[.11,'#231d19'],[.7,'#40291e'],[.88,'#915439'],[1,'#36261e']] as const)rust.addColorStop(u,c)
   p.strokeStyle=rust;p.lineWidth=5
   for(const y of [6,17,110,122])p.strokeRect(0,y,512,1)
   for(let x=0;x<512;x+=64){
     p.fillStyle=rust;p.fillRect(x,0,5,128)
     for(const sign of [-1,1]){
       p.save();p.translate(x+34,64);p.scale(sign,1)
       p.beginPath();p.moveTo(0,48);p.bezierCurveTo(-2,20,25,11,21,-24)
       p.bezierCurveTo(18,-51,-7,-37,4,-21);p.stroke()
       p.restore()
     }
     p.fillStyle='#bc8c49';p.beginPath();p.arc(x+34,52,5,0,7);p.fill()
   }
 })
}

export function patina(p:CanvasRenderingContext2D,k:number){
 const r=random(403+k*67)
 const age=[.35,.93,.1,.61][k]
 for(let i=0;i<390;i++){
   const x=r()*512,y=r()*768,a=4+r()*36
   const g=p.createRadialGradient(x,y,0,x,y,a)
   g.addColorStop(0,r()<.5?'#5c322013':'#fff7dd17');g.addColorStop(1,'#e1ba8600')
   p.fillStyle=g;p.fillRect(x-a,y-a,a*2,a*2)
 }
 for(let i=0;i<11*age;i++){
   const x=r()*512,y=r()*768
   p.strokeStyle='#64351f60';p.lineWidth=.85+r()
   p.beginPath();p.moveTo(x,y)
   for(let n=1;n<14;n++)p.lineTo(x+Math.sin(n*.6)*4+r()*5+n*(i%2?1:-1),y+n*3)
   p.stroke()
 }
 // Patches of worn limewash exposing staggered bricks.
 // Concentrate failures by a corner or under a sill, where runoff
 // catches the edge of a previous repair.
 for(let i=0;i<Math.floor(5*age);i++){
   p.save()
   const corner=r()<.5
   const x=corner?(r()<.5?38:474):[73,225,373][Math.floor(r()*3)]
   const y=corner?490+r()*256:158+192*Math.floor(r()*4)
   const w=16+r()*39,h=corner?24+r()*42:8+r()*18
   const lean=r()-.5
   p.beginPath()
   for(let n=0;n<40;n++){
     const a=n*Math.PI/20,d=.58+r()*.46+.15*Math.sin(5*a+i)
     const v=h*d*Math.sin(a)
     p.lineTo(x+w*d*Math.cos(a)+v*lean,y+v)
   }
   p.closePath();p.strokeStyle='#ffe2a969';p.lineWidth=2.7;p.stroke()
   p.strokeStyle='#64463382';p.lineWidth=1.5;p.stroke();p.clip()
   if(i%3===2){
     p.fillStyle='#efd4aa94';p.fillRect(x-78,y-50,156,100)
     for(let q=0;q<15;q++){
       p.fillStyle='#9164462a';p.fillRect(x-58+r()*88,y+r()*60-30,47,1+r()*3)
     }
     p.restore();continue
   }
   p.fillStyle='#87684e';p.fillRect(x-78,y-50,156,100)
   for(let j=-2;j<12;j++)for(let q=-4;q<=3;q++){
     const u=x+q*24+(j%2)*12,v=y-50+10*j
     p.fillStyle=['#a75839','#b16747','#a94e31','#ca8051'][Math.floor(r()*4)]
     p.fillRect(u,v,22,8)
     p.fillStyle='#ffcb8796';p.fillRect(u,v,21,1)
     p.fillStyle='#4d271b90';p.fillRect(u,v+7,22,1.3)
   }
   p.restore()
 }
 // Long stepped cracks reveal the brick courses under the lime.
 for(let j=0;j<Math.floor(3*age);j++){
   let x=25+r()*442,y=10+r()*645
   const dir=r()>.5?1:-1
   p.beginPath();p.moveTo(x,y)
   for(let i=0;i<11;i++){
     y+=6+r()*8;x+=r()*5-2
     p.lineTo(x,y)
     x+=dir*(r()-.21)*22;p.lineTo(x,y+r()*3)
     if(i===4){p.lineTo(x-dir*6,y+14);p.lineTo(x-dir*23,y+17);p.moveTo(x,y)}
   }
   p.strokeStyle='#ffd59862';p.lineWidth=3.6;p.stroke()
   p.strokeStyle='#482a1d9a';p.lineWidth=1.6;p.stroke()
 }
 // Rain streaks begin at the sill corners. Rising damp and salt
 // deposits collect at the foot of the wall, especially on old ochre.
 for(let x=0;x<512;x+=2){
   const h=(29+8*Math.cos(x*.033+k)+7*Math.sin(x*.087)+14*r())*age
   p.fillStyle='#50432430';p.fillRect(x,768-h,2,h)
   p.fillStyle='#f1d8a947';p.fillRect(x,768-h-r()*8,2,r()*8)
 }
 for(let y=0;y<768;y+=192){
   for(const x of [57,143,213,299,369,455]){
     if(r()>.55*age)continue
     const fade=p.createLinearGradient(0,y+147,0,y+193)
     fade.addColorStop(0,'#513b295d');fade.addColorStop(1,'#67452000')
     p.fillStyle=fade
     for(let j=-9;j<=9;j+=2)p.fillRect(x+j,y+147,2,7+42*r()*(1-Math.abs(j)*.08))
   }
   for(let i=0;i<125;i++){
     p.fillStyle='#4b2e2214';p.fillRect(r()*512,y,2+r()*13,64*r()**3)
   }
 }
}
export function facade(k:number){
 const r=random(68+k),flaking=random(471+k*93)
 return paint(512,768,p=>{
   const rect=(c:string,x:number,y:number,w:number,h:number)=>{p.fillStyle=c;p.fillRect(x,y,w,h)}
   rect(['#eac99b','#d3905b','#ffddaa','#e2a76e'][k],0,0,512,768)
   for(let i=0;i<5000;i++)rect(r()<.5?'#57240208':'#fff4c008',r()*512,r()*768,r()*33,r()*20)
   patina(p,k)
   const edge=p.createLinearGradient(0,0,512,0)
   edge.addColorStop(0,'#3b1c1847');edge.addColorStop(.14,'#48292000')
   edge.addColorStop(.92,'#34161c00');edge.addColorStop(1,'#37171d3a')
   p.fillStyle=edge;p.fillRect(0,0,512,768)
   for(const x of [0,487])for(let i=0;i<24;i++){
     rect('#9e7b5b88',x,i*32,26,31)
     rect('#ffefc880',x,i*32,26,2)
   }
   for(let j=0;j<4;j++){
     const y=j*192+34
     rect('#73503288',0,y-34,512,10);rect('#ffe4b9',0,y-34,512,3)
     for(const [col,x] of [66,222,378].entries()){
       const state=windowState(k,j,col)
       rect('#462e2699',x-11,y-11,99,15)
       rect('#fff0c7',x-15,y-16,98,6)
       rect('#916750',x-10,y-10,88,124);rect('#edd0a4',x-6,y-6,80,120)
       const glow=p.createLinearGradient(x,y,x+62,y+100)
       glow.addColorStop(0,'#1c1c24');glow.addColorStop(.59,'#453329');glow.addColorStop(1,r()<.4?'#d08d54':'#715444')
       p.fillStyle=glow;p.fillRect(x,y,68,108)
       rect('#261c1b',x+5,y+76,60,8)
       rect('#19191b',x+46,y+56,9,20)
       if(state==='O'||r()<.73)for(const d of [-1,1]){
         p.save();p.translate(x+(d===1?0:68),y);p.scale(d,1)
         if(state==='O')p.scale(.62,1)
         for(let m=0;m<4;m++){
           p.fillStyle=['#a9704c','#d2a179','#754231','#be8966'][m]
           p.beginPath();p.moveTo(0,0);p.lineTo(27-m*5,0)
           p.quadraticCurveTo(19-m*4,32,8-m,68);p.lineTo(18-m*4,104);p.lineTo(0,104);p.fill()
         }
         p.restore()
       }
       if(state!=='O'){
         rect('#32211c',x+32,y,4,108);rect('#241f1b',x,y+34,68,4)
         rect('#ebc696',x+32,y,1,108)
       }else{
         rect('#180e0c88',x,y,68,8)
         rect('#100e1166',x,y,68,24)
       }
       if(col!==hingedBay(k,j))for(const side of [-1,1]){
         const open=state==='O'||state==='A'&&side===(j%2?1:-1)
         const l=x+34+side*(open?54:17)-16
         p.save()
         if(open&&k!==2){
           p.translate(l+16,y+13);p.rotate((flaking()-.5)*.084);p.translate(-l-16,-y-13)
         }
         rect('#20151466',l+5,y+5,33,111)
         rect(['#294338','#792f23','#416050','#663b28'][k],l,y,32,108)
         for(let n=0;n<16;n++){
           rect('#120f1266',l+3,y+6+n*6,26,2)
           rect('#efdda74a',l+3,y+8+n*6,26,1)
         }
         for(let j=0;j<(k===2?4:k===0?15:31);j++){
           p.fillStyle=flaking()<.53?'#dfa46458':'#4e251c67'
           const u=flaking(),v=flaking()
           p.fillRect(l+1+u*26,y+97*(1-v**2),1+flaking()*4,1+flaking()*7)
         }
         for(const yy of [9,92]){
           rect('#292122',l+1,y+yy,30,4)
           rect('#b08a54',l+(side===1?4:26),y+yy+1,2,2)
         }
         rect('#efd1a244',l,y,2,108);rect('#1a141280',l+30,y,2,108);p.restore()
       }
       rect('#57382380',x-8,y+119,99,10);rect('#a37c58',x-12,y+108,92,12);rect('#f7deb0',x-12,y+108,92,4)
       if(state==='A'&&r()<.55)for(let n=0;n<48;n++)rect(r()<.2?'#b52e25':'#445228',x+r()*67,y+93+r()*14,8,7)
     }
   }
   const shade=p.createLinearGradient(0,0,0,768)
   shade.addColorStop(0,'#472d2099');shade.addColorStop(.05,'#51332100');shade.addColorStop(.6,'#51332112');shade.addColorStop(1,'#351c1488')
   p.fillStyle=shade;p.fillRect(0,0,512,768)
 },22)
}

// A shared atlas lets all four finishes in a block go through one draw.
// The narrow inset keeps neighbouring plaster colours out of the window UVs.
export function plasterMaterial(){
 const map=paint(1024,1536,p=>{
   for(let i=0;i<4;i++){
     const tile=facade(i)
     p.drawImage(tile.image,(i%2)*512,(i>>1)*768)
     tile.dispose()
   }
 })
 const mat=new T.MeshLambertMaterial({map})
 mat.onBeforeCompile=shader=>{
   shader.vertexShader='attribute vec2 wallOffset;\n'+shader.vertexShader.replace(
     '#include <uv_vertex>',
     '#include <uv_vertex>\n vMapUv = clamp(vMapUv, vec2(0.003), vec2(0.997)) * 0.5 + wallOffset;'
   )
 }
 return mat
}
