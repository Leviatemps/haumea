import * as T from 'three'
import {center,level,laneWidth,ease,type Branch} from './course'
import {ridge,fall,roofWeight} from './roofs'
import {random,paint} from './paint'

// Use the same wood grain for different plank lengths, without painting
// a whole stack of boards on each individual slat.
export function oakGrain(){
 const r=random(881)
 return paint(512,128,p=>{
   p.fillStyle='#eadccb';p.fillRect(0,0,512,128)
   for(let j=0;j<175;j++){
     const y=r()*128,x=r()*530-90,len=20+r()*410
     p.beginPath();p.moveTo(x,y)
     p.bezierCurveTo(x+.4*len,y+7*r(),x+.62*len,y-r()*11,x+len,y+1)
     p.strokeStyle=j%4?'#5e3a2440':'#ffffefa1';p.lineWidth=.25+1.9*r();p.stroke()
   }
   for(const [x,y] of [[354,42],[103,91]])for(let j=1;j<=4;j++){
     p.beginPath();p.ellipse(x,y,5*j,1.3*j,.035,0,2*Math.PI)
     p.lineWidth=1;p.strokeStyle='#42220b69';p.stroke()
   }
 },27)
}

export function cargoShapes(){
 // Irregular gathers, a cinched neck and a flattened base.
 const sack=new T.LatheGeometry([[0,0],[.4,.01],[.46,.13],[.49,.42],[.44,.68],[.29,.79],[.091,.874],[.16,.986],[.002,1]].map(([x,y])=>new T.Vector2(x,y)),14)
 const p=sack.attributes.position
 for(let j=0;j<p.count;j++){
   const a=Math.atan2(p.getX(j),p.getZ(j)),h=p.getY(j)
   const f=1+.046*Math.cos(a*7+h*3)+.021*Math.sin(a*5)
   p.setXYZ(j,p.getX(j)*f+h*h*.084,h,p.getZ(j)*f)
 }
 sack.computeVertexNormals()
 // Nested channels for clay tiles, with solid rims and open ends.
 const tile=new T.Shape()
 tile.moveTo(.5,0)
 for(let j=1;j<=8;j++)tile.lineTo(.5*Math.cos(j*Math.PI/8),Math.sin(j*Math.PI/8))
 for(let j=8;j>=0;j--)tile.lineTo(.412*Math.cos(j*Math.PI/8),.75*Math.sin(j*Math.PI/8))
 tile.closePath()
 const channel=new T.ExtrudeGeometry(tile,{depth:1,bevelEnabled:false}).translate(0,0,-.5)
 return {sack,channel}
}

export const domesticLine=(s:number)=>s<220||s>=400&&s<600||s>=3000&&s<3500

export type Stock='tiles'|'timber'|'fruit'|'bales'|'stone'
export function inventory(s:number):Stock{
 if(roofWeight(s)>.3)return s===129||s===473?'timber':'tiles'
 if(s>=2500&&s<3000||s>=3500&&s<4000||s>=4500)return 'stone'
 if(s>=220&&s<356||s>=1000&&s<1500||s>=2000&&s<2500)return s%3===0?'bales':'fruit'
 if(s>=600&&s<1000||s>=3000&&s<3500||s>=4000&&s<4350)return 'timber'
 return 'bales'
}
type Shape='cube'|'sack'|'channel'|'fruit'|'drum'|'ball'
export type Bundle={x:number,y:number,z:number,half:number,stock:Stock}
// Apply a rigid impulse around the rear lower edge of the struck bundle.
// The remaining pallets and the stone blocks stay fixed to the pavement.
const turn=new T.Euler()
export function displace(bundle:Bundle,x:number,t:number,out:T.Matrix4){
 const {stock,x:cx,y,z,half}=bundle
 if(x<cx-half-.00001||x>=cx+half-.00001||stock==='stone'||t<0)return false
 const strength=stock==='timber'?.39:stock==='tiles'?.24:stock==='bales'?.66:1
 const slide=strength*ease(t,0,.29),hit=strength*Math.exp(-4.3*t)*Math.sin(14*t)
 const angle=-.49*Math.abs(hit)
 const tilt=.105*hit*(cx-x)/half
 const px=cx,py=y,pz=z-.38
 out.makeRotationFromEuler(turn.set(angle,tilt,0,'YXZ'))
 const m=out.elements
 m[12]=px-(px*m[0]+py*m[4]+pz*m[8])+.19*slide*(cx-x)
 m[13]=py-(px*m[1]+py*m[5]+pz*m[9])
 m[14]=pz-(px*m[2]+py*m[6]+pz*m[10])-.34*slide
 return true
}
type Place=(kind:Shape,x:number,y:number,s:number,w:number,h:number,d:number,tint:number,tex?:number,rx?:number,ry?:number,rz?:number,bundle?:Bundle)=>void

// Build once into the existing obstacle batches, with each bundle resting
// on its own patch of roof or street. +Z faces the approaching runner.
export function freight(s:number,branch:Branch,lane:number,tall:boolean,add:Place){
 const r=random(Math.imul(s,0x354a91)^branch)
 const stock=inventory(s),rust=0x5d493b,rope=0xc39c64,beam=0x805034,iron=0x453731
 const ox=center(s,branch)
 const surface=(z:number,x:number)=>level(z,branch)+ridge(z)-fall(z,x)
 const basis=new T.Quaternion(),q=new T.Quaternion(),angles=new T.Euler(),pt=new T.Vector3(),base=new T.Vector3()
 let bundle:Bundle|undefined
 function support(x:number,z:number){
   const at=s-z
   base.set(ox+x,surface(at,x),-at)
   const rise=surface(at+.5,x)-surface(at-.5,x)
   const roll=surface(at,x+.5)-surface(at,x-.5)
   basis.setFromEuler(angles.set(Math.atan(rise),0,Math.atan(roll),'YXZ'))
 }
 function put(kind:Shape,x:number,y:number,z:number,w:number,h:number,d:number,c:number,tex=0,rx=0,ry=0,rz=0){
   pt.set(x,y,z).applyQuaternion(basis).add(base)
   q.setFromEuler(angles.set(rx,ry,rz,'YXZ')).premultiply(basis)
   angles.setFromQuaternion(q,'YXZ')
   add(kind,pt.x,pt.y,-pt.z,w,h,d,c,tex,angles.x,angles.y,angles.z,bundle)
 }
 const plank=(x:number,y:number,z:number,w:number,h:number,d:number,c:number,rz=0)=>
   put('cube',x,y,z,w,h,d,c,18,0,0,rz)
 function tie(x:number,y:number,h:number,d:number){
   for(const k of [-1,1]){
     plank(x+.018*k,y+h*.5,d*.5+.009,.032,h,.031,rope)
     plank(x+.018*k,y+h,.002,.033,.031,d+.043,rope)
   }
   put('ball',x,y+h*.68,d*.5+.04,.099,.071,.061,0x916a3e)
 }
 function slats(w:number,y:number,h:number,c:number){
   plank(0,y+h*.47,0,w-.08,h*.93,.69,rust)
   for(let j=0;j<4;j++)plank(0,y+(j+.5)*h/4,.358,w,h*.221,.045,j%2?c:0xc38a53)
   for(const k of [-1,1]){
     const x=k*(w*.5-.062)
     plank(x,y+h*.5,.39,.093,h+.012,.06,beam)
     for(const f of [.11,.89])put('drum',x,y+h*f,.429,.04,.021,.04,iron,0,Math.PI/2)
     plank(x,y+h/2,0,.071,h,.72,c)
   }
   plank(0,y+h-.022,0,w,.064,.79,0xc18951)
 }
 if(tall){
   support(lane*laneWidth,0)
   if(stock==='stone'){
     // A half-height column left on its mason's plinth.
     for(const [y,w,h] of [[.11,1.31,.26],[.32,1.13,.18],[.46,1.01,.12],[1.68,1.08,.14],[1.83,1.23,.17]])
       put('cube',0,y,0,w,h,w,0xc1aa91,17)
     put('drum',0,1.068,0,.98,1.14,.98,0xe2c9ab,17)
     for(const y of [.57,1.54])put('drum',0,y,0,1.07,.104,1.07,0x917563)
     return
   }
   // A narrow handcart. The entire axle remains in the blocked lane.
   for(const k of [-1,1]){
     const x=.53*k
     put('drum',x,.39,0,.79,.087,.79,iron,0,0,0,Math.PI/2)
     put('drum',x*1.07,.39,0,.674,.055,.674,0xa26b3e,18,0,0,Math.PI/2)
     plank(.456*k,.98,-.36,.063,1.79,.075,beam)
   }
   plank(0,.39,0,1.25,.107,.081,iron)
   slats(.96,.428,.6,0xb6753a)
   if(stock==='timber'){
     for(let j=-2;j<=2;j++)plank(j*.163,1.36,-.036,.15,.94+r()*.6,.462,j%2?0xa3693b:0xc89860,(j-1)*.025)
     for(const h of [1.18,1.59])plank(0,h,.216,.88,.064,.042,rope)
   }else{
     for(let j=-1;j<=1;j++){
       const x=j*.287,h=.71+.14*r()
       put('sack',x,1.045,0,.355,h,.634,j===1?0x9b6239:0xe1c48f)
       put('drum',x+.028,1.045+h*.864,0,.109,.04,.16,beam)
     }
   }
   return
 }
 const n=stock==='tiles'?4:stock==='timber'?2:stock==='stone'?4:5
 const span=6.12/n
 for(let j=0;j<n;j++){
   const w=span-.042
   support((j-(n-1)/2)*span,(r()-.5)*.136)
   bundle={x:base.x,y:base.y,z:base.z,half:span/2,stock}
   if(stock==='tiles'){
     for(const k of [-1,1])plank(k*w*.35,.063,0,.15,.22,.82,beam)
     plank(0,.203,0,w,.09,.84,0xc08953)
     const clay=[0xc57545,0xa4482b,0xcd7247,0xb4512a]
     for(let m=-2;m<=2;m++){
       const count=Math.abs(m)===1?6:5+Math.floor(r()*2)
       for(let v=0;v<count;v++)put('channel',m*w*.192,.244+v*.083,.02*r(),w*.19,.169,.726+r()*.038,clay[(v+m+j+2)%4])
     }
     // Pale webbing makes the stack legible against a roof of the same clay.
     plank(0,.307,.396,w,.112,.049,0xb87d4a)
     for(const k of [-1,1]){
       const x=k*w*.192
       plank(x,.512,.426,.148,.628,.034,0xffebc1)
       plank(x,.829,0,.148,.03,.881,0xffebc1)
       plank(x,.512,.445,.026,.625,.007,0x743c26)
       put('drum',k*w*.422,.307,.431,.042,.024,.042,iron,0,Math.PI/2)
     }
   }else if(stock==='stone'){
     for(let k=0;k<3;k++){
       const x=(r()-.5)*.046
       put('cube',x,k*.267+.123,0,w,.262,.812,0xe1cbbb,17,0,.022*(r()-.5))
     }
     put('cube',0,.82,0,w+.022,.083,.891,0xe9c9a1,17)
   }else if(stock==='timber'){
     for(const k of [-1,1])plank(k*w*.36,.086,0,.24,.209,.976,beam)
     for(let k=0;k<5;k++)plank((r()-.5)*.065,.252+k*.13,(r()-.5)*.057,w-.06*r(),.124,.809,k%2?0x96643e:0xc38d56)
     for(const k of [-1,1])tie(k*w*.295,.142,.704,.883)
   }else if(stock==='fruit'){
     const h=.63+r()*.081
     slats(w,0,h,j%2?0xa36538:0xb27945)
     const tints=[[0xa32e22,0x812823,0xbc4225],[0xe7942c,0xc96a21,0xe6a143],
       [0x7d8b30,0x899637,0xafa847],[0x922621,0xb53721,0x743429]][(s+j)%4]
     // A loose mound inside the rim, with varied sizes and ripeness.
     const count=19+Math.floor(r()*5)
     for(let m=0;m<count;m++){
       const top=m>=18,size=.173+r()*.032
       const x=top?((m-18)*.191-.39):((m%6-2.5)*.18)
       const z=top?.093:.216-Math.floor(m/6)*.21
       const y=h+(top?.193:.069)+.026*r()
       put('fruit',x+.033*(r()-.5),y,z+.048*(r()-.5),size,size*.94,size,tints[Math.floor(r()*3)])
     }
   }else{
     const fabric=[0x8e3834,0x4c715f,0xbb8237,0xd0b27d,0x715048]
     for(let k=0;k<3;k++){
       const dye=fabric[(k+j+s)%5]
       plank(0,.139+k*.274,0,w,.258,.737,dye)
       put('drum',0,.14+k*.274,.324,.251,w,.25,dye,0,0,0,Math.PI/2)
     }
     for(const k of [-1,1])tie(k*w*.274,0,.819,.916)
   }
 }
}
