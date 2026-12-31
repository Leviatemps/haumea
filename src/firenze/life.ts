import {meetings,meetingPose,localPoint,reunion,joinWalk,type Meeting} from './meetings'
import {artists,performance as actPose,actorHand} from './artists'
import {streetArt} from './streetArt'
import {counterReaction,dogRun,flightLine,passer,approach} from './reactions'
import {household,shutter,snap,workShift,overShoulder,followDog} from './daily'
import {windowLinen} from './windowLinen'
import type {StreetSounds} from './sound'
import type {WindowSeat} from './windows'
import {headdress,ornamentMaterial} from './finery'
import {hairFibre,features,likeness,type Anatomy} from './anatomy'
import {silkAtlas,portraitAtlas,clothAtlas,portraits,surface} from './surfaces'
import type {Item} from './course'
import {tailor,dressFor,drape} from './tailoring'
import {character,neighbourhood,makeRoom,passBall,chaseBall,personalGesture,progress,walkingClock,crossing,type Neighbour} from './neighbours'
import {bodice,fittedCoat,forearm,waistband,coif,fittedSleeve,collar,throat,puff,seatedGown,capelet,strawHat,footprint,garment,weave,border,apron,bonnet,doublet,gown,sleeve,visage} from './atelier'
import {bendArm,footfall,knee,walkPose} from './stride'
import type {Wildlife} from './wildlife'
import * as T from 'three'
import {workshops,population,merchants,firstMarket,type Resident} from './quarter'
import {circle,transaction,wardrobe,exchange,yieldStep,flinch} from './encounters'
import {center,ease,finish,offset,level,kmh} from './course'
import {ground} from './roofs'

export const terraces=[[-1,4],[1,19],[-1,36],[1,110],[-1,137],[1,467],[-1,525],[1,566]]

// All villagers and birds use a few shared draws, including the moving limbs.
export function streetLife(scene:T.Scene,study?:Anatomy,seats:WindowSeat[]=[],motion=true,sounds?:StreetSounds){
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
 const fabricMaterial=new T.MeshLambertMaterial({vertexColors:true,map:clothAtlas??null,side:T.DoubleSide})
 const fabric=(geo:T.BufferGeometry,n:number)=>batch(drape(geo,clothAtlas),n,fabricMaterial)
 const upperSleeves=fabric(fittedSleeve(true),108),cuffs=fabric(fittedSleeve(false),108)
 const veils=fabric(coif(),40),belts=fabric(waistband(),64)
 const collars=fabric(collar(),56),necks=batch(throat(),56)
 const skirt=batch(gown(),40),tunic=batch(doublet(),56)
 const face=batch(visage(),26),sleeves=batch(sleeve(),280),cap=fabric(bonnet(),36)
 const wrap=batch(capelet(),40),brim=batch(strawHat(),40,new T.MeshLambertMaterial({vertexColors:true,map:weave(false),side:T.DoubleSide}))
 const portrait=portraits(face)
 const hem=batch(border(),32),pinafore=batch(apron(),32)
 const wool=new T.MeshLambertMaterial({vertexColors:true,map:weave(false),side:T.DoubleSide})
 const smock=batch(garment('smock'),52),mantle=batch(garment('mantle'),42)
 const robe=batch(garment('overgown'),44),hood=batch(garment('hood'),40,wool)
 const shadow=batch(footprint(),256,new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}))
 const lap=batch(seatedGown(),8)
 const puffed=fabric(puff(),84)
 const coat=batch(fittedCoat(),2),dressTop=batch(bodice(),2)
 const clothes=tailor([tunic,skirt,hem,pinafore,smock,mantle,robe,wrap,lap,coat,dressTop],clothAtlas)
 const ornaments=ornamentMaterial()
 const capMerchant=batch(headdress('merchant'),2,ornaments)
 const pearlBraid=batch(headdress('florentine'),2,ornaments)
 // The detailed shapes are shared across the street. Only figures
 // near the runner need individual fingers and the portrait surface.
 const bareSkin=new T.MeshStandardMaterial({roughness:.82,vertexColors:true,color:new T.Color().setScalar(.77)})
 const detail=study&&portraitAtlas?{
   arms:batch(forearm(),80,bareSkin),
   face:batch(study.head,36),locks:batch(study.locks,36,hairFibre()),
   left:batch(study.left,34,bareSkin),right:batch(study.right,34,bareSkin),
   shoe:batch(study.shoe,72,new T.MeshStandardMaterial({roughness:.6,vertexColors:true}))
 }:undefined
 const likenesses=detail&&portraitAtlas?features(detail.face,portraitAtlas):undefined
 const palmX=new T.Vector3(),palmY=new T.Vector3(),palmZ=new T.Vector3(),basis=new T.Matrix4()
 function palm(batch:T.InstancedMesh,skin:number,size:number,x:number,y:number,z:number,ex:number,ey:number,ez:number){
   // Track the wrist, stabilising the palm normal through pointing gestures.
   palmY.set(ex-x,ey-y,ez-z).normalize()
   palmX.set(1,0,0)
   if(Math.abs(palmY.x)>.95)palmX.set(0,0,1)
   palmZ.crossVectors(palmX,palmY).normalize();palmX.crossVectors(palmY,palmZ)
   basis.makeBasis(palmX,palmY,palmZ)
   pen.position.set(x,y,z);pen.scale.setScalar(size)
   pen.quaternion.setFromRotationMatrix(basis);pen.updateMatrix()
   mat.multiplyMatrices(body.matrix,pen.matrix)
   batch.setMatrixAt(batch.count,mat);batch.setColorAt(batch.count++,color.setHex(skin))
 }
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
 const props=streetArt(batch,box,round,cylinder,part,limb)
 const wing=batch(wingGeo,80,plume)
 const torso=new T.Matrix4(),mat=new T.Matrix4(),color=new T.Color()
 function part(b:T.InstancedMesh,c:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
   pen.position.set(x,y,z);pen.scale.set(w,h,d)
   pen.rotation.set(rx,ry,rz,b===wing?'ZXY':'YXZ');pen.updateMatrix()
   mat.multiplyMatrices(body.matrix,pen.matrix)
   b.setMatrixAt(b.count,mat);b.setColorAt(b.count++,color.setHex(c))
 }
 const cream=0xffe6bf,brass=0xd79842,leather=0x66341f
 type Actor=Neighbour&{nature:ReturnType<typeof character>,dress:ReturnType<typeof dressFor>,
   family?:{child:Actor,adult:Actor},female:boolean,identity:ReturnType<typeof likeness>|null}
 const locals:Neighbour[]=[]
 for(const [index,[side,s]] of terraces.entries()){
   for(const k of [0,1]){
     locals.push({x:side*(5.78+.22*k),s:s-3+3*k,i:index+k+1,side,balcony:ground(s,4)-.28})
   }
 }
 const quayStart=locals.length
 for(const s of [237,343,357])locals.push({x:6.48,s,i:s%9,side:1})
 const quayEnd=locals.length
 for(const [i,w] of workshops.entries()){
   locals.push({x:w.x,s:w.s,i:i*2+1,side:w.side,role:w.weaver?'weaver':'carpenter'})
   if(i%2===0)locals.push({x:w.x+w.side*.48,s:w.s+2.22,i:i+2,side:w.side,role:'apprentice',fabric:w.weaver,platform:w.y})
 }
 let actors:Actor[]=[],currentSeed:number|undefined
 let touring:boolean|'locals'=false
 let mounted=false,runnerOffset=0
 const animateActs=motion
 function populate(seed:number,route:Item[]|undefined,animals:Wildlife,tour:boolean|'locals'){
   touring=tour
   currentSeed=seed
   for(const a of watchers)a.day=household(a.id,seed)
   const staff=merchants(seed)
   // Change the people at fixed workstations too, without moving the stalls.
   const residents:Neighbour[]=locals.map((a,j)=>({...a,i:(Math.imul(seed+31*j,2246822519)>>>16)+a.i}))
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
     if(a.s===343){
       a.activity='talk'
       const b:Neighbour={...a,x:5.52,s:a.s+.82,i:a.i+173}
       const parts=circle([a,b].map(({x,s})=>({x,s})),'chat',()=>dress.dyer/9)
       a.part=parts[0];b.part=parts[1];residents.push(b)
     }else if(a.s===357){
       a.activity='pass';a.stroll=true;a.space=4.15+dress.sash*.56
       a.x=a.space;a.pace=(dress.hat%2?1:-1)*(.68+dress.habit*.055)
     }
   }
   const events=neighbourhood(seed,route)
   if(tour){
     events.people=events.people.filter(a=>a.s<4800)
     events.reserved=events.reserved.filter(a=>a.s<4800)
   }
   const performers=tour==='locals'?[]:artists(seed,route??[],events.reserved,animals,tour)
   const pairs=tour===true?[]:meetings(seed,route??[],events.reserved,animals,staff,tour==='locals')
   const arrivals=tour===true?[]:reunion(seed,events.reserved,route??[],animals,!!tour)
   const crowd=makeRoom(population(seed,staff,route),events.reserved)
   const recent:number[]=[],faces:number[]=[]
   const companions=new Map<NonNullable<Neighbour['companion']>['scene'],ReturnType<typeof wardrobe>>()
   actors=residents.concat(firstMarket(seed),staff,crowd,events.people,performers,pairs,arrivals).sort((a,b)=>a.s-b.s)
     .map(a=>{
       const scene=a.companion?.scene
       const dress=dressFor(a.i,recent,scene&&companions.get(scene))
       if(scene)companions.set(scene,dress)
       const nature=character(a)
       const {principal}=a
       const female=principal?principal==='florentine':a.role==='weaver'||(!['carpenter','guard','porter','monk'].includes(a.role??'')&&a.i%2===0)
       if(principal){
         Object.assign(dress,{hat:female?7:3,coat:4,sash:0,skirt:2,sleeve:female?0:4,detail:4})
       }
       const {young,older,child}=nature.person
       const identity=detail&&!child?(principal?
         (female?{tile:1,skin:0xcb9676}:{tile:2,skin:0xa96e52}):likeness(a.i,female,young,older,faces)):null
       if(identity&&principal){
         faces.push(identity.tile)
         if(faces.length>4)faces.shift()
       }
       return Object.assign(a,{nature,dress,female,identity})
     })
   // Link adjacent adults and children once, never search the crowd at render time.
   const groups=new Map<NonNullable<Actor['part']>['scene'],Actor[]>()
   for(const a of actors)if(a.part?.scene.kind==='chat'&&a.balcony===undefined){
     const key=a.part.scene
     if(!groups.has(key))groups.set(key,[])
     groups.get(key)!.push(a)
   }
   for(const group of groups.values())for(const child of group){
     if(!child.nature.person.child)continue
     const adult=group.find(b=>!b.family&&!b.nature.person.young&&b.role==='walker'&&
       Math.hypot(b.x-child.x,b.s-child.s)<1.53)
     if(adult)child.family=adult.family={child,adult}
   }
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
 // The bench, legs and sitter share a local reference plane. The bench
 // stays in the scene for the whole time the occupant is visible.
 function bench(seat:Neighbour['seat']){
   const oak=seat==='reading'?0x77412b:0x9b5b32
   for(const k of [-1,1]){
     part(box,oak,0,.406,k*.124,.816,.041,.117)
     part(box,0x60351f,k*.64,.22,0,.074,.21,.203)
     part(box,0xb87d48,k*.64,.055,0,.114,.05,.252)
     part(box,0x643a2b,k*.664,.588,-.211,.045,.468,.052,-.07)
     part(round,brass,k*.664,1.05,-.247,.052,.065,.052)
     part(shadow,0x331d17,k*.64,.016,0,.282,1,.384)
   }
   part(box,0x613720,0,.217,0,.648,.042,.032)
   part(box,oak,0,.87,-.236,.803,.096,.039)
   part(box,0xc1894e,0,.97,-.236,.814,.018,.052)
 }
 function kickabout(game:NonNullable<Neighbour['game']>,t:number){
   const ball=passBall(game,t),at=game.at+ball.along
   const x=center(at)+game.side*(game.space+ball.across)
   body.position.set(x,level(at),-at)
   body.rotation.set(0,0,0);body.scale.setScalar(1);body.updateMatrix()
   part(shadow,0x402012,0,.012,0,.232,1,.222)
   const h=.127+ball.height
   body.position.y+=h;body.rotation.x=-ball.spin;body.updateMatrix()
   part(round,0xb86a33,0,0,0,.127,.127,.127)
   // Leather panels and a contrasting seam make the roll visible.
   for(let j=0;j<3;j++)part(round,0x61371d,0,0,0,.129,.129,.009,j*Math.PI/3)
   for(const k of [-1,1])part(round,0x8c4923,k*.119,0,0,.012,.044,.044)
 }
 function tableau(meeting:Meeting,p:ReturnType<typeof meetingPose>,close:boolean){
   const oak=0x663825,ivory=0xffebbe
   if(meeting.kind==='flowers'){
     const bloom=[0xc32642,0xffae24,0xf6e6c6,0xb64984]
     for(let j=0;j<9;j++){
       const a=j*2.4,r=.044*Math.sqrt(j)
       const x=p.x+r*Math.sin(a),z=p.z+r*Math.cos(a),y=p.y+.279-r*.52
       limb(cylinder,0x44602a,p.x-.018*Math.sin(a),p.y-.148,p.z,x,y,z,.007)
       part(round,0x547239,x,y-.048,z,.043,.071,.032,0,a,.82)
       const petal=bloom[(meeting.hue+j%3)%4]
       part(round,petal,x,y,z,.032,.031,.033,0,a,.24)
       if(close){
         for(let l=0;l<5;l++){
           const angle=a+l*1.257
           part(round,petal,x+.033*Math.sin(angle),y+.012+.008*Math.cos(a+l),z+.033*Math.cos(angle),.024,.018,.031,-.58,angle)
         }
         part(round,0xffcf5a,x,y+.033,z,.017,.014,.017)
       }
     }
     part(cylinder,0xb5282b,p.x,p.y-.067,p.z,.042,.024,.042)
     for(const k of [-1,1])part(box,0xb5282b,p.x+k*.043,p.y-.143,p.z,.019,.077,.009,0,0,k*.46)
   }else if(meeting.kind==='map'){
     for(const k of [-1,1]){
       part(box,ivory,k*.113,1.171,.137,.115,.008,.148,-.16,0,k*.11)
       part(cylinder,0xe6bc79,k*.231,1.186,.137,.014,.159,.014,Math.PI/2-.16)
     }
     for(let j=-4;j<=4;j++){
       const x=j*.045,z=.139+.047*Math.sin(j*.77)
       part(box,0x456470,x,1.172+Math.abs(x)*.11+.16*(z-.137),z,.029,.005,.009,0,-.68*Math.cos(j*.77))
       if(close)part(box,oak,x,1.187+Math.abs(x)*.11,.212,.012,.003,.017)
     }
     part(cylinder,0xa52b26,.054,1.182,.066,.023,.005,.023)
   }else{
     part(cylinder,oak,0,.49,0,.078,.49,.078)
     for(const y of [.12,.16,.79,.87])part(cylinder,y===.16||y===.79?brass:oak,0,y,0,.111,.023,.111)
     part(round,oak,0,.71,0,.121,.155,.121)
     for(const k of [-1,1])part(box,oak,0,.05,0,.299,.051,.041,0,k*.79)
     part(box,oak,0,.957,0,.33,.041,.33)
     part(box,brass,0,.996,0,.291,.009,.291)
     part(box,0x46271c,0,1.009,0,.264,.006,.264)
     if(close)for(let i=0;i<8;i++)for(let j=i%2;j<8;j+=2)
       part(box,ivory,(i-3.5)*.065,1.016,(j-3.5)*.065,.0325,.002,.0325)
     for(const k of [-1,1]){
       const c=k===1?ivory:0x321f19,move=k===1?p.white:p.black
       for(let j=0;j<8;j++){
         const x=(j-3.5)*.065
         const y=1.02+(j===4?move.lift:0),z=j===4?move.z:k*.1625
         part(cylinder,c,x,y+.023,z,.019,.026,.019)
         part(round,c,x,y+.052,z,.018,.018,.018)
         const h=[.031,.036,.042,.053,.063,.042,.036,.031][j]
         part(cylinder,c,x,1.02+h,.2275*k,.023,h,.023)
         if(close){
           const z=.2275*k
           part(cylinder,c,x,1.028,z,.028,.009,.028)
           if(j===0||j===7)part(cylinder,c,x,1.022+h*2,z,.028,.012,.028)
           else if(j===1||j===6)part(round,c,x,1.031+h*2,z-.009*k,.02,.025,.032,-.51*k)
           else part(round,c,x,1.023+h*2,z,.02,.018,.02)
           if(j===4){
             part(box,c,x,1.17,z,.005,.021,.005)
             part(box,c,x,1.175,z,.014,.005,.005)
           }
         }
       }
     }
   }
 }
 function trader(a:Actor,s:number,t:number,px:number,speed:number){
   const d=a.s+offset(a.s,s)-s
   const {i,side,role,activity,pace=0,space=0,alert=0}=a
   const meeting=a.meeting,seat=a.seatIndex??1
   const pose=meeting?meetingPose(meeting,s,seat,touring==='locals',animateActs):undefined
   const act=a.act
   const show=act?actPose(act,animateActs?t:0,animateActs?d/speed:2,i):undefined
   const working=role==='carpenter'||role==='weaver'
   const guard=role==='guard',porter=role==='porter',monk=role==='monk'
   const companion=a.companion,seated=!!a.seat,playing=!!a.player
   const cross=activity==='cross',talk=activity==='talk'||!!companion
   const sorter=role==='sorter'
   const draper=role==='seller'&&!!a.fabric&&!a.part&&i%4!==0
   const tending=sorter||draper
   const shiftWork=working||tending?workShift(i,t):undefined
   const joining=a.arrival?joinWalk((a.arrival-s)/speed):undefined
   const visitor=joining&&a.part?.seat===2?joining:undefined
   const reply=companion?exchange(companion,t):a.part?exchange(a.part,t,joining?.arrival):undefined
   const sale=a.part?.scene.kind==='bargain'?transaction(a.part,s,speed):undefined
   const style=a.dress,profile=a.nature
   const walks=activity==='pass'||activity==='patrol'
   const apprentice=role==='apprentice'
   const balcony=a.balcony!==undefined
   const {female,identity,principal}=a
   const long=female&&!playing||monk,far=!act&&d>29&&!seated&&!playing,close=d<16
   const person=profile.person
   const {scale,older,young,child,status,cut,shade}=person
   const humble=status==='patched',fine=status==='silk',trade=status==='merchant'
   const simple=humble||status==='plain'
   const cloak=!seated&&!child&&!working&&!sorter&&(fine&&style.coat<3||trade&&style.coat===0)
   const cowl=!working&&!sorter&&!child&&((humble&&style.hat===3)||monk&&cut%4===0)
   const stick=person.cane&&!cross&&!companion
   const shawl=!child&&!guard&&!monk&&!cloak&&!cowl&&!working&&!sorter&&style.coat>=6
   const straw=!guard&&!monk&&!cowl&&!child&&!fine&&!seated&&style.hat<=1
   const pleated=!seated&&!female&&!child&&!guard&&!monk&&((fine||trade)&&style.coat!==4||simple&&style.coat===5)
   const seller=role==='seller'||sorter
   const apronOn=!seated&&female&&!fine&&!child&&(working||seller&&style.sash!==0||humble&&style.sash===1)
   const rough=!seated&&!apronOn&&!pleated&&(simple&&style.coat!==3&&style.coat!==7||child)
   const bald=!principal&&!child&&!female&&!guard&&!young&&!cowl&&(older?cut%3!==1:monk||cut===5)
   const build=person.build*(female?.96:1)
   const skin=identity?.skin??skinTones[(i*3)%skinTones.length]
   const hair=principal?(female?0x522917:0x44332a):older?[0x857a6a,0xb6a991,0x645149][i%3]:hairColors[(i*5+Math.floor(i/6))%6]
   const cloth=principal?(female?0x0d5258:0x602135):guard?[0x932e27,0x84292c,0x8e3932][style.dyer%3]:monk?[0x694633,0x524033,0x725942,0x53463f][style.sash]:humble?homespun[style.tone]:
     fine?velvet[style.tone]:simple&&style.dyer===0?0xc0ad8e:dyes[style.tone]
   const trim=guard?0xe0b05e:monk?0xc0a37a:fine?0xf9cd73:humble?0x998365:trade?0xd4a75d:0xdbc69e
   const accent=principal?(female?0x18494e:0x4e1b29):humble?homespun[(style.tone+3+style.dyer)%13]:fine?velvet[(style.tone+1+style.dyer)%13]:dyes[(style.tone+2+style.dyer)%13]
   const lining=humble?0xa38e71:simple?0xd6c6a9:linen
   const bare=bald||child||style.hat>=6||humble&&style.hat===4
   const hose=[0x493834,0x363243,0x663431,0x394554,0x70644d,0x31463c,0x603649,0x44332d,0x635755][style.dyer]
   const carrying=apprentice?style.habit===1:
     !child&&!fine&&!stick&&!balcony&&!talk&&!tending&&!a.stroll&&!working&&!porter&&
     (seller?style.habit===3:female&&activity==='pass'&&style.dyer===3)
   const stroll=(a.stroll||!!companion)&&!stick&&!carrying
   const veil=female&&!straw&&!cowl&&!fine&&!child&&(working&&style.hat!==4||older||style.hat===2||seller&&style.hat===5)
   const seconds=d/speed
   const game=a.game
   const chase=game&&a.player?chaseBall(game,a.player,t):undefined
   // Friends share the same displacement down the street. Each covers
   // it with their own stride and foot phase, independent of frame rate.
   const elapsed=companion?(d+companion.scene.members[0].s-a.s)/speed:seconds
   const clock=walks?walkingClock(elapsed,companion?companion.scene.phase/8:profile.phase):undefined
   const bounded=clock?.time??0
   const path=walks?progress(profile,bounded):undefined
   const speedFactor=companion?1:stick?.68:older?.79:young?1.09:1
   const meander=a.stroll&&profile.action==='go'?.09*(Math.sin(bounded*1.6+i)-Math.sin(i)):0
   const family=a.family
   const shield=family?approach(family.adult.i,(family.child.s-s)/speed,
     family.child.x-center(family.child.s)-runnerOffset,speed,mounted,true).look:0
   const gather=family&&child?.18*shield:0
   const travel=visitor?visitor.travel:gather&&family?gather*(family.adult.s-a.s):chase?chase.at-a.s:path?-pace*speedFactor*(path.travelled-meander):0
   const at=a.s+travel
   const attention=act||working||talk||stroll||seated||playing||profile.mood==='quiet'?0:activity?alert:11+i%6
   const near=attention?ease(attention-d,0,attention*.78)*(1-ease(-d,0,5))*
     (balcony?1:1-ease(Math.abs(px-a.x),3.7,7)):0
   const aside=walks&&!companion?yieldStep(d,speed,alert,i)*(mounted?.36:1):0
   const crossingPath=cross?crossing(profile,seconds):undefined
   const lateral=(chase?.across??0)+space*(crossingPath?2*crossingPath.fraction-1:1)-aside
   const restX=visitor?a.x+center(at)-center(a.s):gather&&family?a.x+gather*(family.adult.x-a.x):
     walks||cross||playing?center(at)+side*lateral:a.x
   const clearance=restX-center(at)-runnerOffset
   const respond=!touring&&!meeting&&!act&&!working&&!balcony&&!seated&&!playing&&!apprentice&&!tending&&!sale&&d<39
   const notice=respond?approach(i,(d+travel)/speed,clearance,speed,mounted,guard):undefined
   const alertness=notice?.straighten??0
   const watchHorse=mounted?(notice?.look??0):0
   const stepAway=mounted&&(walks||activity==='watch')&&!companion&&!guard&&!stick?notice?.step??0:0
   const reaction=guard||act||working||talk||balcony||tending||apprentice||seated||playing?0:flinch(seconds,clearance,i)
   const passerby=walks&&!companion&&!a.dog&&!carrying&&!stick&&!porter&&!guard&&!monk
     ?passer(i,(d+travel)/speed,clearance):undefined
   const stall=sale&&a.part?a.part.scene.members[0]:a
   const response=(sale||seller&&!tending&&!carrying)
     ?counterReaction(sale?Math.round(a.part!.scene.phase*65536):i,(stall.s-s)/speed,stall.x-center(stall.s)-runnerOffset):undefined
   const protect=Math.max(response?.guard??0,seller&&!sale?(notice?.step??0):0)*(sale?(sale.sold?1-sale.goods:0):1)
   const dodge=Math.max((passerby?.step??0)*(older?.56:1),stepAway)
   const recoil=Math.max(guard?0:watchHorse*.45,passerby?.startle??0,reaction*(profile.mood==='quiet'?.04:profile.mood==='curious'?.25:profile.mood==='impatient'?.44:1))
   const retreat=role==='buyer'?protect*.235:0
   const x=restX+side*((walks||cross?recoil*(older?.091:.14):0)+dodge*(mounted?.22:.276)+retreat)
   const turn=walks||playing?Math.atan((center(at+1)-center(at-1))*.5):0
   const pivoting=path?.rotate??0
   const heading=(pace>0?0:Math.PI)-turn
   const facing=visitor?a.part!.facing*visitor.arrival:meeting?side*.717+(seat<0?Math.PI:0):act?act.yaw:seated?-side*Math.PI/2:a.player?(a.player>0?0:Math.PI)-turn:
     apprentice?-side*.42:a.part?a.part.facing:tending?side*Math.PI/2:working?-side*Math.PI/2:crossingPath?side*(Math.PI/2-1.37*crossingPath.turn):
     walks?heading+side*Math.sign(pace)*Math.PI*pivoting:
     activity?-side*(.83+(i%9)*.088): -side*(.91+.058*(i%7))
   const distance=visitor?-visitor.travel:chase?chase.distance:cross?lateral:path?Math.abs(pace)*speedFactor*(path.distance-meander)/Math.cos(turn):0
   const motion=visitor?visitor.motion:chase?chase.amount:path&&clock?ease(path.speed*clock.speed,0,.8):
     crossingPath?ease(crossingPath.rate,0,.8):0
   const stride=profile.stride*(stick?.78:porter?.91:long?.94:1)*(1-.105*profile.fatigue)
   const cycle=distance/(stride*scale)+profile.phase
   const gait=walkPose(profile,cycle,motion,path?.pause??0)
   const weight=gait.support
   const breath=Math.sin(t*profile.breath+i)
   const rest=(1-motion)*(.011*breath+profile.bias*.04+.019*Math.sin(.63*t+i))
   const shift=seated?rest*.28:rest-(stick?.049:older?.04:profile.pelvis)*weight
   const groundY=a.platform??a.balcony??(role?level(at):-11)
   if(role==='carpenter'&&shiftWork)sounds?.hammer(a,x-px,d,shiftWork.cycle,shiftWork.active)
   let hip=seated?.526:.949-motion*.044-gait.bob-(porter?.015:0)
   const step=(k:number)=>{
     const foot=footfall(cycle,stride,motion,k)
     const pushOff=profile.heel*(1+k*profile.imbalance)*(1-.26*profile.fatigue)
     foot.lift*=pushOff
     foot.pitch*=pushOff
     if(seated)foot.z=.428+k*.064*profile.bias
     if(path&&pivoting>0&&pivoting<1){
       const lift=Math.max(0,Math.sin(2*Math.PI*pivoting)*k)
       foot.lift+=.074*lift*lift
       foot.z+=.063*lift
     }
     if(chase&&k===side){
       foot.z+=.227*chase.kick-.146*chase.windup
       foot.lift+=.093*chase.kick+.094*chase.windup
       foot.pitch-=.28*chase.kick
     }
     // A short recovery step lifts the outside foot before the inside one.
     if(gather&&family){
       const first=k===Math.sign((family.adult.x-a.x)*Math.cos(facing)+(family.adult.s-a.s)*Math.sin(facing))
       foot.lift+=.06*Math.sin(Math.PI*ease(shield,first?0:.32,first?.62:1))**2
     }
     if(stepAway&&notice){
       const lift=k===side?notice.outer:notice.inner
       foot.lift+=.083*lift
       foot.pitch+=.17*lift
     }
     const push=(stepAway?0:dodge)+retreat*3.1
     if(push>0){
       const wave=Math.sin(Math.PI*ease(seconds,k===side?.64:.43,k===side?.23:.02))
       foot.lift+=wave*push*.095
       foot.pitch+=wave*.12*push
     }
     const along=foot.z*Math.cos(facing)-k*profile.width*build*Math.sin(facing)
     const floor=role&&!working&&!apprentice?(level(at-along*scale)-groundY)/scale:0
     const ankle=.081+foot.lift+floor
     const hipZ=-k*profile.width*gait.pelvis
     hip=Math.min(hip,ankle+Math.sqrt(Math.max(0,.872**2-(foot.z-hipZ)**2)))
     return {...foot,ankle,hipZ}
   }
   const left=step(-1),right=step(1)
   const jointAt=(foot:typeof left)=>{
     if(seated)return {z:.432,y:.477}
     const joint=knee(hip,foot.ankle,foot.z-foot.hipZ)
     joint.z+=foot.hipZ
     return joint
   }
   const leftKnee=jointAt(left),rightKnee=jointAt(right)
   const bounce=hip-.924
   const look=Math.atan2(px-x,d+travel)
   const glance=Math.atan2(Math.sin(look-facing),Math.cos(look-facing))
   const attentive=near*(1-ease(Math.abs(glance),1.52,2.38))
   const watch=attentive*(1-.8*(reply?.emphasis??0))
   const browse=stroll&&!companion?Math.sin(i+t*.78)*.28+side*(style.habit%2?1:-1)*.43*ease(Math.cos(.87*t+i),-.4,.86):0
   const headStart=path?Math.sin(pivoting*Math.PI)*side*Math.sign(pace)*.43+side*path.pause*.24:
     crossingPath?-side*.45*Math.sin(Math.PI*crossingPath.turn):0
   const pairLook=companion?(companion.seat===0?1:-1)*side*Math.sign(pace)*
     (.33+.44*(reply?.emphasis??0)+.29*(reply?.nod??0)+.12*Math.sin(t*1.58+i)):0
   const reading=a.seat==='reading'
   const study=reading?Math.sin(t*profile.breath*.82+i)*.086:0
   const observe=seated&&game?-side*Math.atan2(passBall(game,t-.12).along,space-game.space):
     seated&&!reading?.36*Math.sin(.66*t+i):0
   const back=walks&&pace<0&&profile.mood!=='quiet'&&!carrying&&!stick&&!porter&&
     (profile.mood==='curious'||i%3===0)?side*overShoulder(seconds,i)*(1-pivoting):0
   const glanceBack=back*1.08
   const dogLook=a.dog?ease(seconds,1.85,1.06)*(1-ease(seconds,.72,.24)):0
   const pauseLook=shiftWork?(1-shiftWork.active)*side*(i%2?.54:-.46):0
   const attentionWeight=Math.max(response?.attention??0,passerby?.look??0,shield,notice?.look??0)
   const laugh=(reply?.laugh??0)*(1-attentionWeight)
   const cutIn=(reply?.interject??0)*(1-attentionWeight)
   const usualLook=T.MathUtils.clamp(pauseLook+study+browse+observe+headStart+glanceBack+pairLook+
     T.MathUtils.clamp(glance,-1.02,1.02)*watch+(companion?0:(reply?.look??0)*(1-watch)),-1.27,1.27)
   // When overtaking, turn over the inside shoulder without crossing
   // the +/- pi boundary as the player comes alongside.
   const focus=walks&&pace<0?side*Math.min(1.18,Math.abs(glance)):
     T.MathUtils.clamp(glance,-1.16,1.16)*(1-ease(Math.abs(glance),2.42,Math.PI))
   const turnHead=pose?-side*seat*(pose.look+.085):show&&act?
     act.craft==='juggler'?.13*Math.sin(show.beat*Math.PI):act.craft==='painter'?side*(.35+.21*show.u):-.09*side*Math.cos(show.arc):
     usualLook+(focus-usualLook)*attentionWeight
   const impatient=fine&&!talk?Math.max(reaction,notice?.step??0):profile.mood==='impatient'?reaction:0
   const salute=!stroll&&!stick&&!talk&&!working&&!tending&&!carrying&&!guard&&!monk&&!porter&&profile.mood==='curious'
     ?watch*ease(seconds,.02,.36):0
   const idle=!act&&!working&&!playing&&!talk&&!sale&&!tending&&!guard&&!monk&&!stick&&!carrying&&!cross&&!porter&&!reading?
     personalGesture(profile,t):undefined
   if(game&&a.seat)kickabout(game,t)
   if(a.dog&&clock&&path){
     const dog=followDog(bounded,pace,i)
     const dir=Math.sign(pace),station=at-dir*dog.lag
     const offset=side*(space+.09*Math.sin(bounded*2+i))
     const speed=clock.speed*Math.max(0,dog.pace)
     const step=(Math.abs(pace)*path.distance-dog.lag)*7.3+i
     const gait=Math.min(1,speed*1.14)
     body.position.set(center(station)+offset,level(station),-s-d-travel+dir*dog.lag)
     const turn=Math.atan((center(station+.5)-center(station-.5)))
     body.rotation.set(0,(pace>0?0:Math.PI)-turn+.12*dog.sniff*side,0)
     body.scale.setScalar(1.02+.054*(i%4));body.updateMatrix()
     part(shadow,0x402012,0,.012,0,.24,1,.43)
     body.position.y+=.022*gait*Math.sin(step)**2
     body.updateMatrix()
     petBody(true,coats[i%5],.47-.219*dog.sniff,gait,step,false,t,1,i,
       .27*side*dog.sniff+.12*Math.sin(bounded*4),.62*dog.sniff)
   }
   body.position.set(x,groundY,-s-d-travel)
   body.rotation.set(0,facing,0)
   body.scale.set(scale*build,scale,scale);body.updateMatrix()
   root.copy(body.matrix)
   if(seated)bench(a.seat)
   if(!balcony){
     // Align the soft contact patch to the gradient in the street frame.
     const grade=working||apprentice?0:Math.atan((level(at+.5)-level(at-.5)))
     body.rotation.set(grade,0,0);body.updateMatrix()
     part(shadow,0x241928,0,.019,0,.58,1,.49)
     if(close&&!seated){
       part(shadow,0x372632,-.378,.017,.558,.39,1,1.02,0,-.60)
       for(const side of [-1,1]){
         const foot=side<0?left:right
         const contact=1-ease(foot.lift,.01,.16)
         if(contact<=0)continue
         const fx=side*profile.width*build,fz=foot.z+.062
         const u=(fx*Math.cos(facing)+fz*Math.sin(facing))/build
         const v=fz*Math.cos(facing)-fx*Math.sin(facing)
         part(shadow,0x271922,u,.021,v,.16*contact,1,.27*contact,0,facing)
       }
     }
     body.matrix.copy(root)
   }
   for(const k of [-1,1]){
     const fx=k*profile.width
     const foot=k===-1?left:right
     const {z:toe,ankle}=foot
     if(far){
       if(!long)limb(cylinder,hose,fx+shift,hip,foot.hipZ,fx,ankle*.6,toe,.081)
       continue
     }
     const joint=k===-1?leftKnee:rightKnee
     const shoe=guard||humble?stone:fine?0x441e21:leather
     if(!long){
       if(!pleated)limb(sleeves,hose,fx+shift,hip-.041,foot.hipZ*.91+joint.z*.09,fx,joint.y,joint.z,.092)
       part(round,hose,fx,joint.y,joint.z,.073,.076,.078)
       limb(sleeves,guard?shoe:hose,fx,joint.y,joint.z,fx,ankle,toe,.071)
       if(close&&!humble){
         const z=toe*.24+joint.z*.76,y=ankle*.24+joint.y*.76
         part(cylinder,guard?leather:accent,fx,y,z,.082,.033,.081,Math.atan2(joint.z-toe,joint.y-ankle))
       }
     }
     if(detail&&close){
       part(detail.shoe,shoe,fx,ankle+.009,toe,1,1,1,foot.pitch,k*profile.toe)
     }else part(round,shoe,fx,ankle-.016,toe+.044,.071,.061,.142,foot.pitch,k*profile.toe)
   }
   const motif=principal?0:fine?style.grain||1:trade?style.grain:!simple||humble?0:style.detail===2?3:0
   const sway=gait.cloth+.005*breath
   if(seated){
     clothes.fit(lap,motif,0,0,0)
     part(lap,cloth,0,0,0,1,1,1)
   }else if(long){
     const rustle=.019*weight+.43*gait.cloth
     const width=monk?1:.9+.052*style.skirt
     const skirtDye=monk||style.skirt>1?cloth:accent
     // The woven border and skirt must follow the same shoe. Giving
     // the cloth a little ease above the toe also keeps the legs inside
     // on the long stride and through the turn.
     const depth=width+motion*.15
     const drape=(z:number)=>z>0?Math.max(0,(z+.198)/depth-.225):Math.min(0,(z-.105)/depth+.259)
     const l=drape(left.z),r=drape(right.z)
     clothes.fit(skirt,motif,0,sway*.4,0,l,r)
     part(skirt,skirtDye,shift*.5,bounce*.5,0,width,1+bounce*.42,depth,rustle,gait.pelvis,shift*.4)
     if(!far){
       if(!humble&&style.sash!==3){
         clothes.fit(hem,0,0,sway*.4,0,l,r)
         part(hem,trim,shift*.5,bounce*.5,0,width,1+bounce*.42,depth,rustle,gait.pelvis,shift*.4)
       }
       if(apronOn){
         clothes.fit(pinafore,0,0,sway*.4,0,l,r)
         part(pinafore,lining,shift*.5,bounce*.5,.039,width,1+bounce*.42,Math.max(1,width)+motion*.15,rustle,gait.pelvis,shift*.4)
         part(round,cream,shift,.976+bounce,.115,.162,.056,.042)
       }
     }
   }
   const twist=attentionWeight*focus*.31+.39*back*(1-attentionWeight)+gait.shoulders*(porter||carrying?.32:1)
     +(!working&&!tending?turnHead*(walks?.15:.26):0)
   const lean=pose?pose.lean:act?0:seated?(reading?.165:.103)+breath*.017:playing?.16+.14*motion:working?.052+.09*shiftWork!.active:tending?.096+.115*shiftWork!.active:profile.posture+(porter?-.063:stroll?-.013:walks?.038:breath*.012)+(stick?.172:older?.103:child?-.043:0)+.036*(reply?.nod??0)
   const roll=gait.roll+shift*profile.sway*(stroll?.95:.61)+breath*.008+(talk?.026*Math.sin(t*.92+i):0)-side*recoil*.103*Math.cos(facing)
   // Rotate about the waist, leaving both foot anchors in world space.
   body.position.set(shift,.99+bounce+.038*alertness+.026*laugh,0)
   body.rotation.set(lean+gait.lean-.083*laugh-.086*alertness-.109*recoil-protect*(seller?.115:.18),twist+side*.122*recoil,roll-.09*side*dodge,'YXZ')
   body.scale.set(1,1+.006*breath,1);body.updateMatrix()
   body.matrix.multiply(pivot).premultiply(root)
   torso.copy(body.matrix)
   const tailoredLead=principal&&silkAtlas&&clothAtlas
   const topLayer=tailoredLead?(female?dressTop:coat):pleated?robe:rough?smock:tunic
   const kneeRoom=!seated&&!long
   clothes.fit(topLayer,motif,kneeRoom?style.cutLength*(rough||pleated?1:.48):0,sway,0,
     kneeRoom?Math.max(0,leftKnee.z+.44*lean-.042):0,
     kneeRoom?Math.max(0,rightKnee.z+.44*lean-.042):0)
   part(topLayer,tailoredLead?0xffffff:cloth,0,0,0,female?.927:1,1,1)
   if(shawl){
     clothes.fit(wrap,motif,0,0,0)
     part(wrap,accent,0,0,0,1.067,1,1.034,0,.08*side,.013*side)
   }
   if(cloak){
     clothes.fit(mantle,motif,.04+style.cutLength*1.35,sway*2.7,.035+.064*motion)
     part(mantle,accent,0,0,-.021,1,1,1,-.027)
   }
   if(cowl)part(hood,accent,0,0,0,1,1,1)
   part(necks,skin,0,0,0,1,1,1)
   const armPhase=gait.arm*(stroll?.54+.058*style.habit:playing?1.19:1)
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
   if(principal!=='merchant')part(belts,sash?accent:monk?trim:humble?0x977755:stone,0,1.007,0,.184,sash?.058:monk||humble?.017:.039,.153)
   if(sash&&close)part(cuffs,accent,-.098,.962,.146,.032,.073,.028,-.26,-.38,.22)
   part(collars,monk?0x503626:lining,0,0,0,female?.904:1,1,1)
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
   }else if(principal){
     if(female){
       part(box,brass,0,1.005,.157,.028,.024,.006,0,0,.785)
       part(round,0x126650,0,1.005,.163,.016,.018,.008)
     }
   }else if(simple||child){
     // A tied cord and a contrasting arris of repaired cloth.
     part(round,leather,-.062,1.008,.134,.024,.021,.022)
     for(const k of [-1,1])limb(cylinder,humble?0xaa8857:leather,-.062,1.004,.137,
       -.062+k*.031,.866+k*.034,.201,.008)
     if(!clothAtlas&&!cowl)limb(cylinder,lining,0,1.432,.139,0,1.31,.168,.014)
     if(humble&&close&&!walks&&!cross){
       const x=cut%2?.089:-.089
       part(box,accent,x,.776,.191,.054,.059,.009,.19,Math.sign(x)*.39,.14)
       for(let j=0;j<3;j++)part(box,lining,x+(j-1)*.025,.818+.004*j,.197-.01*(j-1)*Math.sign(x),.003,.009,.004,0,0,.23)
     }
   }else{
     part(box,brass,0,1.005,.157,.044,.032,.009)
     part(box,stone,0,1.005,.168,.03,.021,.005)
     if(fine&&!shawl&&!cloak&&style.sash!==3){
       // A broad fur collar, two chains and an enamel pendant.
       for(const k of [-1,1]){
         part(round,cut%3?0xd6c09f:0x6a4432,k*.128,1.418,.043,.115,cut%2?.038:.026,.119,.04,0,-k*.21)
         limb(cylinder,trim,k*.189,1.41,.138,k*.08,1.302,.18,.011)
         limb(cylinder,trim,k*.08,1.302,.18,0,1.276,.19,.01)
       }
       if(cut%2){
         part(round,brass,0,1.244,.191,.036,.048,.015)
         part(round,shade%2?0x18867b:0x9a1d32,0,1.244,.204,.021,.031,.009)
       }else for(let j=-2;j<=2;j++)part(round,cream,.033*j,1.27+.012*Math.abs(j),.193,.016,.016,.017)
     }
     if(close&&!fine&&!seated&&style.detail<3){
       part(round,stone,.159,.898,.095,.073,.094,.049,0,.47,-.08)
       part(round,leather,.165,.938,.104,.078,.049,.051,0,.47)
       part(round,brass,.185,.921,.146,.012,.013,.01)
     }
     for(const k of [-1,1]){
       if(!fine&&!clothAtlas)limb(cylinder,trim,k*.124,1.398,.107,k*.005,female?1.297:1.345,.164,.012)
       if(!clothAtlas)limb(cylinder,accent,k*.041,1.325,.157,k*.035,1.054,.129,.012)
     }
     if(!clothAtlas)for(let j=0;j<(close?5:3);j++){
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
   const emphasis=pose?pose.speak:Math.max(cutIn*.87,laugh*.77,
     (reply?.emphasis??ease(Math.sin(beat*.41+.77*i),-.65,.32))*(1-attentionWeight))
   // A vendor reaches into the display, lifts a fruit, then sets it
   // back down on the other side. The return is a second, slower reach.
   const arrange=shiftWork?shiftWork.place-shiftWork.returning:0
   const liftFruit=shiftWork?shiftWork.lift+Math.sin(Math.PI*shiftWork.returning):0
   const hammer=shiftWork?.hammer??0
   // The workpiece is fixed to the bench. Transform the contact point
   // back to the hands so it stays at the same height for tall workers.
   if(role==='carpenter'){
     body.matrix.makeRotationY(facing).setPosition(x,groundY,-s-d)
     part(box,0xd39859,.16,1.034,.65,.325,.051,.157)
     part(cylinder,iron,.171,1.102,.65,.014,.021,.014)
     body.matrix.copy(torso)
   }
   if(meeting&&pose&&seat===1){
     // A single world-space prop, independent of either person's size.
     body.matrix.set(-meeting.side*.754,0,-meeting.side*.657,meeting.x,
       0,1,0,level(meeting.at),.657,0,-.754,-meeting.at,0,0,0,1)
     tableau(meeting,pose,close)
     body.matrix.copy(torso)
   }
   if(act&&show){
     if(act.craft==='painter')body.matrix.copy(root)
     props(act,show,side)
     if(animateActs)sounds?.art(a,act.craft,x-px,d,show,i)
   }
   const hand=profile.handed
   for(const k of [-1,1]){
     const shoulder=k*(female?.186:.206),sy=1.354
     const swing=-k*armPhase*(1+profile.asymmetry*k)
     let ex=k*.243,ey=1.075+.03*swing*swing,ez=-.054-swing*.139
     let hx=k*.24,hy=.823+.069*swing*swing,hz=.051-swing*.269
     if(pose&&meeting){
       const inside=k===-side*seat
       const map=meeting.kind==='map',giver=seat===1
       const reach=map&&giver?1:inside?pose.reach:0
       if(reach){
         // Both hands support the same folded map. The guide points at
         // its inked line, then turns to show the street it leads to.
         const X=map?(giver?(inside?.211:-.211):.056+.386*pose.point):pose.x
         const Z=map?(giver?.137:.051-.079*pose.point):pose.z+(meeting.kind==='flowers'?seat*.032:0)
         const Y=map?(giver?1.171:1.248+.255*pose.point):pose.y
         const p=localPoint(meeting,X,Z)
         mat.copy(torso).invert()
         axis.set(p.x,level(meeting.at)+Y,p.z).applyMatrix4(mat)
         hx+=(axis.x-hx)*reach;hy+=(axis.y-hy)*reach;hz+=(axis.z-hz)*reach
         ex=k*.318;ey=1.117;ez=.158
       }else{
         const w=pose.speak
         hx=k*(.206+.08*w);hy=.869+.284*w;hz=.11+.205*w
         ex=k*.272;ez=.057
       }
     }else if(act&&show){
       const target=actorHand(act.craft,k,side,show)
       hx=target.x;hy=target.y;hz=target.z
       ex=k*.324;ey=1.09;ez=.14
     }else if(seated){
       ex=k*.254;ey=1.109;ez=.073
       hx=k*.149;hy=.995+.019*breath;hz=.346
       if(reading){
         const tilt=k*.177
         hx=k*.157;hy=1.12+.011*breath;hz=.331
         part(box,0x622b21,k*.089,hy+.014,hz,.097,.022,.122,-.4,0,tilt)
         part(box,0xf7e5b7,k*.089,hy+.035,hz-.009,.09,.013,.113,-.4,0,tilt)
         if(close)for(let j=-2;j<3;j++)part(box,0x997555,k*.089,hy+.049+.011*j,hz-.015+.026*j,.062,.002,.003,-.4,0,tilt)
       }
     }else if(playing){
       ex=k*(.271+.042*motion);ey=1.09;ez=-.073-.109*swing
       hx=k*(.279+.075*motion);hy=.934+.115*motion;hz=.096-swing*.216
     }else if(sale){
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
       if(protect){
         // Keep both fruit and coin in the moving palm once exchanged.
         hx+=(k*.153-hx)*protect;hy+=protect*(seller?.188:.128)
         hz+=((seller?.345:.173)-hz)*protect
         ey+=protect*.104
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
     }else if(tending){
       ex=k*.25;ey=1.145;ez=.154
       hx=k*.21;hy=1.114;hz=.367
       if(draper||k===hand){
         const sign=i%2?1:-1
         const across=sign*(arrange-.5)*(draper?.34:.57)
         const lift=(draper?.19:.25)*liftFruit
         const Y=(draper?1.31:1.28)+lift
         const Z=.605-.249*liftFruit
         axis.set(across+(draper?k*.158:0),Y,Z).applyAxisAngle(up,facing)
         axis.x+=x;axis.y+=groundY;axis.z-=s+d
         mat.copy(torso).invert()
         axis.applyMatrix4(mat)
         hx=axis.x;hy=axis.y;hz=axis.z
         ey+=lift*.62
         if(draper&&k===1){
           part(box,dyes[i%dyes.length],hx-.158,hy+.014,hz,.169,.052,.095,0,.03)
           part(box,cream,hx-.158,hy+.014,hz,.023,.054,.099)
         }else if(sorter){
           part(round,[0xc85425,0x96a140,0xe8a338][i%3],hx,hy-.054,hz+.035,.075,.08,.075)
           part(round,0x516433,hx+.037,hy+.024,hz+.041,.038,.009,.019,0,.17,.46)
         }
       }
     }else if(working){
       const weaving=role==='weaver'
       const spread=shiftWork!.active*(.5+.5*gesture)
       const lift=weaving?.142*spread:k===1?hammer*.39:0
       ex=k*.262;ey=1.112+lift*.53;ez=.18
       hx=k*.185;hy=1.18+lift;hz=.468-lift*.27
       if(!weaving){
         axis.set(k===1?.171:-.103,1.119+lift,.65-(k===1?.204+.102*hammer:0)).applyAxisAngle(up,facing)
         axis.x+=x;axis.y+=groundY;axis.z-=s+d
         mat.copy(torso).invert()
         axis.applyMatrix4(mat)
         hx=axis.x;hy=axis.y;hz=axis.z
         if(k===1){
           const y=hy+.19*hammer+.07,z=hz+.204-.08*hammer
           limb(cylinder,leather,hx,hy-.03,hz-.062,hx,y,z,.022)
           part(box,0x444143,hx,y,z,.048,.074,.061,-hammer*.76)
         }
       }else{
         hx=k*(.094+.144*spread)
         hz+=k*.061*gesture*spread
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
     }else if(stroll&&!companion&&style.habit===1){
       // Fingers loosely folded behind the back.
       ex=k*.245;ey=1.105;ez=-.135
       hx=k*.041;hy=.943+k*.022;hz=-.211
     }else if(stroll&&!companion&&style.habit===3&&k===hand){
       ex=k*.32;ey=1.096;ez=-.04
       hx=k*.163;hy=1.032;hz=.089
     }else if(companion){
       const point=k===hand?emphasis*profile.expression:0
       ex+=k*.083*point;ey+=.084*point;ez+=.132*point
       hx+=k*.142*point;hy+=.46*point;hz+=(.349-hz)*point
     }else if((talk||seller||balcony||(!activity&&i%3===0))&&k===hand){
       const wave=(reply?.greeting??(balcony?near:0))*(1-attentionWeight)
       const offer=talk?emphasis*(.24+.16*style.habit)*profile.expression:0
       const gestureAngle=-1.16+(1.12+.17*style.habit+gesture*.53)*emphasis+wave*.88
       ex=k*(.252+.092*wave);ey=1.09+.25*wave;ez=.067+.178*offer
       hx=ex+k*(.02+.039*gesture-.118*offer);hy=ey+.26*Math.sin(gestureAngle);hz=ez+.26*Math.cos(gestureAngle)
       if(talk&&a.part?.scene.kind!=='greeting'){
         // Some speakers touch the chest. Others extend an open palm or
         // point to one side. Return to rest during the listener's reply.
         const w=emphasis*profile.expression
         if(style.habit===0){
           hx+=(k*.051-hx)*w;hy+=(1.31-hy)*w;hz+=(.19-hz)*w
         }else if(style.habit===3){
           hx+=(k*.458-hx)*w;hy+=(1.288-hy)*w;hz+=(.309-hz)*w
         }else if(style.habit===4){
           hx+=(k*.146-hx)*w;hy+=(1.41-hy)*w;hz+=(.257-hz)*w
         }
       }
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
     if(idle&&idle.weight>0){
       const w=idle.weight*(1-reaction)
       const pose=(x:number,y:number,z:number,X:number,Y:number,Z:number)=>{
         ex+=(x-ex)*w;ey+=(y-ey)*w;ez+=(z-ez)*w
         hx+=(X-hx)*w;hy+=(Y-hy)*w;hz+=(Z-hz)*w
       }
       if(idle.habit==='fold')pose(k*.255,1.08,.157,-k*.168,1.167+k*.046,.178)
       else if(idle.habit==='cuff'){
         if(k===hand)pose(k*.273,1.128,.14,-k*.055+idle.rub*.014,1.164,.314)
         else pose(k*.223,1.087,.151,k*.026,1.217,.365)
       }else if(k===hand){
         if(idle.habit==='temple')pose(k*.357,1.359,.156,k*.125,1.644+.021*idle.rub,.045)
         if(idle.habit==='collar')pose(k*.271,1.196,.195,k*(.074+.014*idle.rub),1.43,.123)
         if(idle.habit==='chin')pose(k*.179,1.23,.245,k*.028,1.495,.146)
       }
     }
     if(talk&&!sale&&!pose&&k===hand){
       const raise=Math.max(cutIn,laugh)
       ey+=(1.27-ey)*raise
       hx+=(k*(.29-.18*laugh)-hx)*raise
       hy+=(1.48-hy)*raise
       hz+=(.25-hz)*raise
     }
     if(visitor){
       const walking=1-ease(visitor.arrival,.38,.94)
       ex+=(k*.243-ex)*walking;ey+=(1.075+.03*swing*swing-ey)*walking;ez+=(-.054-swing*.139-ez)*walking
       hx+=(k*.24-hx)*walking;hy+=(.823+.069*swing*swing-hy)*walking;hz+=(.051-swing*.269-hz)*walking
     }
     if(family&&shield&&a===family.adult){
       const c=family.child
       axis.set(c.x,level(c.s)+1.23*c.nature.person.scale,-c.s).applyMatrix4(mat.copy(torso).invert())
       if(k===Math.sign(axis.x)){
         hx+=(axis.x-hx)*shield;hy+=(axis.y-hy)*shield;hz+=(axis.z-hz)*shield
       }
     }
     if(protect&&seller&&!sale){
       hx+=(k*.227-hx)*protect;hy+=(1.158-hy)*protect
       hz+=(.446-hz)*protect;ey+=(1.15-ey)*protect
     }
     if(impatient&&k===hand&&!porter&&!stick&&!carrying&&!guard&&!monk){
       ex+=k*.064*impatient;ey+=.19*impatient;ez+=.083*impatient
       hx+=(k*.398-hx)*impatient;hy+=(1.443-hy)*impatient;hz+=(.253-hz)*impatient
     }
     if(recoil&&!impatient&&!carrying&&!stick&&!guard&&!monk&&!talk&&!seller&&!porter){
       // Draw the forearms towards the chest and protect the near shoulder.
       const brace=recoil*(k===-side?1:.53)
       hx+=(-hx+k*.18)*brace
       hy+=(1.31-hy)*brace
       hz+=(.267-hz)*brace
       ey+=(1.116-ey)*brace
     }
     // Prop contacts are constrained by their shared world coordinates.
     // Free gestures can instead be solved for a fixed upper and lower arm.
     if(!working&&!tending&&!carrying&&!guard&&!stick&&!porter&&!sale){
       const joints=bendArm(shoulder,sy,ex,ey,ez,hx,hy,hz)
       ex=joints.ex;ey=joints.ey;ez=joints.ez
       hx=joints.hx;hy=joints.hy;hz=joints.hz
     }
     const gathered=!guard&&!monk&&!humble&&!shawl&&style.sleeve<=1
     const rolled=!fine&&!guard&&!monk&&style.sleeve>=5
     const upper=gathered?.113:monk||fine?.099:guard?.086:humble?.073:.083
     const cuff=principal?(female?0x135259:0x56182a):monk||fine?cloth:guard?stone:rolled?skin:style.sleeve===3?accent:lining
     if(guard)part(round,iron,shoulder,sy,0,upper*1.16,.093,upper*1.21)
     limb(gathered?puffed:upperSleeves,guard||monk||humble||style.sleeve===4?cloth:working?lining:accent,shoulder,sy,0,ex,ey,ez,upper)
     limb(rolled?(detail&&close?detail.arms:sleeves):cuffs,cuff,ex,ey,ez,hx,hy,hz,monk?.081:rolled?.052:.062)
     if(rolled||gathered)limb(rolled?cuffs:cylinder,rolled?lining:trim,ex,ey,ez,
       ex+(hx-ex)*.21,ey+(hy-ey)*.21,ez+(hz-ez)*.21,rolled?.077:.086)
     if(rolled||gathered)part(round,monk||fine?cloth:guard?leather:lining,ex,ey,ez,.054,.054,.056)
     if(close){
       const band=guard?brass:monk?cloth:trim
       if(!rolled)limb(cylinder,band,hx+(ex-hx)*.29,hy+(ey-hy)*.29,hz+(ez-hz)*.29,
         hx+(ex-hx)*.16,hy+(ey-hy)*.16,hz+(ez-hz)*.16,.06)
       if(!detail)part(round,guard?leather:skin,hx-k*.033,hy+.015,hz+.021,.019,.035,.02,-.5)
     }
     if(detail&&close){
       palm(k===1?detail.right:detail.left,guard?leather:skin,female?.84:.935,hx,hy,hz,ex,ey,ez)
     }else part(round,guard?leather:skin,hx,hy,hz,.042,.076,.048,-Math.atan2(hz-ez,ey-hy))
   }
   const speech=talk||!!sale||seller&&!tending
   sounds?.person(a,x-px,d+travel,groundY,speech,cycle,motion,emphasis)
   const speaking=speech?emphasis*(.52+.31*Math.sin(t*(11+profile.phase*4)+i)+.17*Math.sin(t*19+i*.29)):0
   const aim=turnHead+(idle?.habit==='temple'?.13*idle.weight*hand:0)
   const tilt=pose?pose.tilt:act&&show?act.craft==='juggler'?-.34-.13*Math.cos(show.beat*3.14):
     act.craft==='painter'?.31-.21*show.u:act.craft==='flag'?-.25:-.17:
     .24*dogLook+(reading?.352:playing?.3+.19*(chase?.kick??0):seated&&game?.21:0)+(idle?.habit==='cuff'?.241*idle.weight:0)+(sale?.24*Math.max(sale.coin,sale.goods,sale.inspect):0)-.139*recoil+(shiftWork?.11+.21*shiftWork.active+.08*shiftWork.inspect:porter?.084:child&&!playing?-.19:stick?-.079:0)+breath*.039+.045*speaking+.142*(reply?.nod??0)
   body.position.set(0,1.603,.018)
   body.rotation.set(tilt-.18*laugh-.18*watchHorse+.07*cutIn,aim+.096*gesture-twist*.65,-roll*.7+gesture*.026)
   const head=principal?(female?.969:1.014):child?1.18:young?1.075:1
   body.scale.set(head*(principal?(female?.955:1.04):.93+i%5*.036)/build,head*(principal?1:1+(i%3-1)*.057),head)
   body.updateMatrix();body.matrix.premultiply(torso)
   const blink=1-.96*Math.max(0,Math.cos(t*(1.27+.11*(i%6))+i))**480
   const photo=portrait&&!child
   if(identity&&detail&&likenesses&&d<19){
     likenesses.setXYZW(detail.face.count,identity.tile,1-blink,speaking,principal?(female?-.09:.22):profile.bias)
     part(detail.face,skin,0,0,0,1,1,1)
     if(!cowl&&!bald){
       part(detail.locks,hair,0,0,0,female?1.06:1,guard||!female&&!bare?.89:1,veil?.976:1.02)
     }else if(bald){
       part(round,hair,0,.002,-.077,.091,.068,.054)
       for(const k of [-1,1])part(round,hair,k*.079,.023,-.043,.017,.041,.046,-.25)
     }
     if(!principal&&female&&(fine||trade))for(const k of [-1,1])part(round,brass,k*.097,-.031,.003,.004,.009,.005)
   }else{
     if(close)portrait?.setXYZW(face.count,child?-1:(older?2:0)+(female?1:0),1-blink,speaking,profile.bias)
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
       if(!guard&&!bald&&!cowl&&style.locks!==1)part(round,hair,k*.046,.083,.061,.059,.026,.037,.16,0,k*.27)
       if(!bald&&!cowl&&!guard&&!veil&&(style.locks===1||style.locks===3)){
         // Curls over the ears, with a different part and fall on each side.
         const sign=style.locks===3?1:-1
         for(let j=0;j<4;j++)part(round,hair,k*(.093+.007*Math.sin(i+j)),
           .064-j*.028+.012*k*sign,.048-.035*j,.033,.036,.034,.22,k*.09)
       }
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
     if(photo&&close&&!female&&!young&&!monk&&(style.detail===1||style.detail===6)){
       // The beard wraps around the sculpted chin, leaving the lips visible.
       const length=style.detail===6?.07:.038
       part(round,hair,0,-.116,.065,.056,length,.034,-.14)
       for(const k of [-1,1]){
         part(round,hair,k*.056,-.083,.062,.047,.021,.022,0,k*.68,k*.67)
         part(round,hair,k*.076,-.057,.042,.026,.042,.02,-.41,k*.74,k*.22)
       }
     }
   }
   if(principal){
     part(female?pearlBraid:capMerchant,0xffffff,0,0,0,1,1,1)
   }else if(guard){
     part(round,iron,0,.081,-.009,.136,.11,.143)
     part(round,brass,0,.054,.003,.149,.019,.158)
     part(round,0x8e2222,0,.23,-.047,.024,.096,.042,-.61)
   }else if(straw){
     const w=.82+style.detail*.044
     part(brim,[0xcea861,0x986439,0xb38243,0xc99a5c][style.sash],0,.095,0,w,.91+.116*(cut%3),w,.028,0,style.hatTilt)
   }else if(cowl){
     part(round,accent,0,.139,-.04,.086,.049,.112)
   }else if(female){
     const tie=style.habit%2?trim:accent
     if(veil){
       const fabric=[0xf1dfbd,0xbba488,0xccc6a9,0xcdab83][style.detail%4]
       part(veils,fabric,0,.003,-.003,1.022,.98+.018*style.locks,1.023,-.005,0,style.hatTilt*.24)
       if(trade)part(round,trim,0,.101,-.024,.121,.009,.139,-.04,0,style.hatTilt*.3)
     }else{
       if(fine&&cut%3!==0){
         part(round,brass,0,.107,-.023,.124,.016,.143,-.081)
         for(let j=-3;j<=3;j++)part(round,cream,.109*Math.sin(j*.42),.096,.125*Math.cos(j*.42)-.011,.011,.011,.011)
       }
       if(style.locks<2){
         // A linen ribbon holds a coiled plait high or low at the nape.
         const height=style.locks===1?.108:.018
         part(round,hair,0,height,-.13,.089,.073,.073)
         part(round,tie,0,height,-.14,.093,.017,.068,.12)
       }else if(style.locks<4){
         for(const k of [-1,1]){
           part(round,hair,k*.089,.024,-.081,.051,.089,.064,.47)
           part(round,tie,k*.09,.016,-.088,.053,.012,.064,.47)
         }
       }else{
         const n=style.locks===4?5:8
         for(let j=0;j<n;j++){
           const sway=.017*weight*j/n
           part(round,j===n-2?tie:hair,.012*Math.cos(j*Math.PI)+sway,.052-j*.033,-.131-.008*j,.035,.034,.035)
         }
       }
     }
   }else if(bare&&!monk){
     if(!bald&&(!identity||d>=19))for(let j=-2;j<=2;j++){
       const a=j*.69
       part(round,hair,.082*Math.sin(a),.089+.008*Math.cos(j+i),.076*Math.cos(a),.043,.038,.037,.14,0,.23*j)
     }
   }else if(!monk){
     const shape=style.hat%4
     const capDye=i%3?accent:cloth
     part(cap,capDye,0,.075,0,1+.057*shape,.71+.22*shape,1+.031*shape,0,0,style.hatTilt)
     if((style.detail===4||style.detail===5)&&!identity){
       // A rolled chaperon with a short tail falling beside one ear.
       const k=style.hatTilt<0?-1:1
       part(round,capDye,0,.126,-.019,.155,.069,.153,.12,0,style.hatTilt)
       part(round,capDye,k*.115,.013,-.106,.054,.15,.062,.36,0,k*.021)
       part(round,capDye,k*.13,-.112,-.16,.045,.086,.049,.46,0,.15*k)
     }
     if(fine){
       if(!identity)part(round,trim,0,.1,0,.131,.011,.136)
       if(cut%3===0)part(round,cream,-.106,.182,.014,.026,.108,.019,-.55,0,.27)
     }
     if((trade||fine)&&i%5!==1)part(round,brass,-.091,.119-.091*style.hatTilt,.105,.01,.01,.009)
     if(close&&i%3===0&&!identity)for(const k of [-1,1]){
       for(let j=0;j<3;j++)part(round,hair,k*(.093-j*.019),-.003+.012*j,-.047-.033*j,.036,.071-j*.007,.03,.13*j)
     }
   }
 }
 const coats=[0xc36a31,0x514950,0xe6cfaa,0x816249,0x392d33]
 const plumage=[0x697584,0x94a2b3,0x535868,0x847879,0xc0c1bc]
 function pets(group:Wildlife[number],s:number,t:number,px:number,speed:number){
   const {at,kind,alert,duration,manner,direction,angle}=group
   const hen=kind==='hen',dog=kind==='dog'
   // Calm cats watch from outside the running lanes. Others pad along
   // the edge or bound away, turning the head independently of the body.
   const watch=!hen&&!dog&&manner<.38
   const stroll=!hen&&!dog&&manner>=.38&&manner<.65
   for(const p of group.members){
     const {side,phase,stride}=p
     const dist=at+p.z-s
     if(dog){
       const lateral=side*(3.12+p.x*.18)
       const dx=center(at)+lateral-px
       const dogPose=dogRun(group,dist,speed,dx)
       const a=at+p.z+dogPose.run
       const x=lateral-side*.18*dogPose.gait
       const step=phase+dogPose.run*6.2
       const yaw=-side*(Math.PI*.52+dogPose.turn*Math.PI*.48)
       body.position.set(center(a)+x,ground(a,x),-a)
       body.rotation.set(0,yaw-Math.atan(center(a+.5)-center(a-.5))*dogPose.turn,0)
       body.scale.setScalar(1.32*p.scale);body.updateMatrix()
       part(shadow,0x402012,0,.012,0,.235,1,.43)
       if(dogPose.bark)sounds?.bark(group,body.position.x-px,a-s,p.tone)
       body.position.y+=.043*dogPose.gait*Math.sin(step)**2
       body.updateMatrix()
       petBody(true,coats[p.tone],.47+.042*dogPose.look,dogPose.gait,step,false,t,stride,phase,
         side*dogPose.look*(.59+.47*dogPose.turn),-.17*dogPose.jaw,dogPose.jaw)
       continue
     }
     const u=ease(alert-dist-p.delay,0,duration)
     const flee=watch?0:u
     const motion=4*flee*(1-flee)
     const step=phase+flee*stride*(stroll?15:23)
     const bound=!hen&&!dog&&!stroll&&!watch&&direction===1
     const travel=stroll?1.7:2.1+p.reach*.33
     const start=watch||stroll?2.59+p.x*.12:1.04+p.x*.31
     const edge=hen?3.15+p.x*.28:2.68+p.x*.09
     const x=side*(start+(edge-start)*flee+.09*p.bend*Math.sin(flee*Math.PI))
     const a=at+p.z+flee*travel
     const coat=coats[p.tone]
     const lift=(bound?.16:.044)*motion*Math.abs(Math.sin(step))
     const facing=watch?-side*(angle+.16*Math.sin(t+phase)):
       side*(Math.PI-Math.atan2(edge-start,travel)+(1-u)*.27*p.bend)
     body.position.set(center(a)+x,ground(a,x),-a)
     body.scale.setScalar(p.scale)
     body.rotation.set(0,facing,0)
     body.updateMatrix()
     part(round,0x684930,0,.012,0,.16,.012,.33)
     body.position.y+=lift
     body.updateMatrix()
     if(hen){
       const cock=p===group.members[0]
       const c=cock?0x92371b:p.tone<2?cream:0x96401f
       if(cock){
         sounds?.cock(group,body.position.x-px,a-s,speed)
         part(feathers,0xb65a20,0,.355,.11,.09,.149,.092,.35)
         for(const k of [-1,0,1])part(feathers,0x183e36,k*.043,.36,-.234,.043,.049,.18,.99+k*.18)
       }
       const h=cock?.452+.012*Math.sin(step):.37-.14*(1-motion)*Math.max(0,Math.sin(t*5*stride+phase))
       part(feathers,c,0,.22,0,.151,.172,.216)
       part(feathers,c,0,h,.157,.082,.112,.088)
       part(round,0xb5201b,0,h+.1,.162,.026,cock?.084:.057,cock?.078:.058)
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
     const glance=watch?side*(angle-Math.atan2(Math.abs(x),Math.max(.1,dist)))*u:side*.54*(1-u)
     petBody(dog,coat,h,motion,step,bound,t,stride,phase,glance,0)
   }
 }
 function petBody(dog:boolean,coat:number,h:number,motion:number,step:number,bound:boolean,
                  t:number,stride:number,phase:number,glance:number,pitch:number,jaw=0){
     part(fur,coat,0,.311,0,.145,.145,.334)
     part(round,cream,0,.33,.204,.107,.136,.099)
     if(dog)part(round,0xad2621,0,h-.119,.256,.142,.058,.141)
     for(const d of [-1,1]){
       for(const leg of [-1,1]){
         const phase=step+(leg*(bound?1:d)>0?0:Math.PI)
         const sweep=motion*Math.sin(phase)
         part(fur,coat,d*.079,.26,leg*.19+sweep*.03,.077,.124,.103,-sweep*.46)
         part(cylinder,coat,d*.076,.174,leg*.203+sweep*.069,.042,.149,.046,-sweep*.64)
         part(round,cream,d*.076,.042+.082*motion*Math.max(0,Math.cos(phase))**2,leg*.203+sweep*.148+.027,.045,.045,.069)
       }
     }
     for(let j=0;j<6;j++){
       const curl=.023*j*Math.sin((dog?6:2)*stride*t+phase-j*.26)
       part(fur,j===5?cream:coat,curl,.322+j*(.065-.044*motion),-.265-j*(.044+.023*motion),.044,.067,.051,.48)
     }
     torso.copy(body.matrix)
     body.position.set(0,h,.297)
     body.rotation.set(pitch+.1*Math.sin(t*stride+phase),glance+.13*Math.cos(t*2+phase),.08*Math.sin(phase+t))
     body.scale.setScalar(1);body.updateMatrix();body.matrix.premultiply(torso)
     part(fur,coat,0,0,0,.126,.127,.143)
     if(jaw>0){
       part(round,0x3c2022,0,-.086-.036*jaw,.142,.065,.034,.081)
       part(round,cream,0,-.10-.067*jaw,.139,.072,.022,.085,.3*jaw)
     }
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
 function pigeons(group:Wildlife[number],s:number,t:number,px:number){
   const {at,alert,duration,manner}=group
   for(const p of group.members){
     const {side,scale,phase}=p
     const station=at+p.z,local=side*p.x
     // Accelerate out of the first wingbeat, then keep flying past the
     // camera. Clamping the whole flight would leave birds hovering.
     const flight=Math.max(0,alert-(station-s)-p.delay)*p.stride/duration
     const a=flight<.22?flight*flight/.44:flight-.11
     const b=ease(flight,0,.19),arc=Math.sin(Math.min(1,a)*Math.PI)**2
     const climb=1-Math.exp(-1.6*a)
     const line=flightLine(p,group.direction)
     const bank=ease(flight,.14,.56)*line.turn
     const beat=t*p.beat+phase+1.26*Math.sin(Math.min(1,flight)*Math.PI)
     const glance=(1-b)*ease(station-s,alert+6,alert)*Math.atan2(px-center(station)-local,Math.max(1,station-s))
     const peck=(1-b)*Math.max(0,Math.sin(phase+t*4*p.stride))**4
     const across=line.across+(manner<.4?2:0),forward=line.forward
     const x=local+center(station)+side*(across*a+p.bend*arc)+bank*.74*a
     const y=ground(station,local)+.16+p.rise*climb+.49*arc+.034*b*Math.sin(beat)
     body.position.set(x,y,-station-forward*a)
     const heading=Math.PI-Math.atan2(side*(across+(a<1?Math.PI*p.bend*Math.sin(2*Math.PI*a):0))+.74*bank,forward)
     body.rotation.set(-.54*b*(1-climb),heading+(1-b)*p.bend*1.6,side*.18*arc+.32*bank,'YXZ')
     body.scale.setScalar(scale);body.updateMatrix()
     const c=plumage[p.tone]
     part(feathers,c,0,0,0,.089,.092,.158,-.33+.36*peck)
     torso.copy(body.matrix)
     body.position.set(0,0,.08);body.rotation.set(0,-glance,0);body.scale.setScalar(1)
     body.updateMatrix();body.matrix.premultiply(torso)
     part(feathers,0x415962,0,.099-.144*peck,.027+.034*peck,.057,.073,.059)
     part(round,0xd78b46,0,.095-.183*peck,.093+.017*peck,.016,.014,.039)
     for(const k of [-1,1])part(round,0x241709,k*.05,.115-.144*peck,.05+.034*peck,.009,.009,.009)
     body.matrix.copy(torso)
     part(box,0x374150,0,-.018,-.158,.062,.019,.102,.18)
     for(const k of [-1,1]){
       part(feathers,0x49525b,k*.066,.017,-.026,.041,.067,.14)
       if(b>.01)part(wing,c,k*.05,.048,0,k*b,b,b,Math.PI/2,0,k*Math.sin(beat)*(1.13-.5*climb))
       else part(cylinder,0xae6038,k*.042,-.104,0,.009,.052,.01)
     }
   }
 }
 // Window residents use the street's existing heads, textiles and hands.
 // Their elbows stay on the stone while the upper body can lean forward.
 const sheets=seats.length?windowLinen(scene):undefined
 const watchers=seats.map(seat=>{
   const i=seat.id>>>2,female=!!(i&8),older=i%5===1
   return {...seat,day:household(seat.id,0),i,female,older,identity:likeness(i,female,false,older)}
 })
 function atWindow(a:typeof watchers[number],s:number,t:number,px:number,speed:number){
   const {i,x,y,nx,female,older,identity}=a
   const at=a.s+offset(a.s,s),ahead=at-s
   if(ahead< -10||ahead>62)return
   const day=a.day,phase=day.phase,beat=Math.sin(.94*t+phase)
   const opening=a.hinged&&day.activity==='shutters',washing=day.activity==='linen'&&y-level(a.s)>1.38
   const seconds=motion?ahead/speed:-1
   const pull=opening?ease(day.wait-seconds,.04,.48):1
   const flick=washing?snap(day,t):0
   const size=.96+(i%7)*.021,tilt=.295+.037*(i%4)+.022*beat
   const dye=dyes[i%dyes.length],trim=i%3?cream:homespun[i%homespun.length]
   const yaw=nx*Math.PI/2
   body.position.set(x,y,-at)
   body.rotation.set(0,yaw,0)
   if(a.hinged){
     // The hinge line is fixed in the opening, independent of body scale.
     body.scale.setScalar(1);body.updateMatrix()
     const w=a.width/2,h=a.height-.07
     for(const k of [-1,1]){
       const angle=opening?shutter(day,seconds,k).angle:2.91
       const cos=Math.cos(angle),sin=Math.sin(angle)
       const panel=(u:number,z:number,Y:number,width:number,height:number,depth:number,tint:number)=>
         part(box,tint,k*(w-u*cos+z*sin),Y,.058+u*sin+z*cos,width,height,depth,0,k*angle)
       const stain=i%2?0x33605a:0x894627
       panel(w*.5,0,h*.5,w*.495,h*.49,.023,stain)
       for(let j=1;j<4;j++)panel(j*w*.25,.024,h*.5,.006,h*.49,.002,0x382820)
       for(const y of [.18,.8])panel(w*.5,0,h*y,w*.49,.041,.039,0x533627)
       for(const y of [.18,.8])panel(w*.21,0,h*y,w*.21,.014,.048,0x2a2520)
     }
   }
   body.scale.setScalar(size)
   body.updateMatrix()
   torso.copy(body.matrix)
   if(washing)sheets?.hang(torso,day,t)
   // Pitch around the waist, recessed behind the sill.
   body.position.set(0,-1.055*Math.cos(tilt),-.063-1.055*Math.sin(tilt)-.43*(1-pull))
   body.rotation.set(tilt,0,0)
   body.scale.set(1,1,1)
   body.updateMatrix();body.matrix.premultiply(torso)
   clothes.fit(tunic,i%4,0,0,0)
   part(tunic,dye,0,0,0,female?.955:1,1,1)
   part(necks,identity.skin,0,0,0,1,1,1)
   part(collars,trim,0,0,0,1,1,1)
   root.copy(body.matrix)
   body.matrix.copy(torso)
   const glance=day.activity==='rest'?0:pull*ease(ahead,-4,4)*(1-ease(ahead,11,24))
   const chin=day.activity==='rest'?.5+.5*Math.sin(.63*t+phase):0
   for(const k of [-1,1]){
     let ex=k*.233,ey=.064,ez=.188
     const f=k===(i%2?1:-1)?chin:0
     let hx=k*(.045+f*.023),hy=.061+.303*f,hz=.323-.114*f
     if(opening){
       const {angle,reach}=shutter(day,seconds,k)
       const w=a.width*.5/size
       hx+=(k*(w-Math.cos(angle)*w*.61)-hx)*reach
       hy+=(.38-hy)*reach
       hz+=(.01+Math.sin(angle)*w*.61-hz)*reach
       ex+=k*.075*reach;ey+=.074*reach;ez-=.35*(1-pull)
     }else if(washing){
       hx=k*.285;hy=.158+.248*flick;hz=.452+.085*flick
       ex+=k*.048;ey+=.14*flick;ez+=.057*flick
     }
     limb(upperSleeves,dye,k*.198,.307,.055-.43*(1-pull),ex,ey,ez,.088)
     limb(cuffs,trim,ex,ey,ez,hx,hy,hz,.059)
     if(detail&&ahead<17)palm(k===1?detail.right:detail.left,identity.skin,.87,hx,hy,hz,ex,ey,ez)
     else part(round,identity.skin,hx,hy,hz,.058,.039,.061)
   }
   const look=nx?-nx*Math.atan2(ahead,Math.abs(px-x)):Math.atan2(px-x,Math.max(ahead,1))
   body.position.set(0,1.603,.018)
   body.rotation.set(-.19+.078*beat+.16*glance,
     T.MathUtils.clamp(.19*Math.sin(.51*t+phase)+.78*look*glance,-1,1),.064*beat,'YXZ')
   body.updateMatrix();body.matrix.premultiply(root)
   const hair=older?0x95816e:hairColors[i%hairColors.length]
   if(detail&&likenesses&&ahead<21){
     likenesses.setXYZW(detail.face.count,identity.tile,Math.max(0,Math.cos(1.43*t+phase))**440,0,(i%7-3)*.1)
     part(detail.face,identity.skin,0,0,0,1,1,1)
     part(detail.locks,hair,0,0,0,1,1,1)
   }else{
     part(round,identity.skin,0,0,.015,.099,.13,.11)
     part(round,hair,0,.072,-.009,.109,.074,.124)
   }
   if(female&&i%3)part(veils,trim,0,.003,0,1.03,1,1.04)
   else if(female)part(round,hair,0,.057,-.115,.091,.072,.076)
   else if(i%4)part(cap,dye,0,.057,0,1.07,1,1.06,0,0,.11)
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
 return (s:number,t:number,x:number,animals:Wildlife,seed=0,speed=kmh(s)/3.6,route?:Item[],tour:boolean|'locals'=false,onHorse=false)=>{
   mounted=onHorse
   runnerOffset=x-center(s)
   if(seed!==currentSeed||touring!==tour)populate(seed,route,animals,tour)
   body.rotation.order='XYZ'
   for(const b of batches)b.count=0
   people(s,s,t,x,speed)
   if(s<7)people(s+finish,s,t,x,speed)
   if(s>=finish-60)people(s-finish,s,t,x,speed)
   for(const group of animals){
     if(group.at>s+44)break
     if(group.at<s-(group.kind==='dog'?17:12)||group.kind==='swift')continue
     if(group.kind==='pigeon')pigeons(group,s,t,x)
     else pets(group,s,t,x,speed)
   }
   for(const watcher of watchers)atWindow(watcher,s,motion?t:0,x,speed)
   sheets?.finish()
   if(likenesses&&detail?.face.count)likenesses.needsUpdate=true
   if(portrait)portrait.needsUpdate=true
   clothes.update()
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
