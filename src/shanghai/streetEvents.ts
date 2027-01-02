import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {at} from './avenue'
import {doorPose,ladder,reversing,smooth,type Hazard} from './course'
import {cube,flat,glow,matte,Parts} from './geometry'
import {paint} from './materials'
import {automobile,glazing} from './vehicles'

const dark=0x20323f,silver=0xc4d0d2,white=0xf5eddb,orange=0xeb661d,yellow=0xffbc2f
const panel=new RoundedBoxGeometry(1,1,1,1,.065)
function sign(title:string,english:string,background:string){
 return new T.MeshBasicMaterial({map:paint(512,128,c=>{
   c.fillStyle=background;c.fillRect(0,0,512,128)
   c.fillStyle='#fffbec';c.textAlign='center'
   c.font='bold 59px sans-serif';c.fillText(title,256,68)
   c.font='bold 29px sans-serif';c.fillText(english,256,111)
 })})
}
const metro=sign('地铁   2 号线','METRO    2    •    EXIT   3','#147354')
const freight=sign('同城配送','CITY EXPRESS','#155c79')
const dock=sign('出入口','LOADING BAY','#28556a')
const line=sign('南京路','37    NANJING RD','#204549')

export function passengerDoor(p:Parts,o:Hazard,s:number,flash:boolean){
 const k=o.lane,paint=0x138f83
 const car=reversing(o,s,0)
 automobile(p,paint,true,car.z,{braking:car.braking,indicator:flash?(s<o.s-28?k:-k):0})
 if(s<o.s-28)return
 const d=doorPose(o,s)
 // A dark jamb behind the panel keeps the open edge legible at a distance.
 p.box(dark,-.962*k,.645,-.7,.036,.64,1.08)
 const q=at(o.s+d.z,d.x)
 p.frame(q.x,q.z,q.a+k*d.angle)
 p.put(panel,matte,paint,0,.62,0,.105,.679,1.19)
 p.box(white,0,.645,0,.117,.132,1.18)
 p.put(cube,glazing,0x354c56,0,1.153,0,.043,.436,1.11)
 for(const j of [-1,1])p.box(dark,0,1.147,j*.565,.064,.475,.051)
 p.box(paint,0,1.39,0,.078,.059,1.18)
 p.box(silver,-k*.063,.817,-.36,.026,.041,.197)
 p.put(cube,glow,flash?0xff5421:0xe32d16,0,.5,-.602,.106,.096,.018)
}

export function deliveryTruck(p:Parts,brake:boolean,flash:boolean,unloading=false,swing?:number){
 p.box(dark,0,.52,0,1.92,.34,4.44)
 p.put(panel,matte,0x087576,0,1.39,1.52,2.01,1.85,1.61)
 p.put(panel,glazing,0x1e363e,0,1.829,1.62,2.03,.82,1.394)
 p.put(panel,matte,0xe9e9df,0,1.72,-.825,2.19,2.14,3.04)
 for(const k of [-1,1]){
   for(const z of [-1.46,1.54]){
     p.rod(0x191d21,k*.973,.388,z,.773,.268,.773,0,0,Math.PI/2)
     p.rod(silver,k*1.11,.388,z,.434,.049,.434,0,0,Math.PI/2)
   }
   if(swing!==undefined){
     p.box(dark,k*.522,1.72,-2.354,1.05,2.04,.034)
     for(let j=0;j<(k===1?2:3);j++)p.box(0xa1754d,k*.46,.953+.469*j,-2.38,.88,.455,.027)
     const a=k*swing>0?swing:k*Math.min(Math.abs(swing),1.54)
     const x=k*(1-.55*Math.cos(a)),z=-2.4-.55*Math.abs(Math.sin(a))
     p.box(silver,x,1.735,z,1.1,2.06,.08,0,a)
     p.box(white,x,1.735,z,.965,1.94,.09,0,a)
     p.rod(dark,x,1.73,z,.131,1.84,.131)
     p.put(cube,glow,yellow,x,.887,z,1.1,.09,.13,0,a)
   }else if(unloading){
     p.box(dark,k*.524,1.72,-2.354,1.05,2.04,.034)
     p.box(silver,k*1.03,1.735,-2.89,.064,2.065,1.069)
     for(let j=0;j<(k===1?2:3);j++){
       p.box(0xad7345,k*.457,.953+.469*j,-2.47,.878,.455,.58)
       p.box(0xefd4ae,k*.457,.953+.469*j,-2.47,.111,.463,.59)
     }
   }else{
     p.box(silver,k*.538,1.735,-2.36,1.059,2.065,.048)
     p.box(white,k*.538,1.718,-2.394,.967,1.972,.04)
     p.rod(dark,k*.347,1.724,-2.438,.042,1.816,.042)
     for(let j=0;j<3;j++)p.box(dark,k*.982,1.01+.7*j,-2.438,.161,.064,.058)
   }
   p.put(cube,glow,brake?0xff301e:0xf8fdff,k*.701,.614,-2.387,.313,.126,.069)
   p.put(cube,glow,flash?yellow:orange,k*.956,.614,-2.387,.139,.126,.069)
   p.box(0x155c79,k*1.099,1.178,-.791,.022,.35,2.99)
   p.box(dark,k*1.134,1.81,2.109,.147,.36,.15)
 }
 if(unloading)p.box(silver,0,.663,-2.77,2.182,.096,.982)
 else if(swing===undefined)p.put(flat,freight,0xffffff,0,1.8,-2.467,1.68,.42,1)
 p.box(dark,0,.366,-2.29,2.16,.119,.184)
 for(let i=-5;i<=5;i++)p.box(i%2?white:0xb03424,i*.19,.369,-2.39,.181,.074,.025)
}

export function platform(p:Parts,o:Hazard,s:number){
 const k=o.scene==='bus'?-1:-o.lane||1
 if(o.scene==='metro'){
   const q=at(o.s+1,4.83*k)
   p.frame(q.x,q.z,q.a)
   for(const j of [-1,1]){
     p.box(dark,1.34*j,1.44,0,.116,2.9,.149)
     p.box(silver,1.34*j,.47,1.65,.18,.94,3.42)
     p.rod(dark,1.34*j,1.04,1.65,.074,3.49,.074,Math.PI/2)
   }
   p.box(dark,0,2.86,1.51,2.97,.127,3.53)
   p.put(cube,glazing,0x489e99,0,2.76,1.51,2.79,.069,3.29)
   p.put(flat,metro,0xffffff,0,2.555,-.27,2.91,.73,1)
 }else{
   const q=at(o.s+1,5.63*k)
   p.frame(q.x,q.z,q.a)
   p.put(flat,line,0xffffff,0,2.331,-5.063,1.89,.478,1)
   for(const j of [-1,1]){
     p.put(cube,glow,0xea372b,j*.93,.786,-5.04,.37,.183,.034)
     p.put(cube,glow,orange,j*.93,.962,-5.04,.37,.078,.034)
   }
   const open=smooth(s,o.s-58,o.s-44)*(1-smooth(s,o.s+2,o.s+11))
   p.box(0x19262c,-1.333*k,1.37,.32,.073,2.16,1.54)
   for(const j of [-1,1]){
     p.put(cube,glazing,0x426771,-1.392*k,1.42,.32+j*(.371+.654*open),.065,2.071,.708)
     p.box(yellow,-1.401*k,1.392,.32+j*.652,.05,1.924,.047)
   }
   p.box(silver,-1.401*k,.208,.32,.231,.136,1.5)
 }
}

// Each mechanism settles before contact. Leave the entire structure in
// place until the follow camera has passed it.
export function mechanism(p:Parts,o:Hazard,s:number,time:number){
 const delta=s-o.s
 const flash=Math.sin(time*8.4)>0
 if(o.scene==='terrace'){
   // The two tables and their seats end at the same opening as the hit test.
   for(const i of [-1,0,1]){
     if(i===o.lane)continue
     const x=i*1.94,wood=0x875032
     p.rod(dark,x,.039,0,.68,.064,.68)
     p.rod(silver,x,.41,0,.102,.78,.102)
     p.rod(wood,x,.815,0,1.31,.1,1.31)
     p.rod(white,x,.877,0,.41,.026,.41)
     p.rod(0x95362a,x+.353,.992,.123,.14,.245,.14)
     for(const k of [-1,1]){
       p.box(wood,x,.48,k*.983,.61,.077,.49)
       for(const j of [-1,1]){
         p.rod(dark,x+j*.254,.233,k*.803,.039,.464,.039)
         p.rod(dark,x+j*.254,.484,k*1.189,.042,.965,.042)
       }
       for(let j=0;j<3;j++)p.box(wood,x,.675+j*.118,k*1.188,.579,.081,.055)
     }
     if(i){
       const a=x+i*.46
       p.rod(dark,a,1.29,.061,.064,2.58,.064)
       p.rod(i<0?0x972d25:0x117467,a,2.42,.061,2.22,.144,2.22)
       for(let j=0;j<8;j++){
         const angle=j*Math.PI/4
         p.box(white,a+.54*Math.sin(angle),2.332,.061+.54*Math.cos(angle),.077,.036,1,0,-angle)
       }
     }
   }
 }else if(o.scene==='freight'){
   for(let i=-4;i<=4;i++){
     const x=.665*i,h=.49+.057*(i%3)
     p.box(0x794729,x,.06,0,.658,.12,.76)
     p.put(panel,matte,i%3?0xc38a51:0xad6635,x,.12+h/2,0,.648,h,.633)
     p.box(0xe4c289,x,.124+h/2,0,.097,h+.012,.642)
     if(i%2)p.box(white,x-.168,.33,-.321,.147,.102,.01)
   }
 }else if(o.scene==='sofa'){
   const f=ladder(s,o.s),y=f.h-.213,z=f.z-o.s
   p.put(panel,matte,0x874631,0,y+.142,z,5.23,.264,.926)
   p.put(panel,matte,0x9b563e,0,y+.509,z+.347,5.18,.787,.248)
   for(let i=-1;i<=1;i++){
     p.put(panel,matte,0xc17b58,i*1.501,y+.352,z-.074,1.49,.217,.767)
     p.put(panel,matte,0xab6443,i*1.501,y+.646,z+.185,1.485,.513,.236,-.126)
   }
   for(const k of [-1,1]){
     p.put(panel,matte,0x9f5536,k*2.431,y+.459,z,.34,.612,.951)
     p.rod(dark,k*2.69,y+.037,z,.076,.58,.076,0,0,Math.PI/2)
   }
 }else if(o.scene==='falling'){
   const tilt=.68*(1-smooth(delta,-31,-10))
   for(const k of [-1,1]){
     p.box(dark,3.033*k,.088,0,.67,.176,.73)
     p.put(panel,matte,orange,3.033*k,.454,0,.369,.824,.398)
     p.put(cube,glow,flash?yellow:orange,3.033*k,.948,0,.162,.137,.164)
     p.rod(silver,3.033*k,.45,0,.26,.432,.26,Math.PI/2)
     for(let j=0;j<9;j++){
       const d=(j+.5)*.331
       p.box(j%2?white:0xd43b24,k*(3.026-d*Math.cos(tilt)),.45+d*Math.sin(tilt),0,.333,.207,.121,0,0,-k*tilt)
     }
   }
 }else if(o.scene==='ladder'){
   const {z:station,h}=ladder(s,o.s),z=station-o.s
   for(const k of [-1,1]){
     p.box(orange,0,h+.194*k,z,6.34,.075,.121)
     for(const j of [-1,1])p.box(dark,k*(2.76+.127*j),h+.194*k,z,.116,.084,.129)
   }
   for(let i=-9;i<=9;i++)p.rod(silver,i*.313,h,z,.047,.373,.047)
 }else{
   const bottom=2.94-1.68*smooth(delta,-34,-9)
   p.box(dark,0,3.28,0,6.64,.52,.57)
   p.put(flat,dock,0xffffff,0,3.29,-.298,1.86,.465,1)
   for(const k of [-1,1]){
     p.box(0x395467,3.204*k,1.57,0,.213,3.14,.42)
     p.put(cube,glow,flash?yellow:orange,3.204*k,2.822,-.23,.12,.17,.052)
     for(let j=0;j<5;j++)p.box(j%2?dark:yellow,3.204*k,.158+j*.294,-.223,.23,.294,.023)
   }
   const h=3.12-bottom
   p.box(0x728692,0,bottom+h/2,0,6.24,h,.097)
   for(let y=bottom+.124;y<3.12;y+=.113)p.box(0xa6b6bc,0,y,-.066,6.24,.037,.048)
   p.box(dark,0,bottom,0,6.27,.122,.153)
   for(let j=-10;j<=10;j++)p.box(j%2?yellow:dark,j*.293,bottom+.158,-.074,.304,.183,.027,0,0,-.315)
 }
}
