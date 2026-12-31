import {horseLook} from './reactions'
import type {StreetSounds} from './sound'
import {portraits,surface} from './surfaces'
import {jolts} from './responses'
import {visage,bonnet,footprint} from './atelier'
import * as T from 'three'
import {crossings,cartAxle,cartHalfLength,center,level,ease,type Dispatch} from './course'

// A single rig serves all nine crossings. Local +Z points along the shafts.
export function traffic(scene:T.Scene,motion=true,sounds?:StreetSounds){
 const rig=new T.Group()
 scene.add(rig)
 const paint=new T.MeshStandardMaterial({roughness:.8,transparent:true})
 const detailed=paint.clone();detailed.vertexColors=true
 const parts:T.InstancedMesh[]=[]
 function batch(geometry:T.BufferGeometry,capacity:number){
   const b=new T.InstancedMesh(geometry,geometry.hasAttribute('color')?detailed:paint,capacity)
   b.frustumCulled=false;b.receiveShadow=true;b.castShadow=false
   b.instanceMatrix.setUsage(T.DynamicDrawUsage)
   parts.push(b);rig.add(b)
   return b
 }
 const face=batch(visage(),1),cap=batch(bonnet(),1)
 const portrait=portraits(face)
 const hide=batch(new T.SphereGeometry(1,20,14),48)
 const fur=surface(0);fur.transparent=true;hide.material=fur
 const sphere=batch(new T.SphereGeometry(1,14,10),140)
 const cube=batch(new T.BoxGeometry(2,2,2),100)
 const rim=batch(new T.TorusGeometry(.575,.049,7,32),8)
 const rod=batch(new T.CylinderGeometry(1,1,2,10),100)
 const temp=new T.Object3D(),color=new T.Color(),up=new T.Vector3(0,1,0),direction=new T.Vector3()
 const bounce=new T.Matrix4(),payload=new T.Matrix4(),rot=new T.Euler()
 let support:T.Matrix4|undefined
 function put(b:T.InstancedMesh,c:number){
   temp.updateMatrix()
   if(support)temp.matrix.premultiply(support)
   b.setMatrixAt(b.count,temp.matrix);b.setColorAt(b.count++,color.setHex(c))
 }
 function shape(b:T.InstancedMesh,c:number,x:number,y:number,z:number,w:number,h:number,l:number,rx=0,ry=0,rz=0){
   temp.position.set(x,y,z);temp.scale.set(w,h,l);temp.rotation.set(rx,ry,rz)
   put(b,c)
 }
 function bar(c:number,x:number,y:number,z:number,u:number,v:number,w:number,r:number){
   temp.position.set((x+u)/2,(y+v)/2,(z+w)/2)
   direction.set(u-x,v-y,w-z)
   temp.scale.set(r,direction.length()/2,r)
   temp.quaternion.setFromUnitVectors(up,direction.normalize())
   put(rod,c)
 }
 const wood=0x8e4821,oak=0xc67c3c,black=0x261922,brass=0xffbe55,leather=0x562719
 const linen=0xffe6bc
 const coats=[0x67523d,0x405e56,0x85402e,0x244864,0x7d673c]
 const hems=[0x57352b,0x8e352b,0xdfc79c,0x39332e]
 const dye=[0x8c3832,0xc09248,0x4e6766,0xcdb488,0x432c3c]
 // The sun map is cached for several metres. Never stamp moving carts
 // into it. These contact lobes travel with the axle and trotting hooves.
 const shadow=new T.MeshBasicMaterial({color:0x241926,vertexColors:true,transparent:true,depthWrite:false})
 const shade=new T.InstancedMesh(footprint(),shadow,10)
 shade.frustumCulled=false;shade.instanceMatrix.setUsage(T.DynamicDrawUsage);rig.add(shade)
 function contact(x:number,z:number,w:number,d:number){
   temp.position.set(x,.023,z);temp.scale.set(w,1,d);temp.rotation.set(0,0,0)
   temp.updateMatrix()
   shade.setMatrixAt(shade.count++,temp.matrix)
 }
 function wagon(travel:number,stop:number,age:number,approach:number,person:number,time:number){
   const {pitch,roll,lift,kick}=jolts(travel,stop,age)
   // The axle does not bounce. The bed rocks about it and the freight
   // reacts a little later against the side rails.
   bounce.makeRotationFromEuler(rot.set(pitch,0,roll))
   bounce.elements[12]=-.62*bounce.elements[4]
   bounce.elements[13]=.62+lift-.62*bounce.elements[5]
   bounce.elements[14]=-.62*bounce.elements[6]
   payload.makeTranslation(kick*.32,Math.abs(kick)*.53,kick*.69).premultiply(bounce)
   support=motion?bounce:undefined
   const accent=coats[person%coats.length],hat=hems[(person>>>6)%hems.length]
   const hair=[0x432519,0xb5a991,0x61331f,0x25201e,0x7c6d5f][person%5]
   const skin=[0xc28055,0xd39872,0xaa6548,0xe6ac82][(person>>>4)%4]
   shape(cube,wood,0,.72,0,.71,.084,cartHalfLength)
   support=undefined
   bar(black,-1,.62,0,1,.62,0,.097)
   for(const side of [-1,1]){
     support=undefined
     const x=.84*side
     shape(rim,black,x,.62,0,1,1,1,0,Math.PI/2)
     shape(rim,oak,x,.62,0,.918,.918,1,0,Math.PI/2)
     shape(sphere,brass,x*1.14,.62,0,.079,.12,.12)
     for(let j=0;j<6;j++){
       const a=travel/.624+j*Math.PI/6
       shape(cube,wood,x,.62,0,.044,.539,.026,a)
     }
     support=motion?bounce:undefined
     for(let j=0;j<3;j++){
       shape(cube,j===1?wood:oak,side*.694,.872+j*.154,0,.045,.069,1.12)
       shape(cube,j===1?wood:oak,0,.872+j*.154,side*1.08,.67,.069,.056)
     }
     for(const z of [-1,0,1]){
       shape(cube,leather,side*.75,1,z,.03,.35,.055)
       shape(sphere,brass,side*.784,1.19,z,.015,.022,.022)
     }
     bar(wood,side*.59,.69,.19,side*.46,1.09,2.89,.044)
     for(const z of [-.82,.81]){
       shape(cube,black,side*.744,.999,z,.013,.234,.038)
       for(const y of [.84,1.187])shape(sphere,oak,side*.76,y,z,.011,.021,.021)
     }
   }
   support=motion?payload:undefined
   if(stop%3===1){
     // Grain in tied sacks, their bases resting on the cart bed.
     for(const d of [-1,1])for(let j=0;j<3;j++){
       const z=-.778+j*.46,x=d*.313,h=.411+.054*Math.sin(j+stop*d)
       const canvas=j%2?0xc0a37c:0xe9d2a4
       shape(sphere,canvas,x,.797+h,z,.327,h,.267,0,0,.074*d)
       shape(sphere,canvas,x-.035*d,.859+h*2,z,.101,.104,.082)
       shape(sphere,leather,x-.033*d,.793+h*2,z,.091,.029,.074)
     }
   }else if(stop%3===0){
     for(let j=0;j<6;j++){
       const y=.976+.308*Math.floor(j/3),z=-.813+(j%3)*.338
       shape(sphere,dye[(j+stop)%dye.length],0,y,z,.71,.18,.172)
       for(const d of [-1,1])shape(sphere,leather,d*.33,y,z,.027,.165,.16)
     }
   }else{
     // Two slatted boxes with nailed corner braces.
     for(let j=0;j<2;j++){
       const z=-.663+.701*j
       for(let row=0;row<5;row++)
         shape(cube,row%2?oak:0xab6739,0,.88+row*.152,z,.598,.072,.337)
       for(const k of [-1,1])for(const side of [-1,1]){
         shape(cube,wood,side*.606,1.186,z+k*.269,.029,.386,.046)
         shape(sphere,black,side*.636,1.491,z+k*.269,.012,.02,.02)
       }
     }
   }
   support=motion?bounce:undefined
   // Seated carter with a bicolour cap, belt and reins.
   shape(cube,wood,0,1.34,.73,.77,.063,.32)
   shape(sphere,accent,0,1.72,.69,.242,.405,.185,-.11)
   shape(sphere,leather,0,1.59,.70,.244,.064,.186)
   shape(sphere,linen,0,2.03,.68,.197,.064,.17)
   const h=2.19+.008*Math.cos(travel*7.72)+(motion?.51*kick:0)
   shape(sphere,skin,0,2.065,.702,.069,.083,.069)
   const notice=approach*(.09+.071*(person%6))
   const grey=person%5===1||person%5===4
   const blink=motion?Math.max(0,Math.cos(time*(1.16+.095*stop)+stop))**432:0
   if(portrait){
     portrait.setXYZW(0,grey?2:0,blink,0,(person%17-8)/17)
     portrait.needsUpdate=true
   }
   shape(face,skin,0,h,.71,1+.03*(person%4),1.015+.025*(person%3),1,0,notice)
   shape(sphere,hair,0,h+.033,.667,.114,.117,.102)
   shape(cap,hat,0,h+.066,.71,1.05+.048*(person%4),.84+(person%3)*.2,1.08,0,notice,person%2?.109:-.127)
   if(person%3!==0)shape(sphere,hair,.071*Math.sin(notice),h-.102,.71+.071*Math.cos(notice),.068,person%2?.071:.038,.042,0,notice)
   shape(sphere,brass,0,1.59,.898,.046,.039,.017)
   for(const d of [-1,1]){
     shape(sphere,skin,d*.104,h-.011,.71,.019,.034,.021)
     if(!portrait){
       shape(sphere,linen,d*.043,h+.008,.802,.021,.009,.008)
       shape(sphere,black,d*.043,h+.008,.81,.008,.009,.005)
       shape(sphere,black,d*.042,h+.027,.81,.028,.007,.006,0,0,-.08*d)
     }
     shape(sphere,hair,d*.087,h+.029,.684,.029,.071,.071)
     bar(brass,d*.106,1.991,.829,0,1.898,.866,.012)
     bar(black,d*.13,1.44,.69,d*.16,1.42,1.24,.103)
     bar(leather,d*.16,1.42,1.24,d*.16,1.02,1.26,.084)
     shape(sphere,leather,d*.16,1,1.32,.095,.086,.173)
     shape(sphere,linen,d*.244,1.835,.76,.107,.194,.118,-.43)
     // A driver takes up one rein when the courier draws near.
     const gather=motion?(d===1?1:.59)*Math.abs(notice)+.21*Math.sin(travel*3.86+d*.42):0
     const wrist=1.76+.08*gather,grip=1.14-.09*gather
     bar(linen,d*.24,1.69,.84,d*.152,wrist,grip,.071)
     shape(sphere,skin,d*.152,wrist,grip,.066,.059,.071)
     bar(leather,d*.15,wrist,grip,d*.31,1.59,2.07,.014)
     // Save each moving hand's rein guide until the bit is positioned.
     guides[d<0?0:1].set(d*.31,1.59,2.07)
     if(support)guides[d<0?0:1].applyMatrix4(support)
   }
 }
 const guides=[new T.Vector3(),new T.Vector3()]
 const neck=new T.Matrix4(),origin=new T.Matrix4(),bit=new T.Vector3()
 function horse(travel:number,coat:number,notice:ReturnType<typeof horseLook>,side:number){
   const phase=travel*3.86,bob=.035*Math.cos(phase*2),head=.046*Math.sin(phase*2)
   const mane=coat===0xbda991?0x564137:black
   shape(hide,coat,0,1.24+bob,2.35,.383,.442,.873)
   shape(hide,coat,0,1.26+bob,1.835,.415,.452,.51)
   shape(hide,coat,0,1.28+bob,2.88,.386,.524,.436)
   shape(hide,coat,0,1.765+bob,3.035,.297,.689,.357,.33)
   for(let i=0;i<7;i++)shape(sphere,mane,0,1.7+i*.105+bob,2.657+i*.049,.101,.207,.135,.38)
   shape(sphere,leather,0,1.265+bob,2.48,.406,.473,.101)
   shape(sphere,leather,0,1.34+bob,2.92,.403,.5,.068,.28)
   // The bit, eyes, ears and bridle turn together around the neck.
   // In the cart's frame the approaching runner is on the -side axis.
   const h=2.24+head
   neck.makeRotationFromEuler(rot.set(-notice.lift,-side*notice.turn,0,'YXZ'))
   neck.setPosition(0,1.94+bob,3.18).multiply(origin.makeTranslation(0,-1.94-bob,-3.18))
   support=neck
   shape(hide,coat,0,h,3.399,.225,.327,.349,-.25)
   shape(hide,coat,0,h-.172,3.68,.176,.204,.387,.65)
   shape(sphere,0x453132,0,h-.366,3.909,.192,.166,.197,.38)
   shape(sphere,linen,0,h+.016,3.704,.057,.091,.26,.81)
   shape(sphere,leather,0,h-.284,3.789,.209,.191,.057,.7)
   for(const d of [-1,1]){
     support=neck
     const ear=notice.ear*(d===-side?1:.42)
     shape(hide,coat,d*.144,h-.058,3.407,.111,.156,.171)
     shape(hide,coat,d*.126,h+.331,3.287,.073,.178,.068,-.16+ear*.22,0,-d*(.2+ear))
     shape(sphere,mane,d*.13,h+.342,3.338,.042,.113,.031,-.16+ear*.22,0,-d*(.2+ear))
     shape(sphere,black,d*.191,h+.04,3.542,.033,.043,.039)
     shape(sphere,linen,d*.217,h+.051,3.552,.01,.011,.011)
     shape(sphere,black,d*.129,h-.36,4.031,.04,.034,.054)
     bar(leather,d*.207,h+.23,3.29,d*.199,h-.297,3.799,.023)
     support=undefined
     bit.set(d*.182,h-.302,3.78).applyMatrix4(neck)
     bar(leather,bit.x,bit.y,bit.z,d*.38,1.18+bob,2.82,.024)
     shape(sphere,brass,d*.399,1.25+bob,2.891,.048,.083,.086)
     bit.set(d*.208,h-.288,3.799).applyMatrix4(neck)
     const guide=guides[d<0?0:1]
     bar(leather,guide.x,guide.y,guide.z,bit.x,bit.y,bit.z,.014)
     shape(sphere,brass,bit.x,bit.y,bit.z,.029,.052,.054)
     // Diagonal trot. Each hoof sweeps back during contact and lifts on return.
     for(const front of [-1,1]){
       const p=phase+(d===front?0:Math.PI),x=d*.206
       const base=2.36+front*.552,step=Math.asin(.98*Math.sin(p))*.31
       const lift=.243*Math.max(0,Math.cos(p)),hoof=base+step
       const knee=base+step*.48+front*(.097+lift*.61)
       shape(hide,coat,x,1.016+bob,base,.164,.371,.21,step*-.43)
       bar(coat,x,1+bob,base,x,.539+lift*.45,knee,.109)
       shape(hide,coat,x,.539+lift*.45,knee,.112,.128,.116)
       bar(front===1?mane:coat,x,.539+lift*.45,knee,x,.152+lift,hoof,.067)
       shape(sphere,linen,x,.186+lift,hoof,.082,.084,.093)
       shape(sphere,black,x,.086+lift,hoof+.026,.098,.087,.132)
       const contactScale=1-lift*2.9
       contact(x,hoof+.026,.195*contactScale,.248*contactScale)
     }
   }
   for(let j=0;j<6;j++)shape(sphere,mane,.087*Math.sin(phase-j*.31),1.42-.14*j+bob,1.405-.057*j,.116,.216,.12,.38)
 }
 return (g:Dispatch)=>{
   rig.visible=false
   for(let i=g.firstVisible-2;i<g.items.length;i++){
     if(i<0)continue
     const o=g.items[i],remaining=o.s-g.s
     if(remaining>59)break
     if(o.kind!=='cart'||remaining< -2.6)continue
     rig.visible=true
     const travel=cartAxle(remaining),direction=-o.lane
     rig.position.set(center(o.s)+direction*travel,level(o.s),-o.s)
     const velocity=(cartAxle(remaining-.5)-cartAxle(remaining+.5))*g.speed
     sounds?.cart(rig.position.x-center(g.s,g.branch)-g.x,remaining,velocity)
     rig.rotation.y=direction*Math.PI/2
     paint.opacity=ease(remaining,-2.6,-1)*ease(remaining,59,48)
     face.material instanceof T.Material&&(face.material.opacity=paint.opacity)
     fur.opacity=detailed.opacity=paint.opacity
     shadow.opacity=paint.opacity*.88
     shade.count=0
     contact(0,0,1.19,1.6)
     contact(0,2.38,.79,1.53)
     for(const side of [-1,1])contact(side*.84,0,.23,.49)
     contact(-direction*.77,-direction*.53,1.29,1.71)
     contact(-direction*.85,2.39-direction*.59,.78,1.56)
     for(const b of parts)b.count=0
     const age=motion&&o.impact?g.time-o.impact.time:10
     const person=Math.imul(o.s^(g.variant+g.deliveries),0x6d2b79f5)>>>0
     wagon(travel,crossings.indexOf(o.s),age,direction*ease(remaining,18,3),person,g.time)
     support=undefined
     const dx=rig.position.x+direction*3.4-center(g.s,g.branch)-g.x
     const notice=horseLook(person,motion?remaining/g.speed:2,dx)
     horse(travel,[0x8d4227,0xbda991,0x583228][o.s%3],notice,direction)
     shade.instanceMatrix.needsUpdate=true
     for(const b of parts){b.instanceMatrix.needsUpdate=true;b.instanceColor!.needsUpdate=true}
     return
   }
 }
}
