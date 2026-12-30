import {portraits,surface} from './surfaces'
import type {Item} from './course'
import {capelet,strawHat,footprint,garment,weave,border,apron,bonnet,doublet,gown,sleeve,visage} from './atelier'
import {footfall,knee} from './stride'
import type {Wildlife} from './wildlife'
import * as T from 'three'
import {workshops,population,merchants,firstMarket,type Resident} from './quarter'
import {circle,transaction,wardrobe,exchange,figure,yieldStep,flinch} from './encounters'
import {center,ease,finish,offset,level,kmh} from './course'
import {ground} from './roofs'

export const terraces=[[-1,4],[1,19],[-1,36],[1,110],[-1,137],[1,467],[-1,525],[1,566]]

// All villagers and birds use a few shared draws, including the moving limbs.
export function streetLife(scene:T.Scene){
 const material=new T.MeshLambertMaterial({side:T.DoubleSide})
 const tailored=new T.MeshLambertMaterial({vertexColors:true})
 const pivot=new T.Matrix4().makeTranslation(0,-.99,0)
 const batches:T.InstancedMesh[]=[]
 const pen=new T.Object3D(),body=new T.Object3D()
 function batch(geometry:T.BufferGeometry,capacity:number,fabric:T.Material=geometry.hasAttribute('color')?tailored:material){
   const b=new T.InstancedMesh(geometry,fabric,capacity)
   b.instanceMatrix.setUsage(T.DynamicDrawUsage)
   b.frustumCulled=false;b.receiveShadow=true
   batches.push(b);scene.add(b)
   return b
 }
 const round=batch(new T.SphereGeometry(1,9,6),1750)
 const box=batch(new T.BoxGeometry(2,2,2),280)
 const cylinder=batch(new T.CylinderGeometry(.86,1,2,10),340)
 const skirt=batch(gown(),40),tunic=batch(doublet(),56)
 const face=batch(visage(),26),sleeves=batch(sleeve(),280),cap=batch(bonnet(),36)
 const wrap=batch(capelet(),40),brim=batch(strawHat(),40)
 const portrait=portraits(face)
 const hem=batch(border(),32),pinafore=batch(apron(),32)
 const wool=new T.MeshLambertMaterial({vertexColors:true,map:weave(false),side:T.DoubleSide})
 const silk=new T.MeshLambertMaterial({vertexColors:true,map:weave(true),side:T.DoubleSide})
 const smock=batch(garment('smock'),52,wool),mantle=batch(garment('mantle'),42,silk)
 const robe=batch(garment('overgown'),44,silk),hood=batch(garment('hood'),40,wool)
 const shadow=batch(footprint(),64,new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}))
 // Feed both knees to the two longer cuts. The loose lower panels bend
 // independently while the waist remains attached to the torso.
 function fit(b:T.InstancedMesh){
   const attr=new T.InstancedBufferAttribute(new Float32Array(b.instanceMatrix.count*2),2)
   attr.setUsage(T.DynamicDrawUsage);b.geometry.setAttribute('strideZ',attr)
   const mat=(b.material as T.MeshLambertMaterial).clone()
   mat.onBeforeCompile=shader=>{
     shader.vertexShader='attribute vec2 strideZ;\n'+shader.vertexShader.replace('#include <begin_vertex>', `
       #include <begin_vertex>
       float leading=mix(strideZ.x,strideZ.y,smoothstep(-.075,.075,position.x));
       float forward=smoothstep(-.01,.12,position.z);
       float knee=mix(min(leading,0.),max(leading,0.),forward);
       transformed.z+=knee*clamp((.97-position.y)*2.12,0.,1.)*smoothstep(.0,.11,abs(position.z));
     `)
   }
   b.material=mat
   return attr
 }
 const robeBend=fit(robe),smockBend=fit(smock)
 const wingShape=new T.Shape()
 wingShape.moveTo(-.05,0);wingShape.lineTo(.18,-.094);wingShape.lineTo(.393,.068)
 for(let j=8;j>=0;j--)wingShape.lineTo(.036*j,.095+.04*Math.sin(j*.44)+.019*(j%2))
 const fur=batch(new T.SphereGeometry(1,18,12),192,surface(0))
 const feathers=batch(new T.SphereGeometry(1,14,10),192,surface(1))
 const ears=batch(new T.ConeGeometry(1,2,10),36,surface(0))
 const plume=surface(1);plume.side=T.DoubleSide
 const wingGeo=new T.ShapeGeometry(wingShape)
 const uv=wingGeo.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getY(i)+.1)*3.9,.88-uv.getX(i)*2.1)
 const wing=batch(wingGeo,80,plume)
 const torso=new T.Matrix4(),mat=new T.Matrix4(),color=new T.Color()
 function part(b:T.InstancedMesh,c:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
   pen.position.set(x,y,z);pen.scale.set(w,h,d)
   pen.rotation.set(rx,ry,rz,b===wing?'ZXY':'YXZ');pen.updateMatrix()
   mat.multiplyMatrices(body.matrix,pen.matrix)
   b.setMatrixAt(b.count,mat);b.setColorAt(b.count++,color.setHex(c))
 }
 const cream=0xffe6bf,brass=0xd79842,leather=0x66341f
 type Actor={x:number,s:number,i:number,side:number,platform?:number,balcony?:number,role?:string}&Partial<Pick<Resident,'activity'|'pace'|'alert'|'space'|'part'|'fabric'|'load'|'stroll'>>
 const locals:Actor[]=[]
 for(const [index,[side,s]] of terraces.entries()){
   for(const k of [0,1]){
     locals.push({x:side*(5.78+.22*k),s:s-3+3*k,i:index+k+1,side,balcony:ground(s,4)-.28})
   }
 }
 const quayStart=locals.length
 for(const s of [222,237,343,357,374])locals.push({x:6.48,s,i:s%9,side:1})
 const quayEnd=locals.length
 for(const [i,w] of workshops.entries()){
   locals.push({x:w.x,s:w.s,i:i*2+1,side:w.side,role:w.weaver?'weaver':'carpenter'})
   if(i%2===0)locals.push({x:w.x+w.side*.48,s:w.s+2.22,i:i+2,side:w.side,role:'apprentice',fabric:w.weaver,platform:w.y})
 }
 let actors:Actor[]=[],currentSeed:number|undefined
 function populate(seed:number,route?:Item[]){
   currentSeed=seed
   const staff=merchants(seed)
   // Change the people at fixed workstations too, without moving the stalls.
   const residents:Actor[]=locals.map((a,j)=>({...a,i:(Math.imul(seed+31*j,2246822519)>>>16)+a.i}))
   for(let j=0;j<terraces.length*2;j+=2){
     const first=residents[j],second=residents[j+1]
     if(wardrobe(first.i).habit<3){
       first.s+=1.36;second.s-=.38
       const parts=circle([first,second].map(({x,s})=>({x,s})),'chat',()=>wardrobe(first.i).tone/13)
       first.part=parts[0];second.part=parts[1]
       first.activity=second.activity='talk'
     }
   }
   // The flat quay has room for a solitary walk along the river
   // and a pair stopping by the parapet before the bridge.
   for(const a of residents.slice(quayStart,quayEnd)){
     const dress=wardrobe(a.i)
     a.role='walker'
     if(a.s===343||a.s===222&&dress.habit===1){
       a.activity='talk'
       const b:Actor={...a,x:5.52,s:a.s+.82,i:a.i+173}
       const parts=circle([a,b].map(({x,s})=>({x,s})),'chat',()=>dress.dyer/9)
       a.part=parts[0];b.part=parts[1];residents.push(b)
     }else if(a.s===357||a.s===222||a.s===374&&dress.habit>1){
       a.activity='pass';a.stroll=true;a.space=4.15+dress.sash*.56
       a.x=a.space;a.pace=(dress.hat%2?1:-1)*(.68+dress.habit*.055)
     }
   }
   actors=residents.concat(firstMarket(seed),staff,population(seed,staff,route)).sort((a,b)=>a.s-b.s)
 }
 const dyes=[0x772b2a,0x245856,0x2d4565,0x753647,0x6d7036,0x994923,0x463558,0x37534c,0x834326,0x274264,0xb38952,0x798365,0x866779]
 const homespun=[0x786952,0x927157,0x62544b,0x85745a,0x625d54,0x726454,0x665144,0x65706b,0x96634a,0x5e676e,0x78615e,0xa69a7a,0x626944]
 const velvet=[0x801839,0x253d78,0x125254,0x5e2044,0x1d483c,0x912724,0x754685,0x31758a,0xb07932,0x404278,0x8c4850,0x8e552b,0x4c2845]
 const hairColors=[0x321f19,0x6d3920,0x42261c,0x241c19,0x86552e,0x482818,0x645149,0x9b8162]
 const skinTones=[0xc58157,0xe3a373,0xa86140,0xd18d66,0xe1ad86,0xb0734d,0xc28361]
 const stone=0x43332a,linen=0xe6d4af,iron=0x535966
 const root=new T.Matrix4(),up=new T.Vector3(0,1,0),axis=new T.Vector3()
 // Draw a tapered limb between two joints. The upper end is the fuller end.
 function limb(b:T.InstancedMesh,c:number,x:number,y:number,z:number,X:number,Y:number,Z:number,r:number){
   axis.set(x-X,y-Y,z-Z)
   const length=axis.length()
   pen.position.set((x+X)*.5,(y+Y)*.5,(z+Z)*.5)
   pen.scale.set(r,length*.55,r)
   pen.quaternion.setFromUnitVectors(up,axis.normalize())
   pen.updateMatrix()
   mat.multiplyMatrices(body.matrix,pen.matrix)
   b.setMatrixAt(b.count,mat);b.setColorAt(b.count++,color.setHex(c))
 }
 function cargo(load:Resident['load'],dye:number,linen:number,far:boolean){
   if(load==='jug'){
     part(round,0xa75534,0,1.121,.345,.166,.201,.166)
     part(cylinder,0x954930,0,1.306,.345,.071,.084,.071)
     part(cylinder,0xd78c5d,0,1.391,.345,.086,.016,.086)
     if(!far)for(const d of [-1,1]){
       limb(cylinder,0xb9693c,d*.061,1.341,.345,d*.172,1.25,.345,.021)
       limb(cylinder,0xb9693c,d*.172,1.25,.345,d*.145,1.17,.345,.021)
     }
   }else if(load==='linen'){
     for(const j of [0,1])part(cylinder,j?dye:linen,0,1.043+.173*j,.305,.092,.29,.092,0,0,Math.PI/2)
     if(!far)for(const d of [-1,1])part(round,leather,d*.121,1.13,.305,.017,.19,.107)
   }else{
     part(round,0xbf9965,0,1.081,.341,.227,.176,.153)
     part(round,0x9b7751,.031,1.215,.326,.164,.099,.113)
     part(cylinder,leather,.05,1.291,.326,.063,.022,.046)
     part(round,0xd2ae77,.057,1.333,.326,.086,.047,.061)
   }
 }
 function trader(a:Actor,s:number,t:number,px:number,speed:number){
   const d=a.s+offset(a.s,s)-s
   const {i,side,role,activity,pace=0,space=0,alert=0}=a
   const working=role==='carpenter'||role==='weaver'
   const guard=role==='guard',porter=role==='porter',monk=role==='monk'
   const cross=activity==='cross',talk=activity==='talk'
   const sorter=role==='sorter'
   const reply=a.part?exchange(a.part,t):undefined
   const sale=a.part?.scene.kind==='bargain'?transaction(a.part,s):undefined
   const style=wardrobe(i)
   const walks=activity==='pass'||activity==='patrol'
   const apprentice=role==='apprentice'
   const balcony=a.balcony!==undefined
   const female=role==='weaver'||(!working&&!guard&&!porter&&!monk&&i%2===0)
   const long=female||monk,far=d>29,close=d<16
   const person=figure(i,role,a.part,a.s)
   const {scale,older,young,child,status,cut,shade}=person
   const humble=status==='patched',fine=status==='silk',trade=status==='merchant'
   const simple=humble||status==='plain'
   const cloak=!child&&!working&&!sorter&&(fine&&style.coat<3||trade&&style.coat===0)
   const cowl=!working&&!sorter&&!child&&((humble&&style.hat===3)||monk&&cut%4===0)
   const stick=person.cane&&!cross
   const shawl=!child&&!guard&&!monk&&!cloak&&!cowl&&!working&&!sorter&&style.coat>=6
   const straw=!guard&&!monk&&!cowl&&!child&&!fine&&style.hat<=1
   const pleated=!female&&!child&&!guard&&!monk&&((fine||trade)&&style.coat!==4||simple&&style.coat===5)
   const seller=role==='seller'||sorter
   const apronOn=female&&!fine&&!child&&(working||seller&&style.sash!==0||humble&&style.sash===1)
   const rough=!apronOn&&!pleated&&(simple&&style.coat!==3&&style.coat!==7||child)
   const bald=!female&&!guard&&!young&&!cowl&&(older?cut%3!==1:monk||cut===5)
   const build=person.build*(female?.96:1)
   const skin=skinTones[(i*3)%skinTones.length],hair=older?[0x857a6a,0xb6a991,0x645149][i%3]:hairColors[(i*5+Math.floor(i/6))%6]
   const cloth=guard?0x932e27:monk?0x694633:humble?homespun[style.tone]:
     fine?velvet[style.tone]:simple&&style.dyer===0?0xc0ad8e:dyes[style.tone]
   const trim=guard?0xe0b05e:monk?0xc0a37a:fine?0xf9cd73:humble?0x998365:trade?0xd4a75d:0xdbc69e
   const accent=humble?homespun[(style.tone+3+style.dyer)%13]:fine?velvet[(style.tone+1+style.dyer)%13]:dyes[(style.tone+2+style.dyer)%13]
   const lining=humble?0xa38e71:simple?0xd6c6a9:linen
   const bare=bald||child||style.hat>=6||humble&&style.hat===4
   const hose=[0x493834,0x363243,0x663431,0x394554,0x70644d,0x31463c,0x603649,0x44332d,0x635755][style.dyer]
   const carrying=apprentice?style.habit===1:
     !child&&!fine&&!stick&&!balcony&&!talk&&!sorter&&!a.stroll&&!working&&!porter&&
     (seller?style.habit===3:female&&activity==='pass'&&style.dyer===3)
   const stroll=a.stroll&&!stick&&!carrying
   const veil=female&&!straw&&!cowl&&!fine&&!child&&(working&&style.hat!==4||older||style.hat===2||seller&&style.hat===5)
   const seconds=d/speed
   const range=2.26*Math.tanh(seconds/2.26)
   // Integrate an unhurried pace with a brief slowdown to look around.
   // Drive the foot cycle from the same distance so the feet stay planted.
   const meander=stroll?.13*(Math.sin(range*1.6+i)-Math.sin(i)):0
   const travel=walks?pace*(stick?.68:older?.79:young?1.09:1)*(range+meander):0
   const at=a.s+travel
   const attention=working||talk||stroll?0:activity?alert:11+i%6
   const near=attention?ease(attention-d,0,attention*.78)*(1-ease(-d,0,5))*
     (balcony?1:1-ease(Math.abs(px-a.x),3.7,7)):0
   const aside=walks?yieldStep(d,speed,alert,i):0
   const across=cross?ease(d,7,59):0
   const lateral=space*(1-2*across)-aside
   const restX=walks||cross?center(at)+side*lateral:a.x
   const recoil=working||talk||balcony||sorter||apprentice?0:flinch(seconds,restX-px,i)
   const x=restX+(walks||cross?side*recoil*(older?.091:.164):0)
   const turn=walks?Math.atan((center(at+1)-center(at-1))*.5):0
   const facing=apprentice?-side*.42:a.part?a.part.facing:sorter?side*Math.PI/2:working?-side*Math.PI/2:cross?side*(1.57-1.37*ease(8-d,0,10)):
     walks?(pace>0?0:Math.PI)-turn:
     activity?-side*(.83+(i%9)*.088): -side*(.91+.058*(i%7))
   // Measure the stride along the actual route. Stopping a crossing eases
   // both the lift and the arm swing back into an asymmetric resting stance.
   const distance=cross?space*(1-2*across):walks?-Math.sign(pace)*travel/Math.cos(turn):0
   const motion=walks?1-Math.tanh(seconds/2.26)**4:
     cross?ease(d,7,17)*(1-ease(d,49,59)):0
   const stride=((stroll?.946:porter?1.01:guard?1.25:long?1.06:1.16)+(i%7)*.026)*(stick?.75:older?.87:young?.95:1)
   const cycle=distance/(stride*scale)+i*.371
   const angle=cycle*Math.PI*2
   const weight=motion*Math.sin(angle-.21)
   const breath=Math.sin(t*(1.47+.086*(i%9))+i)
   const rest=(1-motion)*(.011*breath+(i%2?.014:-.014))
   const shift=rest-(stick?.049:older?.04:young?.025:.032)*weight
   // Keep the pelvis within reach of both feet, even downhill. Each
   // sole samples the street independently of the centre of the body.
   const groundY=a.platform??a.balcony??(role?level(at):-11)
   let hip=.949-motion*(.044+.024*Math.cos(2*angle-.39))-(porter?.015:0)
   const step=(k:number)=>{
     const foot=footfall(cycle,stride,motion,k)
     const floor=role&&!working&&!apprentice?(level(at-foot.z*scale*Math.cos(facing))-groundY)/scale:0
     const ankle=.081+foot.lift+floor
     hip=Math.min(hip,ankle+Math.sqrt(.872**2-foot.z**2))
     return {...foot,ankle}
   }
   const left=step(-1),right=step(1)
   const leftKnee=knee(hip,left.ankle,left.z),rightKnee=knee(hip,right.ankle,right.z)
   const bounce=hip-.924
   const look=Math.atan2(px-x,d+travel)
   const glance=Math.atan2(Math.sin(look-facing),Math.cos(look-facing))
   const attentive=near*(1-ease(Math.abs(glance),1.52,2.38))
   const watch=attentive*(1-.8*(reply?.emphasis??0))
   const browse=stroll?Math.sin(i+t*.78)*.28+side*(style.habit%2?1:-1)*.43*ease(Math.cos(.87*t+i),-.4,.86):0
   const turnHead=browse+T.MathUtils.clamp(glance,-1.02,1.02)*watch+(reply?.look??0)*(1-watch)
   const salute=!stroll&&!stick&&!talk&&!working&&!sorter&&!carrying&&!guard&&!monk&&!porter&&i%4===0
     ?watch*ease(seconds,.02,.36):0
   body.position.set(x,groundY,-s-d-travel)
   body.rotation.set(0,facing,0)
   body.scale.set(scale*build,scale,scale);body.updateMatrix()
   root.copy(body.matrix)
   if(!balcony){
     // Align the soft contact patch to the gradient in the street frame.
     const grade=working||apprentice?0:Math.atan((level(at+.5)-level(at-.5)))
     body.rotation.set(grade,0,0);body.updateMatrix()
     part(shadow,0x271916,0,.019,0,.52,1,.408)
     body.matrix.copy(root)
   }
   for(const k of [-1,1]){
     const fx=k*.091
     const foot=k===-1?left:right
     const {z:toe,ankle}=foot
     if(far){
       if(!long)limb(cylinder,hose,fx+shift,hip,0,fx,ankle*.6,toe,.081)
       continue
     }
     const joint=k===-1?leftKnee:rightKnee
     const shoe=guard||humble?stone:fine?0x441e21:leather
     if(!long){
       if(!pleated)limb(sleeves,hose,fx+shift,hip-.041,joint.z*.09,fx,joint.y,joint.z,.092)
       part(round,hose,fx,joint.y,joint.z,.073,.076,.078)
       limb(sleeves,guard?shoe:hose,fx,joint.y,joint.z,fx,ankle,toe,.071)
       if(close&&!humble){
         const z=toe*.24+joint.z*.76,y=ankle*.24+joint.y*.76
         part(cylinder,guard?leather:accent,fx,y,z,.082,.033,.081,Math.atan2(joint.z-toe,joint.y-ankle))
       }
     }
     part(round,shoe,fx,ankle-.016,toe+.044,.071,.061,.142,foot.pitch,k*.08)
     if(close)part(round,0x34251e,fx,ankle-.06,toe+.052,.074,.022,.148,foot.pitch,k*.08)
   }
   if(long){
     const rustle=.028*weight
     const width=monk?1:.9+.052*style.skirt
     const skirtDye=monk||style.skirt>1?cloth:accent
     part(skirt,skirtDye,shift*.5,bounce*.5,0,width,1+bounce*.42,width+motion*.15,rustle,weight*.088,shift*.4)
     if(!far){
       if(!humble&&style.sash!==3)part(hem,trim,shift*.5,bounce*.5,0,width,1+bounce*.42,width+motion*.15,rustle,weight*.088,shift*.4)
       if(apronOn){
         part(pinafore,lining,shift*.5,bounce*.5,.039,width,1+bounce*.42,Math.max(1,width)+motion*.15,rustle,weight*.088,shift*.4)
         part(round,cream,shift,.976+bounce,.115,.162,.056,.042)
       }
     }
   }
   const twist=-motion*Math.cos(angle-.34)*(porter||carrying?.028:.087)
     +(!working&&!sorter?turnHead*(walks?.15:.26):0)
   const lean=working?.142:sorter?.21:(porter?-.063:stroll?-.013:walks?.038:breath*.012)+(stick?.172:older?.103:child?-.043:0)+.036*(reply?.nod??0)
   const roll=shift*(stroll?.95:.61)+breath*.008+(talk?.026*Math.sin(t*.92+i):0)-side*recoil*.103*Math.cos(facing)
   // Rotate about the waist, leaving both foot anchors in world space.
   body.position.set(shift,.99+bounce,0)
   body.rotation.set(lean-.109*recoil,twist+side*.122*recoil,roll,'YXZ')
   body.scale.set(1,1+.006*breath,1);body.updateMatrix()
   body.matrix.multiply(pivot).premultiply(root)
   torso.copy(body.matrix)
   const topLayer=pleated?robe:rough?smock:tunic
   if(rough||pleated){
     const attr=pleated?robeBend:smockBend
     // Offset relative to the leaning torso and subtract the ease already
     // present in the cut. Lift the front edge over each advancing knee.
     attr.setXY(topLayer.count,Math.max(0,leftKnee.z+.46*lean-.058),Math.max(0,rightKnee.z+.46*lean-.058))
   }
   part(topLayer,cloth,0,0,0,female?.927:1,1,1)
   if(shawl)part(wrap,accent,0,0,0,1,1,1,0,.18*side,.026*side)
   if(cloak)part(mantle,accent,0,0,-.021,1,1,1,-.027)
   if(cowl)part(hood,accent,0,0,0,1,1,1)
   part(cylinder,skin,0,1.465,.004,.064,.089,.065)
   const armPhase=Math.cos(angle-.17)*motion*(stroll?.45+.06*style.habit:older?.62:young?1.17:1)
   if(guard){
     // The spear is gripped above its balance point, clear of the street.
     part(cylinder,leather,-.293,1.274,.273,.018,1.166,.018)
     part(cylinder,0x9babb4,-.293,2.507,.273,.041,.105,.041)
   }
   if(far){
     for(const k of [-1,1]){
       const busy=carrying||porter||monk||working||sorter||(guard&&k===-1)
       limb(cylinder,monk||guard?cloth:accent,k*.20,1.36,0,k*.24,busy?1.06:.84,busy?.26:.051+k*armPhase*.269,.078)
     }
     if(porter)cargo(a.load,accent,lining,true)
     if(carrying)part(round,a.fabric?accent:0x906039,0,1.057,.319,.246,.14,.181)
     part(round,skin,0,1.608,0,.104,.137,.11)
     const top=straw?0xbc904e:guard?iron:veil?linen:cowl?accent:bald?skin:monk||female||bare?hair:i%3?accent:cloth
     part(round,top,0,1.706,-.009,.131,.079,.129)
     return
   }
   const sash=!guard&&!monk&&style.sash===2
   part(cylinder,sash?accent:monk?trim:humble?0x977755:stone,0,1.007,0,.192,sash?.068:monk||humble?.017:.043,.151)
   if(sash&&close)part(round,accent,-.121,.985,.124,.06,.052,.043,0,-.38)
   part(round,monk?0x503626:lining,0,1.438,0,.159,.036,.126)
   if(guard){
     part(round,iron,0,1.25,.019,.221,.209,.162)
     part(round,0x8e9595,0,1.27,.091,.198,.155,.104)
     part(box,brass,0,1.26,.196,.055,.055,.009,0,0,.785)
     part(box,cloth,0,1.26,.206,.038,.038,.008,0,0,.785)
   }else if(monk){
     part(round,0x503522,0,1.379,-.095,.233,.125,.147)
     part(box,trim,-.097,.846,.151,.012,.168,.011,0,0,-.116)
     part(box,trim,0,1.248,.178,.009,.061,.009)
     part(box,trim,0,1.262,.178,.039,.009,.01)
   }else if(simple||child){
     // A tied cord and a contrasting arris of repaired cloth.
     part(round,leather,-.062,1.008,.134,.024,.021,.022)
     for(const k of [-1,1])limb(cylinder,humble?0xaa8857:leather,-.062,1.004,.137,
       -.062+k*.031,.866+k*.034,.201,.008)
     if(!cowl)limb(cylinder,lining,0,1.432,.139,0,1.31,.168,.014)
     if(humble&&close&&!walks&&!cross){
       const x=cut%2?.089:-.089
       part(box,accent,x,.776,.191,.054,.059,.009,.19,Math.sign(x)*.39,.14)
       for(let j=0;j<3;j++)part(box,lining,x+(j-1)*.025,.818+.004*j,.197-.01*(j-1)*Math.sign(x),.003,.009,.004,0,0,.23)
     }
   }else{
     part(box,brass,0,1.005,.157,.044,.032,.009)
     part(box,stone,0,1.005,.168,.03,.021,.005)
     if(fine&&!shawl&&style.sash!==3){
       // A broad fur collar, two chains and an enamel pendant.
       for(const k of [-1,1]){
         part(round,cut%3?0xd6c09f:0x6a4432,k*.158,1.429,.043,.144,cut%2?.062:.033,.141,.04,0,-k*.21)
         limb(cylinder,trim,k*.189,1.41,.138,k*.08,1.302,.18,.011)
         limb(cylinder,trim,k*.08,1.302,.18,0,1.276,.19,.01)
       }
       if(cut%2){
         part(round,brass,0,1.244,.191,.036,.048,.015)
         part(round,shade%2?0x18867b:0x9a1d32,0,1.244,.204,.021,.031,.009)
       }else for(let j=-2;j<=2;j++)part(round,cream,.033*j,1.27+.012*Math.abs(j),.193,.016,.016,.017)
     }
     if(close&&!fine){
       part(round,stone,.159,.898,.095,.073,.094,.049,0,.47,-.08)
       part(round,leather,.165,.938,.104,.078,.049,.051,0,.47)
       part(round,brass,.185,.921,.146,.012,.013,.01)
     }
     for(const k of [-1,1]){
       if(!fine)limb(cylinder,trim,k*.124,1.398,.107,k*.005,female?1.297:1.345,.164,.012)
       limb(cylinder,accent,k*.041,1.325,.157,k*.035,1.054,.129,.012)
     }
     for(let j=0;j<(close?5:3);j++){
       const y=1.106+j*.052,z=.145+.006*j
       if(female)part(box,trim,0,y,z,.045,.005,.006,0,0,j%2?.32:-.32)
       else part(round,brass,0,y,z,.012,.012,.009)
     }
   }
   if(porter){
     cargo(a.load,accent,lining,false)
   }else if(carrying&&(apprentice||a.fabric)){
     // Rolled cloth and dressed timber are held in both arms.
     for(let j=0;j<3;j++){
       if(a.fabric){
         part(cylinder,j===0?cloth:j===1?cream:accent,0,1.035+j*.118,.322,.07,.29,.072,0,0,Math.PI/2)
         part(cylinder,brass,.152,1.035+j*.118,.322,.073,.014,.074,0,0,Math.PI/2)
       }else{
         part(box,j===1?0xc68a50:0xa66732,0,1.036+j*.079,.318,.359,.038,.071)
       }
     }
   }else if(carrying){
     part(round,0x83532d,0,1.04,.319,.238,.132,.178)
     part(round,0xc09352,0,1.106,.319,.25,.056,.189)
     for(let j=0;j<5;j++)part(round,[0xc85425,0x96a140,0xe8a338][(j+i)%3],(j-2)*.082,1.161+.023*Math.sin(j+i),.338,.049,.051,.054)
   }
   // Free arms counterbalance the planted leg. Workers and porters reach
   // directly for their tools, handles or cargo instead.
   // Asynchronous pauses between gestures keep conversations from
   // looking like looped waves. No frame-dependent random state.
   const beat=t*(1.64+i%6*.21)+i
   const gesture=.68*Math.sin(beat)+.32*Math.sin(beat*1.73+i)
   const emphasis=reply?.emphasis??ease(Math.sin(beat*.41+.77*i),-.65,.32)
   // A vendor reaches into the display, lifts a fruit, then sets it
   // back down on the other side. The return is a second, slower reach.
   const arrange=.5+.5*Math.sin(t*(1.9+i%4*.16)+i)
   const liftFruit=Math.sin(Math.PI*arrange)
   const hammer=(.5+.5*Math.sin(t*(3.74+.28*(i%5))+i))**2*(.22+.78*emphasis)
   const hand=i%3===0?side:-side
   for(const k of [-1,1]){
     const shoulder=k*(female?.186:.206),sy=1.354
     const swing=-k*armPhase
     let ex=k*.243,ey=1.075+.03*swing*swing,ez=-.054-swing*.139
     let hx=k*.24,hy=.823+.069*swing*swing,hz=.051-swing*.269
     if(sale){
       // Convert a shared point above the pavement into each torso's
       // frame. Hands meet even for unequal heights and sloping stalls.
       const paying=k===(seller?-1:1)
       const reach=paying?sale.coin:sale.goods
       const owner=paying?seller===sale.paid:seller!==sale.sold
       const inspect=!seller&&!paying?sale.inspect:0
       const lift=owner?.93:.55
       ex=k*.245;ey=1.07+.075*reach+.087*inspect;ez=.08+.154*reach
       hx=k*(.15-.072*inspect);hy=.84+.224*lift+.207*inspect;hz=.08+.176*lift+.088*inspect
       if(reach>0){
         mat.copy(torso).invert()
         const across=paying?-.138:.138,along=seller?-.039:.039
         const cos=Math.cos(sale.facing),sin=Math.sin(sale.facing)
         axis.set(sale.x+across*cos+along*sin,level(sale.mid)+(paying?1.073:1.168),
           -sale.mid+along*cos-across*sin).applyMatrix4(mat)
         hx+=(axis.x-hx)*reach;hy+=(axis.y-hy)*reach;hz+=(axis.z-hz)*reach
       }
       if(owner){
         if(paying)part(cylinder,brass,hx,hy+.055,hz+.023,.037,.008,.037,.21)
         else if(a.fabric){
           const fabric=dyes[Math.floor(sale.mid/8)%dyes.length]
           part(box,fabric,hx,hy+.073,hz,.103,.044,.075,0,.17)
           part(box,linen,hx,hy+.073,hz,.016,.046,.078,0,.17)
         }else{
           part(round,[0xc85425,0x96a140,0xe8a338][Math.floor(sale.mid)%3],hx,hy+.074,hz+.027,.072,.077,.072)
           part(round,0x687439,hx+.02,hy+.15,hz+.026,.035,.01,.016,0,0,.45)
         }
       }
     }else if(sorter){
       ex=k*.27;ey=1.15;ez=.21
       hx=k*.21;hy=1.215;hz=.435
       if(k===hand){
         hx=k*(.31-.33*arrange);hy=1.326+.157*liftFruit;hz=.556-.156*liftFruit
         part(round,[0xc85425,0x96a140,0xe8a338][i%3],hx,hy-.054,hz+.035,.075,.08,.075)
       }
     }else if(working){
       const weaving=role==='weaver'
       const lift=weaving?.085*(1+gesture):k===1?hammer*.39:0
       ex=k*.262;ey=1.112+lift*.53;ez=.18
       hx=k*.185;hy=1.18+lift;hz=.468-lift*.27
       if(k===1&&!weaving){
         const y=hy+.19*hammer+.07,z=hz+.204-.08*hammer
         limb(cylinder,leather,hx,hy-.03,hz-.062,hx,y,z,.022)
         part(box,0x444143,hx,y,z,.048,.074,.061,-hammer*.76)
       }
       if(weaving){
         hx=k*(.147+.078*gesture)
         part(box,cloth,hx*.5,hy-.04,hz+.026,Math.abs(hx)*.54,.038,.127)
         part(box,trim,hx*.5,hy-.04,hz+.156,Math.abs(hx)*.54,.032,.006)
       }
     }else if(porter||carrying){
       ex=k*.246;ey=1.039;ez=.12
       hx=k*(porter&&a.load==='jug'?.157:.215);hy=porter&&a.load==='jug'?1.09+k*.105:1.062;hz=.342
     }else if(guard&&k===-1){
       hx=-.293;hy=1.176;hz=.273;ez=.015
     }else if(stick&&k===1){
       // The walking stick follows the opposite planted shoe. Convert
       // the street contact back into the leaning torso's local space.
       const z=.31+.55*left.z
       hx=.31;hy=1.008+.044*motion;hz=.24+left.z*.36
       const floor=(level(at-z*scale*Math.cos(facing))-groundY)/scale
       axis.set(.34,floor+.012+left.lift*.46,z).applyMatrix4(root)
       mat.copy(torso).invert()
       axis.applyMatrix4(mat)
       limb(cylinder,0x643a20,hx,hy,hz,axis.x,axis.y,axis.z,.021)
       part(round,trade||fine?brass:leather,hx,hy+.038,hz,.037,.038,.061)
     }else if(monk){
       hx=k*.042;hy=1.061+.014*breath;hz=.216
     }else if(stroll&&style.habit===1){
       // Fingers loosely folded behind the back.
       ex=k*.245;ey=1.105;ez=-.135
       hx=k*.041;hy=.943+k*.022;hz=-.211
     }else if(stroll&&style.habit===3&&k===hand){
       ex=k*.32;ey=1.096;ez=-.04
       hx=k*.163;hy=1.032;hz=.089
     }else if((talk||seller||balcony||(!activity&&i%3===0))&&k===hand){
       const wave=reply?.greeting??(balcony?near:0)
       const offer=talk?emphasis*(.24+.16*style.habit):0
       const gestureAngle=-1.16+(1.12+.17*style.habit+gesture*.53)*emphasis+wave*.88
       ex=k*(.252+.092*wave);ey=1.09+.25*wave;ez=.067+.178*offer
       hx=ex+k*(.02+.039*gesture-.118*offer);hy=ey+.26*Math.sin(gestureAngle);hz=ez+.26*Math.cos(gestureAngle)
     }else if(talk&&style.habit===2){
       ex=k*.264;ey=1.105;ez=.112
       hx=k*.017;hy=1.032;hz=.207
     }else if(talk&&style.habit===4){
       const listen=1-emphasis
       ex=k*.23;ey=1.05+.19*listen;ez=.147
       hx=k*(.21-.15*listen);hy=.955+.49*listen;hz=.163
     }else if(salute>0&&k===hand){
       ex+=k*.12*salute;ey+=.232*salute;ez+=.083*salute
       const bend=Math.atan2(hz-ez,ey-hy)*(1-salute)+2.53*salute
       hx=ex+k*(.02+.061*gesture)*salute;hy=ey-.26*Math.cos(bend);hz=ez+.26*Math.sin(bend)
     }else if(!walks&&!cross&&i%4===1&&k===1){
       ex=.33;ez=-.048;hx=.175;hy=1.012;hz=.077
     }
     if(recoil&&!carrying&&!stick&&!guard&&!monk&&!talk&&!seller&&!porter){
       // Draw the forearms towards the chest and protect the near shoulder.
       const brace=recoil*(k===-side?1:.53)
       hx+=(-hx+k*.18)*brace
       hy+=(1.31-hy)*brace
       hz+=(.267-hz)*brace
       ey+=(1.116-ey)*brace
     }
     const gathered=!guard&&!monk&&!humble&&style.sleeve<=1
     const rolled=!fine&&!guard&&!monk&&style.sleeve>=5
     const upper=gathered?.113:monk||fine?.099:guard?.086:humble?.073:.083
     const cuff=monk||fine?cloth:guard?stone:rolled?skin:style.sleeve===3?accent:lining
     part(round,guard?iron:cloth,shoulder,sy,0,upper*1.1,.099,upper*1.14)
     limb(sleeves,guard||monk||humble||style.sleeve===4?cloth:working?lining:accent,shoulder,sy,0,ex,ey,ez,upper)
     limb(sleeves,cuff,ex,ey,ez,hx,hy,hz,monk?.081:rolled?.052:.062)
     if(rolled||gathered)limb(cylinder,rolled?lining:trim,ex,ey,ez,
       ex+(hx-ex)*.21,ey+(hy-ey)*.21,ez+(hz-ez)*.21,rolled?.077:.086)
     part(round,monk||fine?cloth:guard?leather:lining,ex,ey,ez,.061,.061,.064)
     if(close){
       const band=guard?brass:monk?cloth:trim
       if(!rolled)limb(cylinder,band,hx+(ex-hx)*.29,hy+(ey-hy)*.29,hz+(ez-hz)*.29,
         hx+(ex-hx)*.16,hy+(ey-hy)*.16,hz+(ez-hz)*.16,.06)
       part(round,guard?leather:skin,hx-k*.033,hy+.015,hz+.021,.019,.035,.02,-.5)
     }
     part(round,guard?leather:skin,hx,hy,hz,.042,.076,.048,-Math.atan2(hz-ez,ey-hy))
   }
   const speech=talk||seller&&!sorter
   const speaking=speech?emphasis*(.5+.5*Math.sin(t*12+i)):0
   const aim=turnHead
   const tilt=(sale?.24*Math.max(sale.coin,sale.goods,sale.inspect):0)-.139*recoil+(working||sorter?.32:porter?.084:child?-.19:stick?-.079:0)+breath*.039+.045*speaking+.142*(reply?.nod??0)
   body.position.set(0,1.603,.018)
   body.rotation.set(tilt,aim+.096*gesture-twist*.65,-roll*.7+gesture*.026)
   const head=child?1.21:young?1.075:1
   body.scale.set(head*(.93+i%5*.036)/build,head*(1+(i%3-1)*.057),head)
   body.updateMatrix();body.matrix.premultiply(torso)
   const blink=1-.96*Math.max(0,Math.cos(t*(1.27+.11*(i%6))+i))**480
   const photo=portrait&&!child
   if(close)portrait?.setXY(face.count,child?-1:(older?2:0)+(female?1:0),1-blink)
   if(close)part(face,skin,0,0,0,1,1,1)
   else part(round,skin,0,0,0,.101,.132,.102)
   if(!cowl){
     part(round,hair,0,bald?.008:.043,-.034,.105,bald?.069:.114,.103)
     if(!bald)part(round,hair,0,.087,-.006,.109,.068,.108)
   }
   for(const k of [-1,1]){
     part(round,skin,k*.1,-.015,-.004,.017,.032,.019,-.14)
     part(round,hair,k*.092,.034,-.012,.025,.059,.067,-.17)
     if(!close)continue
     if(!photo){
       const eye=k*.041
       part(round,0x633922,eye,.01,.088,.022,.009,.009,0,k*.38)
       part(round,0xffe6c6,eye,.008,.091,.019,.0074*blink,.008,0,k*.38)
       part(round,i%3?0x473222:0x465147,eye+.003*aim,.008,.098,.0078,.0086*blink,.005)
       part(round,0x221b19,eye+.003*aim,.008,.101,.0047,.006*blink,.003)
       part(round,0xffeee6,eye-.002,.011,.104,.002,.0019*blink,.002)
       part(round,skin,eye,.017-.006*(1-blink),.092,.024,.0082,.009,0,k*.39,-k*.063)
       part(round,hair,eye,.028+.004*attentive,.099,.026,female?.004:.006,.005,0,k*.43,-k*.11)
       part(round,0x83452e,k*.008,-.036,.123,.004,.0023,.003)
     }
     if(!guard&&!bald&&!cowl)part(round,hair,k*.046,.083,.061,.059,.026,.037,.16,0,k*.27)
     if(older)part(round,0x965e46,k*.047,-.004,.088,.016,.0018,.004,0,k*.46,-k*.09)
     if(female&&(fine||trade)&&!child)part(round,brass,k*.105,-.051,.004,.007,.012,.008)
   }
   if(close&&!photo){
     part(round,0x71372a,0,-.064,.099,.032,.003+.006*speaking,.008)
     part(round,0xba6451,0,-.071-.005*speaking,.097,.026,.0045,.008)
     if(older&&!female&&(bald||cut%2===1)){
       part(round,hair,0,-.116,.069,.061,.071,.036,-.16)
       for(const k of [-1,1])part(round,hair,k*.055,-.079,.057,.044,.026,.026,0,k*.73,k*.61)
     }
     if(!young&&!female&&!monk&&i%3!==1){
       part(round,hair,0,-.105,.075,.05,.023+i%4*.006,.026)
       for(const k of [-1,1]){
         part(round,hair,k*.021,-.054,.103,.025,.008,.009,0,k*.24,-k*.25)
         part(round,hair,k*.058,-.084,.055,.05,.018,.02,0,k*.76,k*.57)
       }
     }
   }
   if(guard){
     part(round,iron,0,.081,-.009,.136,.11,.143)
     part(round,brass,0,.054,.003,.149,.019,.158)
     part(round,0x8e2222,0,.23,-.047,.024,.096,.042,-.61)
   }else if(straw){
     part(brim,style.sash===1?0x986439:0xc9a160,0,.087,0,1,1,1,.067,0,side*.046)
   }else if(cowl){
     part(round,accent,0,.139,-.04,.086,.049,.112)
   }else if(female){
     part(round,veil?linen:hair,0,.065,-.123,.081,.078,.073)
     if(veil){
       part(round,linen,0,.104,-.041,.124,.076,.133,-.28)
       for(const k of [-1,1])part(round,cream,k*.098,.017,-.068,.025,.111,.076,.39)
     }else{
       if(fine&&cut%3!==0){
         part(round,brass,0,.107,-.023,.124,.016,.143,-.081)
         for(let j=-3;j<=3;j++)part(round,cream,.109*Math.sin(j*.42),.096,.125*Math.cos(j*.42)-.011,.011,.011,.011)
       }else part(round,trim,0,.082,-.022,.119,.012,.13,-.07)
       for(let j=0;j<6;j++)part(round,hair,.012*Math.sin(j*3),.015-j*.034,-.147,.032,.032,.033)
     }
   }else if(bare&&!monk){
     if(!bald)for(let j=-2;j<=2;j++){
       const a=j*.69
       part(round,hair,.082*Math.sin(a),.089+.008*Math.cos(j+i),.076*Math.cos(a),.043,.038,.037,.14,0,.23*j)
     }
   }else if(!monk){
     const shape=style.hat%4
     part(cap,i%3?accent:cloth,0,.075,0,1+.057*shape,.71+.22*shape,1+.031*shape,0,0,i%5===1?.101:-.086)
     if(fine){
       part(round,trim,0,.1,0,.131,.011,.136)
       if(cut%3===0)part(round,cream,-.106,.182,.014,.026,.108,.019,-.55,0,.27)
     }
     if((trade||fine)&&i%5!==1)part(round,brass,-.096,.107,.093,.014,.014,.009)
     if(close&&i%3===0)for(const k of [-1,1]){
       for(let j=0;j<3;j++)part(round,hair,k*(.093-j*.019),-.003+.012*j,-.047-.033*j,.036,.071-j*.007,.03,.13*j)
     }
   }
 }
 const coats=[0xc36a31,0x514950,0xe6cfaa,0x816249,0x392d33]
 const plumage=[0x697584,0x94a2b3,0x535868,0x847879,0xc0c1bc]
 function pets(group:Wildlife[number],s:number,t:number){
   const {at,kind,alert,duration,manner,direction,angle}=group
   const hen=kind==='hen',dog=kind==='dog'
   // Calm cats watch from outside the running lanes. Others pad along
   // the edge or bound away, turning the head independently of the body.
   const watch=!hen&&!dog&&manner<.38
   const stroll=!hen&&!dog&&manner>=.38&&manner<.65
   for(const p of group.members){
     const {side,phase,stride}=p
     const dist=at+p.z-s
     const u=ease(alert-dist-p.delay,0,duration)
     const flee=watch?0:u
     const motion=4*flee*(1-flee)
     const step=phase+flee*stride*(stroll?15:23)
     const bound=!hen&&!dog&&!stroll&&!watch&&direction===1
     const travel=stroll?1.7:2.1+p.reach*.33
     const start=watch||stroll?2.59+p.x*.12:1.04+p.x*.31
     const edge=dog||hen?3.15+p.x*.28:2.68+p.x*.09
     const x=side*(start+(edge-start)*flee+.09*p.bend*Math.sin(flee*Math.PI))
     const a=at+p.z+flee*travel
     const coat=coats[p.tone]
     const lift=(bound?.16:.044)*motion*Math.abs(Math.sin(step))
     const facing=watch?-side*(angle+.16*Math.sin(t+phase)):
       side*(Math.PI-Math.atan2(edge-start,travel)+(1-u)*.27*p.bend)
     body.position.set(center(a)+x,ground(a,x),-a)
     body.scale.setScalar((dog?1.32:1)*p.scale)
     body.rotation.set(0,facing,0)
     body.updateMatrix()
     part(round,0x684930,0,.012,0,.16,.012,.33)
     body.position.y+=lift
     body.updateMatrix()
     if(hen){
       const c=p.tone<2?cream:0x96401f
       const h=.37-.14*(1-motion)*Math.max(0,Math.sin(t*5*stride+phase))
       part(feathers,c,0,.22,0,.151,.172,.216)
       part(feathers,c,0,h,.157,.082,.112,.088)
       part(round,0xb5201b,0,h+.1,.162,.026,.057,.058)
       part(round,brass,0,h,.247,.037,.036,.055)
       part(round,0x422924,0,.286,-.186,.092,.057,.133,.82)
       for(const d of [-1,1]){
         part(round,0x261826,d*.071,h+.019,.192,.013,.013,.013)
         part(cylinder,brass,d*.051,.065,0,.016,.063,.016,motion*d*Math.sin(step))
         part(round,0xc3894e,d*(.126+.054*motion),.247,0,.052,.113,.17,0,0,d*motion*Math.cos(step))
       }
       continue
     }
     const h=.48+.018*Math.sin(t*3*stride+phase)+.055*(watch?u:0)
     part(fur,coat,0,.311,0,.145,.145,.334)
     part(round,cream,0,.33,.204,.107,.136,.099)
     if(dog)part(round,0xad2621,0,h-.119,.256,.142,.058,.141)
     for(const d of [-1,1]){
       for(const leg of [-1,1]){
         const sweep=motion*Math.sin(step)*leg*(bound?1:d)
         part(fur,coat,d*.079,.26,leg*.19+sweep*.03,.077,.124,.103,-sweep*.46)
         part(cylinder,coat,d*.076,.174,leg*.203+sweep*.069,.042,.149,.046,-sweep*.64)
         part(round,cream,d*.076,.042+.064*sweep*sweep,leg*.203+sweep*.148+.027,.045,.045,.069)
       }
     }
     for(let j=0;j<6;j++){
       const curl=.023*j*Math.sin((dog?6:2)*stride*t+phase-j*.26)
       part(fur,j===5?cream:coat,curl,.322+j*(.065-.044*motion),-.265-j*(.044+.023*motion),.044,.067,.051,.48)
     }
     torso.copy(body.matrix)
     body.position.set(0,h,.297)
     const glance=watch?side*(angle-Math.atan2(Math.abs(x),Math.max(.1,dist)))*u:side*.54*(1-u)
     body.rotation.set(.1*Math.sin(t*stride+phase),glance+.13*Math.cos(t*2+phase),.08*Math.sin(phase+t))
     body.scale.setScalar(1);body.updateMatrix();body.matrix.premultiply(torso)
     part(fur,coat,0,0,0,.126,.127,.143)
     part(round,cream,0,-.039,.115,.092,.065,dog?.132:.058)
     part(round,0x261b18,0,-.012,dog?.235:.168,.034,.023,.02)
     for(const d of [-1,1]){
       part(round,0x2a2022,d*.063,.022,.109,.019,.022,.019)
       part(round,0xe6bc61,d*.063,.024,.122,.014,.015,.008)
       part(round,0x161310,d*.063,.024,.129,dog?.009:.004,.012,.004)
       part(round,0xffffff,d*.061,.029,.132,.003,.003,.002)
       if(!dog){
         part(ears,coat,d*.078,.118,-.018,.059,.089,.056,.16,0,-d*.28)
         part(ears,0xb87561,d*.078,.118,.004,.04,.067,.042,.16,0,-d*.28)
         for(let j=-1;j<=1;j++)limb(cylinder,cream,d*.048,-.045,.154,d*.205,-.054+j*.026,.167,.0016)
       }else part(fur,leather,d*.118,.015,-.026,.047,.136,.062,0,0,-d*.24)
     }
   }
 }
 function pigeons(group:Wildlife[number],s:number,t:number){
   const {at,alert,duration,angle,manner}=group
   for(const p of group.members){
     const {side,scale,phase}=p
     const station=at+p.z,local=side*p.x
     // Accelerate out of the first wingbeat, then keep flying past the
     // camera. Clamping the whole flight would leave birds hovering.
     const flight=Math.max(0,alert-(station-s)-p.delay)*p.stride/duration
     const a=flight<.22?flight*flight/.44:flight-.11
     const b=ease(flight,0,.19),arc=Math.sin(Math.min(1,a)*Math.PI)**2
     const climb=1-Math.exp(-1.6*a)
     const beat=t*p.beat+phase
     const peck=(1-b)*Math.max(0,Math.sin(phase+t*4*p.stride))**4
     const across=p.reach+(manner<.4?2:0),forward=1+angle*3
     const x=local+center(station)+side*(across*a+p.bend*arc)
     const y=ground(station,local)+.16+p.rise*climb+.49*arc+.034*b*Math.sin(beat)
     body.position.set(x,y,-station-forward*a)
     const heading=Math.PI-side*Math.atan2(across+(a<1?Math.PI*p.bend*Math.sin(2*Math.PI*a):0),forward)
     body.rotation.set(-.54*b*(1-climb),heading+(1-b)*p.bend*1.6,side*.18*arc,'YXZ')
     body.scale.setScalar(scale);body.updateMatrix()
     const c=plumage[p.tone]
     part(feathers,c,0,0,0,.089,.092,.158,-.33+.36*peck)
     part(feathers,0x415962,0,.099-.144*peck,.107+.034*peck,.057,.073,.059)
     part(round,0xd78b46,0,.095-.183*peck,.173+.017*peck,.016,.014,.039)
     part(box,0x374150,0,-.018,-.158,.062,.019,.102,.18)
     for(const k of [-1,1]){
       part(round,0x241709,k*.05,.115-.144*peck,.13+.034*peck,.009,.009,.009)
       part(feathers,0x49525b,k*.066,.017,-.026,.041,.067,.14)
       if(b>.01)part(wing,c,k*.05,.048,0,k*b,b,b,Math.PI/2,0,k*Math.sin(beat)*(1.13-.5*climb))
       else part(cylinder,0xae6038,k*.042,-.104,0,.009,.052,.01)
     }
   }
 }
 // Only visit nearby actors, wrapping the window across the finish line.
 function people(local:number,s:number,t:number,x:number,speed:number){
   let lo=0,hi=actors.length
   while(lo<hi){
     const mid=(lo+hi)>>>1
     if(actors[mid].s<local-7)lo=mid+1
     else hi=mid
   }
   for(let i=lo;i<actors.length&&actors[i].s<=local+60;i++)trader(actors[i],s,t,x,speed)
 }
 return (s:number,t:number,x:number,animals:Wildlife,seed=0,speed=kmh(s)/3.6,route?:Item[])=>{
   if(seed!==currentSeed)populate(seed,route)
   body.rotation.order='XYZ'
   for(const b of batches)b.count=0
   people(s,s,t,x,speed)
   if(s<7)people(s+finish,s,t,x,speed)
   if(s>=finish-60)people(s-finish,s,t,x,speed)
   for(const group of animals){
     if(group.at>s+44)break
     if(group.at<s-12||group.kind==='swift')continue
     if(group.kind==='pigeon')pigeons(group,s,t)
     else pets(group,s,t)
   }
   if(portrait)portrait.needsUpdate=true
   smockBend.needsUpdate=robeBend.needsUpdate=true
   for(const b of batches){
     b.visible=b.count>0
     if(!b.visible)continue
     for(const attr of [b.instanceMatrix,b.instanceColor!]){
       attr.clearUpdateRanges();attr.addUpdateRange(0,b.count*attr.itemSize)
     }
     b.instanceMatrix.needsUpdate=true
     b.instanceColor!.needsUpdate=true
   }
 }
}
