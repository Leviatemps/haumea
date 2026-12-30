import * as T from 'three'

type Point=[number,number,number]
// Batch each entire rig as a single piece. The fourth channel describes
// how much of the wind or the sculling stroke reaches each vertex.
class Timber {
 private vertices:number[]=[]
 private colors:number[]=[]
 private flex:number[]=[]
 private indices:number[]=[]
 private color=new T.Color()
 panel(c:number,a:Point,b:Point,d:Point,e:Point,weight=[0,0,0,0]){
   const n=this.vertices.length/3
   this.vertices.push(...a,...b,...d,...e)
   this.color.setHex(c)
   for(let k=0;k<4;k++)this.colors.push(this.color.r,this.color.g,this.color.b)
   this.flex.push(...weight)
   this.indices.push(n,n+1,n+2,n,n+2,n+3)
 }
 spar(a:Point,b:Point,r:number,c:number,end=r,stroke=0,tip=stroke){
   const dir=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
   const x=new T.Vector3().crossVectors(dir,new T.Vector3(0,0,1))
   if(x.lengthSq()<.001)x.set(1,0,0)
   x.normalize()
   const y=new T.Vector3().crossVectors(dir,x)
   function point(p:Point,i:number,radius:number):Point{
     const u=radius*Math.cos(i*Math.PI/3),v=radius*Math.sin(i*Math.PI/3)
     return [p[0]+u*x.x+v*y.x,p[1]+u*x.y+v*y.y,p[2]+u*x.z+v*y.z]
   }
   for(let i=0;i<6;i++)this.panel(c,point(a,i,r),point(a,i+1,r),point(b,i+1,end),point(b,i,end),[stroke,stroke,tip,tip])
 }
 board(x:number,y:number,z:number,w:number,h:number,l:number,c:number){
   const a=x-w/2,b=x+w/2,d=y-h/2,e=y+h/2,f=z-l/2,g=z+l/2
   this.panel(c,[a,d,f],[a,e,f],[b,e,f],[b,d,f])
   this.panel(c,[b,d,g],[b,e,g],[a,e,g],[a,d,g])
   this.panel(c,[a,d,g],[a,e,g],[a,e,f],[a,d,f])
   this.panel(c,[b,d,f],[b,e,f],[b,e,g],[b,d,g])
   this.panel(c,[a,e,f],[a,e,g],[b,e,g],[b,e,f])
   this.panel(c,[a,d,g],[a,d,f],[b,d,f],[b,d,g])
 }
 // Rings of staves, hoops, cargo, and small turned parts.
 band(x:number,y:number,z:number,h:number,r:number,end:number,c:number,ratio=1){
   function point(i:number,height:number,radius:number):Point{
     const a=i*Math.PI/5
     return [x+radius*Math.cos(a),height,z+ratio*radius*Math.sin(a)]
   }
   for(let i=0;i<10;i++)this.panel(c,point(i,y,r),point(i,y+h,end),point(i+1,y+h,end),point(i+1,y,r))
 }
 finish(){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3))
   geo.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
   geo.setAttribute('flex',new T.Float32BufferAttribute(this.flex,1))
   geo.setIndex(this.indices);geo.computeVertexNormals()
   return geo
 }
}

const oak=0x875235,tar=0x412d25,rope=0xc39c66,ash=0xbd8250,iron=0x37332b
export function hull(){
 const m=new Timber()
 // A narrow stern, flared bow, overlapping strakes and an open bilge.
 const bands=[
   [-.38,.49,0x211d19],[-.018,.84,0x35231e],[.088,.89,0x593024],
   [.211,.94,0x82422a],[.224,.931,tar],[.361,.98,0x9c5e35],
   [.381,.97,tar],[.507,1,0x44332a],[.535,1,0xc68543],
   [.57,1.025,tar],[.613,1.025,0x65402c],[.613,.935,0xc88b53],
   [.51,.935,oak],[.12,.8,0x533428]
 ]
 function frame(i:number,side:number,j:number):Point{
   const t=i/9-1,r=t*t
   const w=1-.79*r-.17*r*r-.023*t
   return [side*w*bands[j][1],bands[j][0]+r*(.254+.07*t),t*(3.18+bands[j][0]*.23)]
 }
 for(let i=0;i<18;i++){
   for(const side of [-1,1]){
     for(let j=1;j<bands.length;j++)m.panel(bands[j][2],frame(i,side,j-1),frame(i+1,side,j-1),frame(i+1,side,j),frame(i,side,j))
     if(i>1&&i<17&&i%2===0)m.spar(frame(i,side,13),frame(i,side,12),.046,0x66412a)
   }
   m.panel(i%2?0x69432b:0x815134,frame(i,-1,13),frame(i,1,13),frame(i+1,1,13),frame(i+1,-1,13))
   if(i<3||i>14)m.panel(i%2?oak:ash,frame(i,-1,11),frame(i,1,11),frame(i+1,1,11),frame(i+1,-1,11))
 }
 for(const d of [-1,1]){
   const i=d===1?18:0
   for(let j=1;j<11;j++)m.panel(oak,frame(i,-1,j-1),frame(i,1,j-1),frame(i,1,j),frame(i,-1,j))
   m.spar([0,-.17,d*3.1],[0,d===1?1.18:.93,d*3.43],.089,tar,.06)
   m.spar([0,.71,d*2.7],[0,.91,d*2.7],.061,tar)
   m.board(0,.886,d*2.7,.32,.052,.082,iron)
   for(let j=0;j<3;j++)m.band(0,.73+.03*j,2.7*d,.032,.091,.092,rope)
 }
 for(const z of [-1.04,1.65]){
   m.board(0,.5,z,1.84-z*z*.135,.077,.32,ash)
   for(const side of [-1,1])m.board(side*(.81-z*z*.068),.545,z,.044,.018,.044,iron)
 }
 return m.finish()
}

function cask(m:Timber,x:number,z:number,y:number,r:number){
 m.band(x,y,z,r*1.22,r*.84,r,0x925332)
 m.band(x,y+r*1.22,z,r*1.22,r,.84*r,0xb27645)
 m.band(x,y+r*2.44,z,.002,r*.84,.001,ash)
 for(const t of [.22,.94,1.54,2.15]){
   const w=r*(1.027-.13*Math.abs(t-1.22))
   m.band(x,y+t*r,z,.053,w,w,iron)
 }
}
function boatman(m:Timber,sail:boolean){
 const skin=0xbc764e,shirt=0xe6c79a,vest=sail?0x44615e:0x99432c
 for(const d of [-1,1]){
   const z=-1.72+d*.17
   m.board(d*.18,.34,z,.15,.13,.29,tar)
   m.spar([d*.18,.37,z],[d*.167,.72,z+.05],.064,0x503428,.093)
   m.spar([d*.167,.72,z+.05],[d*.117,1.09,-1.7],.092,0x52473b,.127)
 }
 m.band(0,.98,-1.71,.23,.269,.182,vest,.82)
 m.band(0,1.21,-1.71,.36,.19,.246,vest,.74)
 m.band(0,1.19,-1.71,.061,.215,.21,tar,.83)
 m.band(0,1.57,-1.71,.064,.248,.082,shirt,.75)
 m.band(0,1.618,-1.687,.219,.087,.134,skin,1.11)
 m.band(0,1.707,-1.738,.174,.144,.123,tar)
 m.band(0,1.819,-1.721,.051,.172,.177,sail?0x962e21:0x553320)
 m.band(0,1.87,-1.721,.085,.177,.006,sail?0xa73a26:0x7d4830)
 // The hands share a stroke with the oar. The boatman on the lateen
 // boat instead holds a sheet running to the clew.
 for(const d of [-1,1]){
   const hand:Point=sail?[d*.095,1.27,-1.31]:[.022+d*.118,1.11-d*.065,-1.39]
   const elbow:Point=[d*.301,1.23,-1.56]
   m.spar([d*.194,1.51,-1.715],elbow,.113,shirt,.072,0,sail?0:-.32)
   m.spar(elbow,hand,.067,skin,.049,sail?0:-.32,sail?0:-1)
 }
 if(!sail){
   m.spar([.785,.51,-1.39],[.785,.76,-1.39],.035,tar)
   m.spar([-.19,1.22,-1.39],[1.87,.016,-1.39],.035,ash,.05,-1.24,1.15)
   m.spar([1.87,.016,-1.39],[2.43,-.315,-1.39],.062,oak,.102,1.15,1.8)
 }
}

export function rig(kind:number){
 const m=new Timber()
 // A short afterdeck for the steersman.
 m.board(0,.231,-1.7,1.06,.094,1.07,oak)
 if(kind===0){
   m.spar([0,.13,.44],[0,4.87,.44],.083,oak,.048)
   m.spar([1.18,1.22,2.52],[-1.28,5.36,-1.74],.055,ash,.036)
   for(const d of [-1,1])m.spar([0,4.69,.44],[d*.94,.59,-.41],.013,tar)
   m.spar([0,4.69,.44],[-1.02,4.89,-1.29],.018,rope)
   m.spar([1.18,1.22,2.52],[0,.92,2.7],.016,tar)
   m.spar([-2.08,1.21,-1.95],[0,1.27,-1.31],.013,tar)
   // Sewn linen gores. All three corners and the leading yard are fixed.
   function canvas(i:number,j:number):Point{
     const u=i/16,v=j/9
     const x=1.114-2.31*u,y=1.254+3.89*u,z=2.41-4*u
     const belly=Math.sin(v*Math.PI)*(1-u*.68)*.78
     return [x+(-2.08-x)*v+belly,y+(1.21-y)*v-.16*belly,z+(-1.95-z)*v-.41*belly]
   }
   // Reserve the range from 4 upwards for canvas, separate from the signed oar stroke.
   const flex=(i:number,j:number)=>4+Math.sin(Math.PI*j/9)*(1-i/23)
   for(let i=0;i<16;i++)for(let j=0;j<9;j++){
     const tone=j===0||i===15?0xd4b489:i===0?0xc68a54:i%2?0xffebc3:0xf9dfb1
     m.panel(tone,canvas(i,j),canvas(i+1,j),canvas(i+1,j+1),canvas(i,j+1),
       [flex(i,j),flex(i+1,j),flex(i+1,j+1),flex(i,j+1)])
   }
   m.panel(0x9b2e20,[0,4.87,.44],[1.02,4.93,.19],[1.31,4.75,.15],[0,4.62,.44],[4,6,6,4])
   cask(m,.41,-.43,.17,.27)
   boatman(m,true)
 }else if(kind===1){
   for(const side of [-1,1]){
     cask(m,side*.356,.07,.155,.334)
     cask(m,side*.339,.8,.18,.298)
   }
   m.board(0,.47,-.53,1.32,.56,.452,oak)
   for(const x of [-.56,0,.56])m.board(x,.48,-.53,.082,.611,.505,ash)
   boatman(m,false)
 }else{
   // A narrow fishing boat with stowed sweeps and wicker creels.
   for(const d of [-1,1]){
     m.spar([d*.54,.563,-1.91],[d*.54,.623,1.9],.042,ash)
     m.board(d*.54,.642,2.123,.17,.066,.58,oak)
   }
   for(const [x,z,r] of [[-.27,.8,.36],[.36,.34,.29],[-.26,-.35,.285]]){
     m.band(x,.163,z,.45,r*.69,r,0xba874b)
     m.band(x,.61,z,.026,r*1.06,r*1.06,rope)
     m.band(x,.62,z,.014,r,.001,tar)
     for(let i=0;i<4;i++)m.band(x,.25+i*.098,z,.027,r*(.79+.065*i),r*(.79+.065*i),oak)
   }
 }
 return m.finish()
}
