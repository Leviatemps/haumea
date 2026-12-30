import type {Wildlife} from './wildlife'
import * as T from 'three'
import {workshops,population,type Resident,marketStall,stallX} from './quarter'
import {center,ease,finish,offset,level,kmh} from './course'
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
 type Actor={x:number,s:number,i:number,side:number,balcony?:number,role?:string}&Partial<Pick<Resident,'activity'|'pace'|'alert'|'space'>>
 const locals:Actor[]=[]
 for(const [index,[side,s]] of terraces.entries()){
   for(const k of [0,1]){
     locals.push({x:side*(5.78+.22*k),s:s-3+3*k,i:index+k+1,side,balcony:ground(s,4)-.28})
   }
 }
 for(let i=0;i<15;i++){
   const s=219+i*8
   locals.push({x:-7.76,s:s+2.6,i,side:-1})
   if(s>248&&s<323)locals.push({x:-2.22,s:s-.7,i:i+3,side:1})
 }
 for(const s of [222,237,343,357,374])locals.push({x:6.48,s,i:s%9,side:1})
 for(const [i,w] of workshops.entries()){
   locals.push({x:w.x,s:w.s,i:i*2+1,side:w.side,role:w.weaver?'weaver':'carpenter'})
   if(i%2===0)locals.push({x:w.x+w.side*.48,s:w.s+2.22,i:i+2,side:w.side,role:'apprentice'})
 }
 for(let s=1005;s<1500;s+=10)for(const d of [-1,1]){
   if(marketStall(s,d))locals.push({x:stallX(s,d)-d*1.22,s,i:Math.floor(s/10)+d+1,side:d,role:'seller'})
 }
 let actors:Actor[]=[],currentSeed:number|undefined
 function populate(seed:number){
   currentSeed=seed
   actors=locals.concat(population(seed)).sort((a,b)=>a.s-b.s)
 }
 const gowns=[0x9b3727,0x296963,0x42618a,0x7d303e,0x938443,0x894327]
 function trader(a:typeof actors[number],s:number,t:number,px:number,speed:number){
   const d=a.s+offset(a.s,s)-s

   const {i,side,role}=a
   const working=role==='carpenter'||role==='weaver'
   const guard=role==='guard',porter=role==='porter',monk=role==='monk'
   const {activity,pace=0,space=0,alert=0}=a
   const cross=activity==='cross',talk=activity==='talk'
   const walks=activity==='pass'||activity==='patrol'
   const seconds=d/speed
   const travel=walks?pace*2.85*Math.tanh(seconds/2.85):0
   const at=a.s+travel
   const across=cross?ease(d,8,49):0
   const stride=cross?Math.sin(across*space*9)*Math.min(1,across*(1-across)*10):
     walks?Math.sin(travel*4.74+i)*Math.max(0,1-(travel/(2.85*pace))**2):0
   const balcony=a.balcony!==undefined
   const attention=activity?alert:13+i%4
   const near=attention?ease(attention-d,0,attention*.78)*(1-ease(-d,0,5))*
     (balcony?1:1-ease(Math.abs(px-a.x),3.7,7)):0
   const stepAside=walks&&alert?(.36+i%7*.064)*ease(d,4,alert)*(1-.32*ease(side*(px-center(s)),0,1.9)):0
   const x=activity?center(at)+side*(space*(1-2*across)-stepAside):
     a.x+side*(role?0:balcony?-.08:.39)*near
   const female=role==='weaver'||(!working&&!guard&&!porter&&!monk&&i%2===0),skin=[0xd39363,0xe9a97b,0xb96e48][i%3]
   const cloth=guard?0x9d2622:monk?0x684632:gowns[Math.floor(i/2)%gowns.length],hair=i%3?0x412316:0x704024
   const look=T.MathUtils.clamp(Math.atan2(px-x,Math.max(d,.2)),-1.32,1.32)
   const waveAtCustomer=.5+.5*Math.sin(t*2.9+i)
   const facing=working?-side*1.57:cross?side*(1.57+Math.PI*(1-ease(d,2,9))):
     talk?(pace>0?0:Math.PI)-side*.14:
     walks?(pace>0?0:Math.PI)-Math.atan((center(at+1)-center(at-1))*.5):
     activity?-side*(.83+(i%9)*.088)+look*near*.21:
     -side*1.17*(1-near)+look*near
   const scale=.9+(i%8)*.026
   body.position.set(x,a.balcony??(role?level(at):-11),-s-d-travel);body.scale.set(scale*(.92+i%6*.037),scale,scale)
   body.rotation.set(0,facing,working?0:side*near*.055);body.updateMatrix()
   torso.copy(body.matrix)
   if(!balcony)part(round,0x624735,0,.012,0,.39,.015,.255)
   if(female||monk)part(skirt,cloth,0,0,0,1,1,.91)
   part(tunic,cloth,0,0,0,1,1,.72)
   if((balcony||role)&&d>30){
     for(const side of [-1,1])part(cylinder,cream,.246*side,1.18,.06,.085,.224,.1,-.28)
     if(porter)part(box,0xa5602b,0,1.19,.445,.368,.204,.243)
     if(!female&&!monk)for(const k of [-1,1])part(cylinder,0x513a36,k*.107,.37,0,.099,.352,.104)
     part(round,skin,0,1.585,0,.133,.178,.128)
     part(round,female?cream:hair,0,1.69,0,.145,.116,.148)
     return
   }
   part(round,leather,0,1,0,.204,.062,.157)
   part(box,brass,0,1,.16,.047,.03,.008)
   part(round,cream,0,1.408,.05,.17,.052,.125)
   if(female&&!balcony&&!working)part(round,cream,0,.59,.22,.187,.417,.052,-.22)
   if(guard){
     part(box,0xbfb8a4,0,1.236,.118,.181,.151,.055)
     part(box,brass,0,1.22,.182,.065,.065,.016,0,0,.78)
     part(cylinder,leather,-.325,1.18,.34,.026,1.15,.026)
     part(cylinder,0xb3ada3,-.325,2.4,.34,.057,.12,.057)
   }
   if(monk)part(round,cloth,0,1.446,-.113,.24,.21,.194)
   if(porter){
     part(box,0xa5602b,0,1.19,.445,.368,.204,.243)
     for(const a of [-1,1]){
       part(box,0xe29d4a,a*.286,1.19,.69,.041,.217,.022)
       part(box,0xcf8e49,0,1.19+a*.16,.69,.376,.038,.02)
     }
   }
   const sway=.03*Math.sin(t*2+i)
   for(const k of [-1,1]){
     if(!female&&!monk){
       const offset=walks||cross?.23*k*stride:.08*k*(1+near)
       part(cylinder,0x513a36,k*.107,.43,offset*.58,.092,.325,.094,-offset*1.49)
       part(round,leather,k*.11,.12+.065*Math.max(0,k*Math.cos(travel*4.74+i))*Math.abs(stride),offset+.035,.102,.136,.154)
     }
     if(working){
       const blow=k===1?Math.pow(.5+.5*Math.sin(t*5+i),2):0
       const lift=role==='weaver'?.16*waveAtCustomer:blow*.46
       const z=.5-.11*lift
       part(round,cloth,k*.228,1.33,.047,.118,.14,.133)
       part(round,cream,k*.237,1.23,.178,.098,.218,.088,-.76)
       part(cylinder,cream,k*.237,1.143+lift*.48,.379,.078,.147+lift*.29,.079,1.57-Math.atan2(lift,.245))
       part(round,skin,k*.237,1.135+lift,z,.077,.082,.07)
       if(k===1&&role==='carpenter'){
         part(cylinder,leather,.237,1.16+lift,z+.096,.031,.194,.032,1.57-blow*.76)
         part(box,0x454046,.237,1.171+lift+blow*.119,z+.242,.063,.098,.074,-blow*.76)
       }
       if(role==='weaver')part(box,cloth,k*.127,1.123+lift,z+.065,.143,.066,.171)
       continue
     }
     const wave=porter?0:guard&&k===-1?.17:talk&&k===1?.37+.32*Math.sin(t*(1.8+i%4*.32)+i):
       activity?(i%9===0&&!guard&&k===-side?near*.9:-.36+k*stride*.24):k===-side?(near*(balcony?1.26+.18*Math.sin(t*7+i):i%3===0?.37:1)+(role==='seller'?.39*waveAtCustomer:0)):0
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
   }else if(female&&!working&&(!activity||i%3===0)){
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
   body.rotation.set(sway-.08*near,T.MathUtils.clamp(Math.atan2(Math.sin(look-facing),Math.cos(look-facing)),-.92,.92)*near+.13*Math.sin(t+i)*(1-near),-sway)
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
   if(guard){
     part(round,0x6a7081,0,.102,.008,.176,.143,.173)
     part(round,brass,0,.082,.019,.19,.021,.19)
     part(round,0xa91d22,0,.256,-.057,.031,.135,.067,-.7)
   }else if(female){
     part(round,cream,0,.115,-.046,.151,.112,.156)
     part(round,cream,0,.049,-.158,.096,.101,.099)
   }else{
     part(round,cloth,.026,.153,-.014,.182,.075,.157,0,0,-.115)
     part(round,brass,-.126,.139,.068,.018,.02,.019)
     if(i%3)part(round,hair,0,-.114,.062,.085,.064,.057)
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
       part(round,c,0,.22,0,.151,.172,.216)
       part(round,c,0,h,.157,.082,.112,.088)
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
     part(round,coat,0,.311,0,.145,.145,.334)
     part(round,cream,0,.33,.204,.107,.136,.099)
     if(dog)part(round,0xad2621,0,h-.119,.256,.142,.058,.141)
     for(const d of [-1,1]){
       for(const leg of [-1,1]){
         const sweep=motion*Math.sin(step)*leg*(bound?1:d)
         part(cylinder,coat,d*.076,.174,leg*.203+sweep*.069,.042,.149,.046,-sweep*.64)
         part(round,cream,d*.076,.042+.064*sweep*sweep,leg*.203+sweep*.148+.027,.045,.045,.069)
       }
     }
     for(let j=0;j<6;j++){
       const curl=.023*j*Math.sin((dog?6:2)*stride*t+phase-j*.26)
       part(round,j===5?cream:coat,curl,.322+j*(.065-.044*motion),-.265-j*(.044+.023*motion),.044,.067,.051,.48)
     }
     torso.copy(body.matrix)
     body.position.set(0,h,.297)
     const glance=watch?side*(angle-Math.atan2(Math.abs(x),Math.max(.1,dist)))*u:side*.54*(1-u)
     body.rotation.set(.1*Math.sin(t*stride+phase),glance+.13*Math.cos(t*2+phase),.08*Math.sin(phase+t))
     body.scale.setScalar(1);body.updateMatrix();body.matrix.premultiply(torso)
     part(round,coat,0,0,0,.126,.127,.143)
     part(round,cream,0,-.039,.115,.092,.065,dog?.132:.058)
     part(round,0x261b18,0,-.012,dog?.235:.168,.034,.023,.02)
     for(const d of [-1,1]){
       part(round,0x2a2022,d*.063,.022,.109,.019,.022,.019)
       part(round,dog?leather:coat,d*(dog?.118:.076),dog?.015:.114,-.026,.047,dog?.136:.085,.062,0,0,-d*.24)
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
     part(round,c,0,0,0,.089,.092,.158,-.33+.36*peck)
     part(round,0x415962,0,.099-.144*peck,.107+.034*peck,.057,.073,.059)
     part(round,0xd78b46,0,.095-.183*peck,.173+.017*peck,.016,.014,.039)
     part(box,0x374150,0,-.018,-.158,.062,.019,.102,.18)
     for(const k of [-1,1]){
       part(round,0x49525b,k*.066,.017,-.026,.041,.067,.14)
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
   for(let i=lo;i<actors.length&&actors[i].s<=local+52;i++)trader(actors[i],s,t,x,speed)
 }
 return (s:number,t:number,x:number,animals:Wildlife,seed=0,speed=kmh(s)/3.6)=>{
   if(seed!==currentSeed)populate(seed)
   body.rotation.order='XYZ'
   for(const b of batches)b.count=0
   people(s,s,t,x,speed)
   if(s<7)people(s+finish,s,t,x,speed)
   if(s>=finish-52)people(s-finish,s,t,x,speed)
   for(const group of animals){
     if(group.at>s+44)break
     if(group.at<s-12||group.kind==='swift')continue
     if(group.kind==='pigeon')pigeons(group,s,t)
     else pets(group,s,t)
   }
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
