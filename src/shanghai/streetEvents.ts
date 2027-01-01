import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {at} from './avenue'
import {doorPose,ladder,smooth,type Hazard} from './course'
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
 automobile(p,paint,true,0,{braking:true,indicator:flash?-k:0})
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

export function deliveryTruck(p:Parts,brake:boolean,flash:boolean){
 p.box(dark,0,.52,0,1.92,.34,4.44)
 p.put(panel,matte,0x087576,0,1.39,1.52,2.01,1.85,1.61)
 p.put(panel,glazing,0x1e363e,0,1.829,1.62,2.03,.82,1.394)
 p.put(panel,matte,0xe9e9df,0,1.72,-.825,2.19,2.14,3.04)
 for(const k of [-1,1]){
   for(const z of [-1.46,1.54]){
     p.rod(0x191d21,k*.973,.388,z,.773,.268,.773,0,0,Math.PI/2)
     p.rod(silver,k*1.11,.388,z,.434,.049,.434,0,0,Math.PI/2)
   }
   p.box(silver,k*.538,1.735,-2.36,1.059,2.065,.048)
   p.box(white,k*.538,1.718,-2.394,.967,1.972,.04)
   p.rod(dark,k*.347,1.724,-2.438,.042,1.816,.042)
   for(let j=0;j<3;j++)p.box(dark,k*.982,1.01+.7*j,-2.438,.161,.064,.058)
   p.put(cube,glow,brake?0xff301e:0xf8fdff,k*.701,.614,-2.387,.313,.126,.069)
   p.put(cube,glow,flash?yellow:orange,k*.956,.614,-2.387,.139,.126,.069)
   p.box(0x155c79,k*1.099,1.178,-.791,.022,.35,2.99)
   p.box(dark,k*1.134,1.81,2.109,.147,.36,.15)
 }
 p.put(flat,freight,0xffffff,0,1.8,-2.467,1.68,.42,1)
 p.box(dark,0,.366,-2.29,2.16,.119,.184)
 for(let i=-5;i<=5;i++)p.box(i%2?white:0xb03424,i*.19,.369,-2.39,.181,.074,.025)
}

export function platform(p:Parts,o:Hazard,s:number){
 const k=-o.lane||1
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
   const q=at(o.s+1,4.58*k)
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
 if(o.scene==='falling'){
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
