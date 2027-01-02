import * as T from 'three'
import {paint,random} from './materials'

// The quay runs along +Z in route space. A boat's bow faces its local +Z.
// Keep the hull, deck fittings, navigation lights and water on one clock.
export const fleet=[
 {x:3.34,z:-59,heading:.038,length:22,beam:5.4,deck:1.04,light:0xffbd69},
 {x:9.4,z:-19,heading:Math.PI+.12,length:16,beam:4.15,deck:.91,light:0xa4dbff},
 {x:14.8,z:22,heading:Math.PI+.33,length:26,beam:6.16,deck:1.22,light:0xff8234}
]
const ivory=0xf6e3bc,ink=0x132339,brass=0xb9945e
const axis=new T.Vector3(0,1,0)
const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(.5,.5,1,8)
const globe=new T.SphereGeometry(.5,10,7),tyre=new T.TorusGeometry(.23,.067,6,14)
const hullPaint=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.43,metalness:.18})
const light=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})

// Bake rigid fittings together, so each boat can pitch and roll as a whole
// without per-frame buffer uploads or a draw call per handrail.
class Sheet{
 private points:number[]=[]
 private indices:number[]=[]
 private colours:number[]=[]
 private uv:number[]=[]
 face(c:number,a:number[],b:number[],d:number[],e:number[],u=0,v=1){
   const start=this.points.length/3,tint=new T.Color(c)
   for(const pt of [a,b,d,e]){
     this.points.push(...pt)
     this.colours.push(tint.r,tint.g,tint.b)
   }
   this.uv.push(u,0,v,0,v,1,u,1)
   this.indices.push(start,start+1,start+2,start,start+2,start+3)
 }
 part(g:T.BufferGeometry,c:number,x:number,y:number,z:number,w:number,h:number,d:number,rotation=new T.Quaternion()){
   const start=this.points.length/3,pos=g.attributes.position,q=new T.Vector3(),tint=new T.Color(c)
   for(let j=0;j<pos.count;j++){
     q.set(pos.getX(j)*w,pos.getY(j)*h,pos.getZ(j)*d).applyQuaternion(rotation)
     this.points.push(q.x+x,q.y+y,q.z+z)
     this.colours.push(tint.r,tint.g,tint.b)
     this.uv.push(0,0)
   }
   for(const j of g.index!.array)this.indices.push(start+j)
 }
 box(c:number,x:number,y:number,z:number,w:number,h:number,d:number){
   this.part(cube,c,x,y,z,w,h,d)
 }
 line(c:number,a:number[],b:number[],size:number,round=false){
   const delta=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),len=delta.length()
   this.part(round?tube:cube,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,
     size,len,size,new T.Quaternion().setFromUnitVectors(axis,delta.normalize()))
 }
 mesh(mat:T.Material){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(this.points,3))
   g.setAttribute('color',new T.Float32BufferAttribute(this.colours,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
   g.setIndex(this.indices);g.computeVertexNormals()
   return new T.Mesh(g,mat)
 }
}
function cabins(){
 const r=random(216)
 return new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,map:paint(1024,128,c=>{
   for(let j=0;j<10;j++){
     c.save();c.translate(102.4*j,0)
     const g=c.createLinearGradient(0,0,0,128)
     g.addColorStop(0,'#2c1f24');g.addColorStop(.21,'#fff3c9');g.addColorStop(.6,'#cf8744');g.addColorStop(1,'#482831')
     c.fillStyle=g;c.fillRect(0,0,103,128)
     c.fillStyle='#fffae5';c.fillRect(26,21,55,7)
     c.fillStyle='#261b31a6';c.fillRect(9,0,6,128)
     c.fillStyle='#ffde9a';c.fillRect(0,0,3,121)
     for(let i=0;i<3;i++){
       const x=19+i*31
       c.fillStyle='#33222b'
       if(r()<.59){
         const y=57+r()*21
         c.beginPath();c.arc(x,y,9,0,7);c.fill()
         c.beginPath();c.ellipse(x,y+30,17,25,0,0,7);c.fill()
       }
       c.fillStyle='#562e2e';c.fillRect(x-11,89,26,30)
     }
     c.fillStyle='#152338';c.fillRect(0,0,5,128);c.fillRect(0,113,103,15)
     c.fillStyle='#14223b70';c.fillRect(0,0,103,13);c.fillRect(0,42,103,3)
     if(j===3||j===8){c.fillStyle='#09162bbd';c.fillRect(0,0,103,128)}
     c.restore()
   }
 })})
}
export function vessel(index:number,glass:T.Material){
 const {length:L,beam,deck:H}=fleet[index],B=beam/2
 const wood=index===2,launch=index===1,paint=wood?0x9d3323:launch?0x227fa2:0x173b58
 const body=new Sheet(),lamps=new Sheet(),windows=new Sheet()
 const group=new T.Group()
 // Vary the flare, sheer and rake at each cross section. The rail follows the
 // narrowing deck edge instead of extending past the bow.
 const stations=[[-.5,.72],[-.476,.9],[-.39,.99],[-.27,1],[-.13,1],[0,1],[.14,1],
   [.24,.98],[.32,.89],[.386,.734],[.439,.49],[.476,.26],[.5,.014]]
 const edge=(j:number,k:number,rise=0)=>{
   const [f,w]=stations[j],sheer=Math.pow(Math.max(0,f*2),4)*(launch?.48:.35)
   return [B*w*k,H+sheer+rise,L*f]
 }
 for(const k of [-1,1]){
   const section=(j:number)=>{
     const [x,y,z]=edge(j,k)
     return [[x*.6,-.42,z*.87],[x*.86,.081,z*.935],[x*.889,.217,z*.949],
       [x*.979,y-.246,z*.997],[x*1.01,y-.16,z],[x,y,z],[0,y,z]]
   }
   for(let j=0;j<stations.length;j++){
     const a=section(j)
     if(j>0){
       const b=section(j-1)
       for(const [m,c] of [0x331823,0xad4327,paint,0x151925,ivory,0x81624c].entries())
         body.face(c,b[m],a[m],a[m+1],b[m+1])
       for(const dh of [.35,.68])body.line(ivory,edge(j-1,k,dh),edge(j,k,dh),.033)
       lamps.line(wood?0xff932d:0xc2ecff,edge(j-1,k,-.111),edge(j,k,-.111),.046)
     }
     body.line(ivory,edge(j,k),edge(j,k,.68),.044)
     if(k===1&&(j===0||j===stations.length-1))for(let m=0;m<5;m++){
       body.face(paint,a[m],[-a[m][0],...a[m].slice(1)],[-a[m+1][0],...a[m+1].slice(1)],a[m+1])
     }
   }
   for(const z of [-.314,-.097,.12,.24]){
     body.part(tyre,ink,k*B,.61,z*L,1,1,1,new T.Quaternion().setFromAxisAngle(axis,Math.PI/2))
     body.line(brass,[k*B,.76,z*L],[k*B,H+.26,z*L+.18],.035)
   }
 }
 function level(y:number,z:number,w:number,d:number,h:number,frame:number,glassTint:number){
   const bevel=w*.24
   const footprint=(dy:number,extra:number)=>{
     const b=w*.5+extra,l=d*.5+extra,rake=(launch?.46:.23)*dy/h
     return [[-b,y+dy,z-l+bevel],[-b+bevel,y+dy,z-l],[b-bevel,y+dy,z-l],[b,y+dy,z-l+bevel],
       [b,y+dy,z+l-bevel-rake],[b-bevel,y+dy,z+l-rake],[-b+bevel,y+dy,z+l-rake],[-b,y+dy,z+l-bevel-rake]]
   }
   const f=footprint(.06,0),a=footprint(.43,0),b=footprint(h-.19,0),top=footprint(h,.18)
   for(let j=0;j<8;j++){
     const n=(j+1)%8
     const bays=Math.max(1,Math.round(Math.hypot(a[n][0]-a[j][0],a[n][2]-a[j][2])/1.26))
     body.face(frame,f[j],f[n],a[n],a[j])
     const start=(index*3+j+Math.floor(y*3))*.1
     windows.face(glassTint,a[j],a[n],b[n],b[j],start,start+bays/10)
     const between=(v:number[],u:number[],t:number)=>v.map((q,m)=>q+(u[m]-q)*t)
     for(let m=1;m<bays;m++)body.line(m%3?ink:frame,between(a[j],a[n],m/bays),between(b[j],b[n],m/bays),m%3?.041:.083)
     body.line(ink,a[j],a[n],.069)
     body.line(frame,a[j],b[j],.099)
     body.face(frame,b[j],b[n],top[n],top[j])
     body.face(frame,top[j],top[n],[0,y+h,z],[0,y+h,z])
     lamps.line(wood?0xffac38:0xffe6ac,top[j],top[n],.071)
   }
   body.box(frame,0,y+.056,z,w,.16,d-bevel*2)
 }
 level(H,-.037*L,beam*.87,.736*L,1.81,wood?0x782019:ivory,launch?0xffead5:0xffdfad)
 const deck=H+1.81
 level(deck,launch?L*.154:0,beam*.73,L*(launch?.28:.549),1.59,wood?0x852113:ivory,launch?0x70bfff:0xffbc8d)
 if(wood){
   // A restaurant boat with red posts, rows of lanterns and swept tiled eaves.
   for(const [y,u] of [[deck,.388],[deck+1.59,.324]]){
     for(const k of [-1,1]){
       for(let j=-5;j<=5;j++){
         const z=j*L*u/5,x=k*(B-.22),lift=Math.pow(j/5,6)*.62
         if(Math.abs(j)<5){
           body.box(0x9e2520,x,y-.71+lift*.5,z,.126,1.92+lift,.126)
           body.line(brass,[x,y-.1,z],[x*.81,y+.22,z],.085)
         }
         if(j%2===0){
           const h=y-.31+lift
           body.box(brass,x*1.14,h+.282,z,.045,.51,.045)
           lamps.part(globe,0xfa3616,x*1.14,h,z,.42,.59,.42)
           lamps.part(globe,0xff8527,x*1.14,h,z,.433,.36,.433)
           for(const side of [-1,1])body.part(tube,brass,x*1.14,h+side*.28,z,.19,.075,.19)
           lamps.box(0xffc749,x*1.14,h-.37,z,.091,.156,.091)
         }
         if(j<5){
           const roof=(m:number,b:number)=>[k*b,y+.66-b*.168+Math.pow(m/5,6)*.62,m*L*u/5]
           body.face(0x155051,roof(j,0),roof(j+1,0),roof(j+1,B+.32),roof(j,B+.32))
           lamps.line(0xffbc42,roof(j,B+.32),roof(j+1,B+.32),.077)
           if(k>0)lamps.line(0xffbe5b,roof(j,0),roof(j+1,0),.059)
           body.line(0x427670,roof(j,0),roof(j,B+.32),.072)
           if(j===-5||j===4){
             const m=j===4?5:-5
             body.face(0x83191b,roof(m,0),roof(m,B+.32),[k*(B+.32),y+.08,m*L*u/5],[0,y+.08,m*L*u/5])
             lamps.line(0xffb03f,roof(m,0),roof(m,B+.32),.074)
             body.line(brass,[k*B,y+.13,m*L*u/5],[x,y-.48,m*L*u*.8/5],.115)
             const end=m*L*u/5
             for(const f of [.28,.71]){
               const px=k*f*B
               body.line(brass,[px,y+.96,end],[px,y+.14,end],.064)
               body.line(brass,[px,y+.14,end],[px,y-.19,end],.032)
               lamps.part(globe,0xff5418,px,y-.32,end,.32,.49,.32)
               lamps.box(0xffc15d,px,y-.59,end,.085,.134,.085)
             }
           }
         }
       }
     }
   }
 }else{
   if(!launch)level(deck+1.59,L*.13,3.37,5.51,1.34,ivory,0x84b9df)
   const z=-L*.218,stack=deck+(launch?0:1.55)
   body.part(tube,paint,0,stack+.63,z,1.27,1.35,1.57)
   body.part(tube,ink,0,stack+1.27,z,1.33,.25,1.64)
   body.part(tube,ivory,0,stack+.95,z,1.29,.19,1.59)
   for(const k of [-1,1]){
     const x=k*B*(launch?.78:.67),u=launch?deck:deck+1.59
     for(let j=0;j<=6;j++){
       const d=-L*(launch?.34:.24)+j*L*(launch?.051:.0405)
       body.line(ivory,[x,u,d],[x,u+.56,d],.037)
       if(j<6)for(const y of [.27,.56])body.line(ivory,[x,u+y,d],[x,u+y,d+L*(launch?.051:.0405)],.033)
     }
     for(const z of [-.25,-.1,.035,.16,.28]){
       body.part(tube,brass,k*.974*B,.62,L*z,.21,.066,.21,new T.Quaternion().setFromAxisAngle(axis,Math.PI/2))
       body.part(tube,ink,k*.985*B,.62,L*z,.152,.069,.152,new T.Quaternion().setFromAxisAngle(axis,Math.PI/2))
     }
   }
   for(const k of [-1,1])for(let i=-1;i<=1;i++){
     const x=k*(B*.87+.065)
     body.part(tyre,0xff591e,x,H+.89,i*L*.17,1.25,1.25,1.25,new T.Quaternion().setFromAxisAngle(axis,Math.PI/2))
     for(const sign of [-1,1])body.box(ivory,x,H+.89+sign*.288,i*L*.17,.17,.162,.109)
   }
 }
 const mast=deck+(wood?2.21:launch?1.58:2.9),z=L*.13
 body.line(ivory,[0,mast,z],[0,mast+1.74,z],.081,true)
 body.box(ivory,0,mast+1.04,z,1.47,.085,.12)
 body.part(globe,ivory,0,mast+.32,z+.67,.71,.64,.71)
 lamps.part(globe,0xff4440,0,mast+1.74,z,.16,.17,.16)
 for(const k of [-1,1]){
   const c=k>0?0xff3420:0x3fffb6
   lamps.part(globe,c,k*.68,mast+1.14,z,.18,.18,.18)
   body.line(ivory,[0,mast+1.36,z],[k*.98,mast-.09,z+.26],.028)
 }
 group.add(body.mesh(hullPaint),lamps.mesh(light),windows.mesh(glass))
 return group
}

export function harbour(scene:T.Scene,origin:{x:number,z:number}){
 const glass=cabins()
 const boats=fleet.map((_,i)=>vessel(i,glass))
 for(const boat of boats)scene.add(boat)
 return (s:number,t:number)=>{
   for(const [i,boat] of boats.entries()){
     const v=fleet[i],phase=i*2.7
     boat.visible=s>=4820&&s<5030+v.z+v.length
     if(!boat.visible)continue
     boat.position.set(origin.x+v.x,.046*Math.sin(t*1.71+phase),-origin.z-v.z)
     boat.rotation.set(.009*Math.cos(t*1.34+phase),Math.PI-v.heading,.016*Math.sin(t*1.08+phase),'YXZ')
   }
 }
}
