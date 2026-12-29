import * as T from 'three'
import {center,ease,offset,level,type Branch} from './course'
import {ground} from './roofs'

export const terraces=[[-1,4],[1,19],[-1,36],[1,110],[-1,137],[1,467],[-1,525],[1,566]]

// All villagers and birds use a few shared draws, including the moving limbs.
export function streetLife(scene:T.Scene){
 const material=new T.MeshLambertMaterial({side:T.DoubleSide})
 const batches:T.InstancedMesh[]=[]
 const pen=new T.Object3D(),body=new T.Object3D()
 function batch(geometry:T.BufferGeometry,capacity:number){
   const b=new T.InstancedMesh(geometry,material,capacity)
   b.instanceMatrix.setUsage(T.DynamicDrawUsage)
   b.frustumCulled=false;b.receiveShadow=true
   batches.push(b);scene.add(b)
   return b
 }
 const round=batch(new T.SphereGeometry(1,10,7),1000)
 const box=batch(new T.BoxGeometry(2,2,2),180)
 const cylinder=batch(new T.CylinderGeometry(.76,1,2,10),140)
 const lathe=(profile:number[][])=>batch(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),16),28)
 const skirt=lathe([[.01,.07],[.36,.08],[.3,.57],[.21,.85],[.166,1.04],[.18,1.08]])
 const tunic=lathe([[.001,.66],[.255,.68],[.218,.9],[.179,1.02],[.227,1.31],[.218,1.4],[.095,1.45],[0,1.46]])
 const wingShape=new T.Shape()
 wingShape.moveTo(-.05,0);wingShape.lineTo(.18,-.094);wingShape.lineTo(.393,.068)
 for(let j=8;j>=0;j--)wingShape.lineTo(.036*j,.095+.04*Math.sin(j*.44)+.019*(j%2))
 const wing=batch(new T.ShapeGeometry(wingShape),80)
 const torso=new T.Matrix4(),mat=new T.Matrix4(),color=new T.Color()
 function part(b:T.InstancedMesh,c:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
   pen.position.set(x,y,z);pen.scale.set(w,h,d)
   pen.rotation.set(rx,ry,rz,b===wing?'ZXY':'YXZ');pen.updateMatrix()
   mat.multiplyMatrices(body.matrix,pen.matrix)
   b.setMatrixAt(b.count,mat);b.setColorAt(b.count++,color.setHex(c))
 }
 const cream=0xffe6bf,brass=0xd79842,leather=0x66341f
 const actors:{x:number,s:number,i:number,side:number,balcony?:number}[]=[]
 for(const [index,[side,s]] of terraces.entries()){
   for(const k of [0,1]){
     actors.push({x:side*(5.78+.22*k),s:s-3+3*k,i:index+k+1,side,balcony:ground(s,4)-.28})
   }
 }
 for(let i=0;i<15;i++){
   const s=219+i*8
   actors.push({x:-7.76,s:s+2.6,i,side:-1})
   if(s>248&&s<323)actors.push({x:-2.22,s:s-.7,i:i+3,side:1})
 }
 for(const s of [222,237,343,357,374])actors.push({x:6.48,s,i:s%9,side:1})
 const gowns=[0x9b3727,0x296963,0x42618a,0x7d303e,0x938443,0x894327]
 function trader(a:typeof actors[number],s:number,t:number,px:number){
   const d=a.s+offset(a.s,s)-s
   if(d< -7||d>52)return
   const {i,side}=a
   const balcony=a.balcony!==undefined
   const near=ease(10-d+i%4,0,9)*(1-ease(-d,0,4))*(balcony?1:1-ease(Math.abs(px-a.x),3.7,9))
   const x=a.x+side*(balcony?-.08:.39)*near
   const female=i%2===0,skin=[0xd39363,0xe9a97b,0xb96e48][i%3]
   const cloth=gowns[i%gowns.length],hair=i%3?0x412316:0x704024
   const look=T.MathUtils.clamp(Math.atan2(px-x,Math.max(d,.2)),-1.32,1.32)
   const facing=-side*1.17*(1-near)+look*near
   const scale=.94+(i%4)*.03
   body.position.set(x,a.balcony??-11,-s-d);body.scale.setScalar(scale)
   body.rotation.set(0,facing,side*near*.055);body.updateMatrix()
   torso.copy(body.matrix)
   if(!balcony)part(round,0x624735,0,.012,0,.39,.015,.255)
   if(female)part(skirt,cloth,0,0,0,1,1,.91)
   part(tunic,cloth,0,0,0,1,1,.72)
   if(balcony&&d>22){
     part(round,skin,0,1.585,0,.133,.178,.128)
     part(round,female?cream:hair,0,1.69,0,.145,.116,.148)
     return
   }
   part(round,leather,0,1,0,.204,.062,.157)
   part(box,brass,0,1,.16,.047,.03,.008)
   part(round,cream,0,1.408,.05,.17,.052,.125)
   if(female&&!balcony)part(round,cream,0,.59,.22,.187,.417,.052,-.22)
   const sway=.03*Math.sin(t*2+i)
   for(const k of [-1,1]){
     if(!female){
       const offset=.08*k*(1+near)
       part(cylinder,0x513a36,k*.107,.43,offset,.092,.325,.094)
       part(round,leather,k*.11,.12,offset+.035,.102,.136,.154)
     }
     const wave=k===-side?near*(balcony?1.26+.18*Math.sin(t*7+i):i%3===0?.37:1):0
     const elbowY=1.09+wave*.18
     part(round,cream,k*.24,1.24+wave*.065,.075,.088,.212,.104,-.42,0,k*(.22+wave*.55))
     part(round,cloth,k*.224,1.341,.021,.103,.119,.113)
     const angle=.09+sway+wave*1.36
     const handY=elbowY+.28*Math.sin(angle),handZ=.13+.28*Math.cos(angle)
     part(cylinder,cream,k*(.271+wave*.09),(handY+elbowY)*.5,(handZ+.13)*.5,.063,.151,.068,1.57-angle)
     part(round,skin,k*(.27+wave*.09),handY,handZ,.057,.082,.054,-.31)
   }
   if(balcony){
     part(round,brass,0,1.36,.172,.037,.047,.014)
   }else if(female){
     part(round,0x8e532b,0,1.07,.343,.215,.146,.148)
     part(round,0xc2833b,0,1.136,.343,.218,.088,.15)
     for(let j=0;j<4;j++)part(round,j%2?0xa9a13b:0xecad31,(j-1.5)*.084,1.216+.022*Math.sin(j),.345,.052,.059,.054)
   }else{
     part(box,0xd39844,0,1.274,.17,.011,.13,.009)
     for(let j=0;j<4;j++)part(round,0xffcb74,0,1.179+.066*j,.174,.017,.017,.014)
   }
   if(d>22){
     part(round,skin,0,1.585,0,.133,.178,.128)
     part(round,female?cream:hair,0,1.69,0,.145,.116,.148)
     return
   }
   body.position.set(0,1.59,0)
   body.rotation.set(sway-.08*near,(look-facing)*near+.13*Math.sin(t+i)*(1-near),-sway)
   body.scale.setScalar(1);body.updateMatrix();body.matrix.premultiply(torso)
   part(round,skin,0,-.116,0,.079,.12,.081)
   part(round,skin,0,0,0,.126,.166,.126)
   part(round,hair,0,.057,-.04,.138,.152,.135)
   part(round,skin,0,-.014,.125,.02,.036,.023)
   part(round,0x85352a,0,-.079,.113,.039,.008+.01*near,.008)
   for(const k of [-1,1]){
     part(round,skin,k*.122,-.014,0,.024,.044,.024)
     part(round,0x37221c,k*.051,.019,.115,.014,.017,.009)
     part(round,hair,k*.05,.054+.02*near,.113,.032,.008,.009,0,0,k*.16)
     part(round,hair,k*.105,.086,.061,.039,.064,.046)
   }
   if(female){
     part(round,cream,0,.115,-.046,.151,.112,.156)
     part(round,cream,0,.049,-.158,.096,.101,.099)
   }else{
     part(round,cloth,.026,.153,-.014,.182,.075,.157,0,0,-.115)
     part(round,brass,-.126,.139,.068,.018,.02,.019)
     if(i%3)part(round,hair,0,-.114,.062,.085,.064,.057)
   }
 }
 const flocks=[8,42,97,145,214,238,270,303,352,468,513,573]
 function birds(s:number,t:number,branch:Branch){
   for(const at of flocks){
     const dist=at+offset(at,s)-s
     if(dist>34||dist< -10)continue
     for(let i=0;i<5;i++){
       const side=i%2?1:-1
       const station=at+i*.49
       const x=side*(1.14+.26*i)+center(station,branch)
       const a=ease(10-dist-i*.68,0,16),b=ease(a,0,.22)
       body.position.set(x+side*6.4*a,ground(station,x)+level(station,branch)-level(station)+.16+a*4.4+.041*b*Math.sin(t*14+i),-s-dist-i*.49-4*a)
       body.rotation.set(.41*b,Math.PI-side*(.48+a*.58),0)
       body.scale.setScalar(.91);body.updateMatrix()
       const c=i%3?0x677381:0xb8b3a5
       part(round,c,0,0,0,.089,.092,.158,-.33)
       part(round,0x415962,0,.099,.107,.057,.073,.059)
       part(round,0xd78b46,0,.095,.173,.016,.014,.039)
       part(box,0x374150,0,-.018,-.158,.062,.019,.102,.18)
       for(const k of [-1,1]){
         part(round,0x49525b,k*.066,.017,-.026,.041,.067,.14)
         if(b>.01)part(wing,c,k*.05,.048,0,k*b,b,b,Math.PI/2,0,k*Math.sin(t*19+i)*1.13)
         else part(cylinder,0xae6038,k*.042,-.104,0,.009,.052,.01)
       }
     }
   }
 }
 return (s:number,t:number,x:number,branch:Branch=0)=>{
   for(const b of batches)b.count=0
   for(const a of actors)trader(a,s,t,x)
   birds(s,t,branch)
   for(const b of batches){
     b.visible=b.count>0
     if(!b.visible)continue
     b.instanceMatrix.needsUpdate=true
     b.instanceColor!.needsUpdate=true
   }
 }
}
