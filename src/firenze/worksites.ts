import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {center,ease,finish,level,type Dispatch} from './course'
import {isHazard} from './hazards'
import {ridge} from './roofs'
import {footprint} from './atelier'
import {random} from './paint'

// Build each rigid section once. Colour and grain live in vertex data,
// including the undersides seen on a slide.
function workshop(){
 const r=random(148024)
 const parts:T.BufferGeometry[]=[]
 const timber=0x87512f,cut=0xbf8656,dark=0x583524,iron=0x403839,cord=0xc39c64
 function add(g:T.BufferGeometry,c:number,x:number,y:number,z:number,angle=0){
   const p=g.attributes.position
   const tint=new T.Color(c),arr=new Float32Array(p.count*3)
   for(let i=0;i<p.count;i++){
     const m=.94+.085*Math.sin(127*p.getY(i)+53*p.getZ(i)+x)+.065*Math.cos(p.getX(i)*27+y)
     arr[i*3]=m*tint.r;arr[i*3+1]=m*tint.g;arr[i*3+2]=m*tint.b
   }
   g.setAttribute('color',new T.BufferAttribute(arr,3))
   g.rotateZ(angle);g.translate(x,y,z)
   parts.push(g)
 }
 function box(x:number,y:number,z:number,w:number,h:number,d:number,c=timber,a=0){
   add(new T.BoxGeometry(w,h,d,w>1?6:1,h>1?6:1),c,x,y,z,a)
 }
 function hoop(x:number,y:number,z:number,radius:number,thick:number,c:number,vertical=false){
   const g=new T.TorusGeometry(radius,thick,5,20)
   if(!vertical)g.rotateX(Math.PI/2)
   add(g,c,x,y,z)
 }
 const bake=()=>{
   const geo=mergeGeometries(parts)
   if(!geo)throw new Error('Assemblage de chantier invalide')
   for(const g of parts)g.dispose()
   parts.length=0
   return geo
 }
 function bricks(x:number,y:number,z:number,n:number){
   for(let j=0;j<n;j++)for(let i=-1;i<=1;i++){
     if(j===n-1&&i===1)continue
     const c=[0xb85935,0x96432b,0xcd7651,0xd78e58][Math.floor(r()*4)]
     add(new T.BoxGeometry(.393,.124,.51).rotateY((r()-.5)*.11),c,
       x+i*.406+(j%2-.5)*.12,y+.062+j*.129,z+r()*.046)
   }
 }
 // Dislodged clay caps resting on exposed, splintered battens.
 for(const side of [-1,1]){
   for(let j=0;j<3;j++){
     const tilt=side*(-.129+j*.029)
     box(side*1.41,.48-j*.116,j*.31-.28,3.06,.154,.24,j===0?dark:timber,tilt)
     for(let i=0;i<5;i++){
       if((i===1&&j===0&&side===1)||(j===2&&i===3))continue
       const x=side*(.24+i*.52),y=.48-j*.116+(x-side*1.41)*Math.tan(tilt)
       add(new T.CylinderGeometry(.14,.155,.48,10,1,true,0,Math.PI)
         .rotateZ(Math.PI/2).rotateX(-.11+.22*r()),[0x984329,0xd5804a,0xc45c31][i%3],
         x,y+.077,j*.31-.28,tilt)
     }
   }
   for(let k=0;k<4;k++){
     const top=.58-k*.086
     box(side*(.33+k*.76),(top-.78)/2,0,.146,top+.78,.73,dark)
     add(new T.BoxGeometry(.202,.112,1.39).rotateX(.46),timber,side*(.33+k*.76),top-.287,.23)
   }
   box(side*1.35,.215,.53,2.71,.131,.19,cut,-side*.094)
   box(side*1.41,-.09,.22,2.84,.517,.27,dark,-side*.094)
 }
 const rafters=bake()
 // Hinged ladder. Its lower heel stays on the trestle as the tip falls.
 for(const z of [-.305,.305]){
   box(1.875,0,z,3.75,.135,.094,timber)
   for(let j=0;j<10;j++){
     const x=.235+j*.362
     box(x,0,z,.113,.149,.106,cut)
     if(z>0)add(new T.CylinderGeometry(.028,.028,.76,8).rotateX(Math.PI/2),iron,x,0,0)
   }
 }
 for(let j=0;j<10;j++)box(.235+j*.362,0,0,.092,.084,.59,cut)
 for(const x of [.1,3.63])for(const z of [-.305,.305])box(x,0,z,.117,.15,.117,iron)
 const ladder=bake()
 for(const x of [-2.7,.42]){
   for(const z of [-.43,.43])box(x,-.16,z,.142,1.28,.12,dark)
   box(x,.48,0,.21,.128,1.026,cut)
 }
 const trestles=bake()
 for(const side of [-1,1]){
   for(const z of [-.46,.46]){
     box(side*3.04,1.66,z,.144,3.64,.148,timber)
     box(side*2.43,2.243,z,.106,1.806,.114,cut,side*.74)
     for(const h of [1.32,2.87])for(let i=0;i<4;i++)hoop(side*3.04,h+i*.042,z,.112,.024,cord)
   }
   box(side*3.04,1.44,0,.165,.143,1.33,dark)
   box(side*3.04,2.96,0,.145,.116,1.23,timber)
 }
 for(const z of [-.45,.45])box(0,1.318,z,6.53,.174,.159,dark)
 for(let j=-2;j<=2;j++)box(0,1.482,j*.25,6.41+r()*.21,.122,.236,j%2?timber:cut)
 box(0,2.92,-.46,6.35,.121,.11,timber)
 for(const x of [-2.22,1.92])bricks(x,1.543,-.12,3)
 const scaffold=bake()
 for(let j=-2;j<=2;j++){
   const x=j*1.136
   for(const z of [-.24,.24])box(x,.067,z,1.12,.132,.136,dark)
   box(x,.167,0,1.132,.068,.79,cut)
   bricks(x,.201,0,4+(j+2)%2)
   for(const side of [-1,1])box(x+side*.336,.39,.311,.037,.602,.037,cord)
   box(x,.167,.404,.78,.021,.022,iron)
 }
 for(let j=0;j<8;j++)add(new T.BoxGeometry(.24,.12,.17).rotateY(r()*3),0xa44b2e,r()*5-2.5,.063,.52+r()*.52)
 const masonry=bake()
 // Glazed oil jars in woven stands. The lip rolls inward into a dark neck.
 for(let j=0;j<4;j++){
   const x=-2.56+j*.904,h=[1.29,1.68,1.44,1.22][j],z=j%2?.13:-.11
   const c=[0x9f4b24,0x43736a,0xd99850,0x903f28][j]
   const profile=[[.22,0],[.32,.18],[.4,.51],[.39,.68],[.32,.77],[.149,.86],[.136,.96],[.194,.97],[.195,1],[.119,1],[.103,.86],[.01,.71]]
   add(new T.LatheGeometry(profile.map(([u,v])=>new T.Vector2(u,v*h)),18),c,x,0,z)
   hoop(x,.974*h,z,.18,.021,cut)
   for(const k of [.52,.56,.67])hoop(x,k*h,z,.399,.014,0xead6a1)
   for(let i=0;i<5;i++)hoop(x,.076+i*.057,z,.272+i*.022,.029,i%2?timber:cord)
   for(const side of [-1,1]){
     add(new T.TorusGeometry(.144,.031,6,14).scale(.82,1.46,1),c,x+.275*side,h*.79,z)
   }
 }
 const jars=bake()
 // A low produce cart tipped onto a broken shaft.
 for(const z of [-.39,.39]){
   for(let j=0;j<3;j++)box(-1.22,.321+j*.139,z,2.28,.116,.064,j%2?cut:timber,-.108)
   for(const x of [-2.24,-.26])box(x,.46-(x+1.22)*.108,z,.102,.573,.092,dark)
   hoop(-1.86,.441,z*1.38,.42,.046,dark,true)
   hoop(-1.86,.441,z*1.38,.455,.018,iron,true)
   for(let j=0;j<6;j++)box(-1.86,.441,z*1.38,.807,.039,.037,cut,j*Math.PI/6)
   box(.226,.196,z,.923,.108,.13,timber,-.306)
 }
 box(-1.22,.316,0,2.26,.092,.78,dark,-.108)
 for(let j=0;j<3;j++)box(-2.31,.45+j*.133,0,.079,.102,.76,cut)
 const fruit=[0xb7311e,0xe79926,0xa8ab37,0x782330]
 for(let j=0;j<72;j++){
   const x=r()*2.04-2.24
   add(new T.SphereGeometry(.089,7,5),fruit[j%4],x,.577+r()*.152-(x+1.22)*.108,r()*.626-.31)
 }
 const barrow=bake()
 // A builder's hoist. The short diagonal brace leaves the outside lane free.
 box(-2.61,1.94,0,.254,4.04,.267)
 box(-1.29,3.76,0,3.26,.19,.207,cut)
 box(-1.79,2.95,0,.143,2.26,.129,timber,-.78)
 for(const h of [.31,.76,2.22,3.59])box(-2.61,h,0,.3,.094,.3,iron)
 bricks(-2.04,0,0,8)
 add(new T.CylinderGeometry(.245,.245,.31,18).rotateX(Math.PI/2),dark,0,3.71,0)
 hoop(0,3.71,.161,.182,.046,cord,true)
 const crane=bake()
 add(new T.CylinderGeometry(.031,.031,2.02,8),cord,0,-1.01,0)
 hoop(0,-2.36,0,.435,.032,iron,true)
 add(new T.CylinderGeometry(.488,.366,.726,16),timber,0,-2.67,0)
 for(let i=0;i<3;i++)hoop(0,-2.35-i*.29,0,.49-i*.048,.045,iron)
 for(let i=0;i<10;i++)add(new T.SphereGeometry(.15,5,3).scale(1,.83,1.1),0x9e8d76,r()*.57-.28,-2.29,r()*.52-.26)
 const pail=bake()
 for(const z of [-.502,.502]){
   add(new T.CylinderGeometry(.562,.562,.104,24).rotateX(Math.PI/2),timber,0,0,z)
   hoop(0,0,z,.552,.032,iron,true)
   for(let i=0;i<5;i++)box(0,0,z*1.117,1.02,.087,.033,cut,i*Math.PI/5)
 }
 for(let i=0;i<15;i++)hoop(0,0,i*.063-.44,.423,.04,i%2?cord:cut,true)
 add(new T.CylinderGeometry(.119,.119,1.213,12).rotateX(Math.PI/2),iron,0,0,0)
 const reel=bake()
 return {rafters,ladder,trestles,scaffold,bricks:masonry,jars,barrow,crane,bucket:pail,reel}
}

// No uploads of geometry during play. A single main piece, optional
// support, loose fruit and a soft contact shadow per visible station.
export function worksites(scene:T.Scene,motion=true){
 const geo=workshop()
 const apple=new T.SphereGeometry(.089,8,6)
 const shadow=footprint()
 const pool=Array.from({length:6},()=>{
   const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true})
   mat.forceSinglePass=true
   const root=new T.Group()
   const prop=new T.Mesh(geo.ladder,mat),support=new T.Mesh(geo.crane,mat)
   const fruit=new T.InstancedMesh(apple,new T.MeshLambertMaterial({transparent:true}),12)
   for(let j=0;j<12;j++)fruit.setColorAt(j,new T.Color([0xecaa28,0xae3020,0x98a138][j%3]))
   fruit.frustumCulled=false
   const shade=new T.Mesh(shadow,new T.MeshBasicMaterial({transparent:true,vertexColors:true,color:0x331809,depthWrite:false,side:T.DoubleSide}))
   root.add(prop,support,fruit,shade);scene.add(root)
   return {root,prop,support,fruit,mat,shade}
 })
 const temp=new T.Object3D()
 return (g:Dispatch)=>{
   let used=0
   for(const [items,shift] of [[g.items,0],[g.upcoming,finish]] as const){
     if(shift&&g.s<shift-74)break
     let start=shift?0:g.firstVisible
     while(start>0&&items[start-1].s>=g.s-10)start--
     for(let i=start;i<items.length;i++){
       const o=items[i],at=o.s,k=o.kind,d=at+shift-g.s
       if(d>74)break
       if(d< -10||!isHazard(k))continue
       const {root,prop,support,fruit,mat,shade}=pool[used++]
       const side=o.lane||((at+g.variant+g.deliveries+Number(shift>0))%2?1:-1)
       const t=motion?-d/g.speed:0
       const age=motion&&o.impact?g.time-o.impact.time:10
       const hit=Math.sin(11*age)*Math.exp(-5*age)
       root.visible=true
       root.scale.x=side

       root.position.set(center(at),level(at)+ridge(at),-at-shift)
       const grade=level(at+.5)-level(at-.5)+ridge(at+.5)-ridge(at-.5)
       root.rotation.x=Math.atan(grade)
       mat.opacity=ease(d,74,57)*ease(d,-9,-6.8)
       prop.geometry=geo[k]
       prop.position.set(0,0,0);prop.rotation.set(0,0,0)
       support.visible=k==='ladder'||k==='bucket'
       support.position.y=0
       fruit.visible=k==='barrow'
       shade.material.opacity=.86*mat.opacity
       shade.position.set(o.lane?-1:0,.026,0)
       shade.scale.set(o.lane?2.45:3.71,1,.95)
       if(k==='ladder'){
         support.geometry=geo.trestles
         prop.position.set(-2.7,.61,0)
         prop.rotation.z=1.16*ease(-t,.56,1.68)+.064*Math.abs(Math.sin(17*(t+.56)))*ease(-t,.18,.56)*(t>-.56?1:0)+hit*.035
       }else if(k==='bucket'){
         support.geometry=geo.crane
         prop.position.y=3.71
         prop.rotation.z=-.29+.29*Math.cos(t*2.15)-hit*.14
         shade.position.x=-.96+1.6*Math.sin(prop.rotation.z)
       }else if(k==='reel'){
         const x=2.86*Math.tanh(t*1.04)
         prop.position.set(x,.59,0)
         prop.rotation.z=-x/.59
         shade.position.x=x;shade.scale.x=.85
       }else if(k==='barrow'){
         prop.rotation.z=hit*.047
         fruit.material.opacity=mat.opacity
         for(let j=0;j<12;j++){
           const u=ease(t,-2+j*.061,.64+j*.045)
           temp.position.set(-.34-j*.039+u*(.21+j*.108),
             .093+.272*(1-u)**5+.21*Math.abs(Math.sin(13*u))*(1-u)**3,
             (.09+u*(.76+(j%5)*.216))*(j%2?1:-1))
           temp.updateMatrix();fruit.setMatrixAt(j,temp.matrix)
         }
         fruit.instanceMatrix.needsUpdate=true
       }else if(k==='jars')prop.rotation.z=-hit*.068
       else if(k==='rafters'){
         prop.position.y=-.008-.071*ease(t,-1,-.38)
         prop.rotation.z=.047*ease(t,-1,-.38)
       }
     }
   }
   for(let i=used;i<pool.length;i++)pool[i].root.visible=false
 }
}
