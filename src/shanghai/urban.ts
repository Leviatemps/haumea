import {crossingPaint} from './crosswalk'
import {sunlit} from './daylight'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {flat,matte,glow,Parts,quad} from './geometry'
import {paint,random} from './materials'
import {crossings as junctions,crossingPhase,walkSignal} from './avenue'

const shell=new RoundedBoxGeometry(1,1,1,1,.092)
const lens=new T.CircleGeometry(.5,20)
const hood=new T.CylinderGeometry(.5,.5,1,12,1,true,Math.PI*.43,Math.PI*1.14)
const black=0x20262b,graphite=0x35434a,steel=0x8c9798
const visor=new T.MeshLambertMaterial({side:T.DoubleSide})
const disk=new T.CircleGeometry(.5,32)
const centre=new T.PlaneGeometry(1,1,8,6)
const road=new T.PlaneGeometry(1,1,33,6)
const uv=road.attributes.uv
for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*8.25,uv.getY(i)*1.5)
const drawings=Array.from({length:10},(_,i)=>quad((i+.009)/10,(i+.991)/10))
function inks(){
 return new T.MeshBasicMaterial({map:paint(2560,256,p=>{
   for(let i=0;i<10;i++){
     p.save();p.translate(i*256,0)
     p.fillStyle=['#12191d','#111a1b','#25547e','#494d51','#075790','#137969','#065798','#e0ae53','#116460','#0f7093'][i];p.fillRect(0,0,256,256)
     p.textAlign='center'
     p.fillStyle=p.strokeStyle='#fff9e6';p.lineWidth=7
     if(i<2){
       const c=i?'#3affac':'#ff4139'
       p.strokeStyle=p.fillStyle=c;p.lineWidth=19;p.lineCap='round';p.lineJoin='round'
       p.shadowColor=c;p.shadowBlur=9;p.beginPath();p.arc(i?144:128,45,21,0,7);p.fill()
       const draw=(...a:number[])=>{p.beginPath();for(let j=0;j<a.length;j+=2)p.lineTo(a[j],a[j+1]);p.stroke()}
       if(i){
         draw(130,87,111,144,157,174,166,224);draw(111,144,94,189,57,216)
         draw(65,147,82,108,130,87,154,125,190,144)
       }else{
         draw(128,87,128,146);draw(91,151,91,92,165,92,165,151)
         draw(108,221,108,146,148,146,148,221)
       }
     }else if(i<4){
       p.font='bold 106px sans-serif';p.fillText(i===2?'♻':'▥',128,118)
       p.font='bold 43px sans-serif';p.fillText(i===2?'可回收物':'干垃圾',128,181)
       p.font='bold 25px Arial';p.fillText(i===2?'RECYCLABLE':'RESIDUAL',128,219)
     }else if(i!==7){
       const road=i<7?i-4:i-5
       p.strokeRect(4,5,248,246)
       p.font='bold 104px sans-serif';p.fillText(['河南中路','九江路','四川中路','福州路','广东路'][road],128,133,227)
       p.font='bold 42px Arial';p.fillText(['HENAN RD (M)','JIUJIANG RD','SICHUAN RD (M)','FUZHOU RD','GUANGDONG RD'][road],128,212,226)
     }else{
       for(let j=0;j<8;j++)for(let k=0;k<8;k++){
         p.fillStyle='#956828';p.beginPath();p.arc(j*32+16,k*32+18,10,0,7);p.fill()
         p.fillStyle='#ffcf79';p.beginPath();p.arc(j*32+16,k*32+14,9,0,7);p.fill()
       }
     }
     p.restore()
   }
 })})
}
let labels:T.MeshBasicMaterial
export function streetscape(){
 labels=inks()
 const r=random(335)
 const asphalt=paint(512,512,p=>{
   const a=p.createImageData(512,512)
   for(let j=0;j<a.data.length;j+=4){
     const n=77+32*(r()+r()-1)
     a.data.set([n,n+2,n+6,255],j)
   }
   p.putImageData(a,0,0)
   for(let j=0;j<28;j++){
     const x=r()*512,y=r()*512,g=p.createRadialGradient(x,y,0,x,y,73)
     g.addColorStop(0,'#1d222637');g.addColorStop(1,'#1d222600')
     p.fillStyle=g;p.fillRect(x-73,y-73,146,146)
   }
 })
 const surface=sunlit(new T.MeshPhongMaterial({map:asphalt,bumpMap:asphalt,bumpScale:.085,shininess:12,specular:0x33373d}),'street')
 const crossings=junctions.map((_,i)=>sunlit(new T.MeshPhongMaterial({
   map:crossingPaint(asphalt,i),shininess:12,specular:0x33373d
 }),'street'))
 return (p:Parts,index:number)=>{
   p.put(centre,crossings[index],0xffffff,0,0,0,16,12,1,-Math.PI/2)
   for(const k of [-1,1]){
     p.put(road,surface,0xffffff,k*41,0,0,66,12,1,-Math.PI/2)
     // The double centreline and the kerb markings stop outside the zebra.
     for(const j of [-1,1]){
       p.box(0xd7d3c7,k*39,.004,j*5.63,68,.006,.11)
       p.box(0xe4ac4c,k*39,.004,j*.11,68,.006,.075)
       const x=k*4.49,z=j*6.79
       p.rod(graphite,x,2.38,z,.126,4.76,.126)
       for(const [y,w,h] of [[.06,.394,.12],[.36,.231,.57],[.69,.258,.06],[1.04,.151,.65],[4.77,.16,.07]])p.rod(steel,x,y,z,w,h,w)
       p.put(shell,matte,black,x,2.42,z,.427,.853,.244)
       for(const f of [-1,1]){
         for(const y of [2.236,2.604]){
           p.put(lens,glow,0x10191b,x,y,z+.124*f,.307,.307,1,0,f>0?Math.PI:0)
           p.put(hood,visor,black,x,y,z+.203*f,.335,.16,.335,Math.PI/2,0,Math.PI)
         }
       }
       // Traffic signal faces the lane of oncoming vehicles on the side street.
       if(k!==j){
         p.put(shell,matte,black,x,3.913,z,.375,1.31,.46)
         for(let n=0;n<3;n++){
           const y=4.326-n*.411
           p.rod(black,x-k*.195,y,z,.382,.109,.382,0,0,Math.PI/2)
           p.put(hood,visor,black,x-k*.349,y,z,.391,.229,.391,Math.PI/2,k*Math.PI/2,Math.PI)
         }
       }else{
         p.put(shell,matte,steel,x,3.61,z,2.215,.726,.124)
         p.put(drawings[index<3?4+index:5+index],labels,0xffffff,x,3.61,z-.067,2.17,.681,1)
       }
       for(let t=0;t<6;t++)p.put(drawings[7],labels,0xcabf9c,k*(t+.5)*.57,.013,j*6.39,.566,.568,1,-Math.PI/2)
       for(let t=0;t<7;t++)p.box(0xb4aca0,k*(4.97+t*1.2),.052,j*6.105,1.185,.104,.21)
       for(let t=0;t<4;t++){
         const u=k*(5.32+t*1.29)
         p.rod(graphite,u,.383,j*6.44,.115,.766,.115)
         p.rod(steel,u,.69,j*6.44,.117,.064,.117)
         p.ellipse(graphite,u,.772,j*6.44,.116,.068,.116)
       }
     }
     p.put(disk,matte,0x252928,k*4.56,.012,k*1.73,.723,.723,1,-Math.PI/2)
     p.put(disk,matte,0x545353,k*4.56,.015,k*1.73,.625,.625,1,-Math.PI/2)
     for(let j=-2;j<=2;j++)p.box(black,k*4.56+j*.082,.017,k*1.73,.018,.006,.37)
   }
 }
}
export function lights(p:Parts,delta:number,blocked:number){
 const phase=crossingPhase(delta)
 for(const k of [-1,1])for(const j of [-1,1]){
   const x=k*4.49,z=j*6.79,walk=walkSignal(delta,k,blocked)
   for(const f of [-1,1])p.put(drawings[Number(walk)],labels,0xffffff,x,walk?2.236:2.604,z+f*.132,.296,.296,1,0,f>0?Math.PI:0)
   if(k!==j)for(let n=0;n<3;n++){
     const lit=n===(phase==='stop'?2:phase==='walk'?0:1)
     p.put(lens,glow,lit?[0xff3424,0xffbb29,0x31ff9e][n]:0x1b2628,x-k*.254,4.326-n*.411,z,.309,.309,1,0,-k*Math.PI/2)
   }
 }
}
export function sortingBin(p:Parts,x:number,z:number){
 p.put(shell,matte,graphite,x,.078,z,.963,.156,.52)
 for(const k of [-1,1]){
   const u=x+k*.236
   p.put(shell,matte,steel,u,.494,z,.462,.814,.474)
   p.put(shell,matte,graphite,u,.791,z,.451,.246,.479)
   p.put(shell,matte,0x0d1114,u,.79,z-.24,.363,.133,.029)
   p.put(drawings[k<0?2:3],labels,0xffffff,u,.455,z-.24,.281,.296,1)
   p.rod(black,x+k*.448,.915,z,.039,.334,.039)
 }
 p.put(shell,matte,graphite,x,1.053,z,1.055,.084,.625)
}
