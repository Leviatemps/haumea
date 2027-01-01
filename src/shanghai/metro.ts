import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {lineService} from './concourse'
import {trainShift} from './lineTwo'
import {Parts,cube,flat,glow,matte} from './geometry'
import {closedDoor,cushion,trainStart,trainEnd} from './passengers'
import {paint,random} from './materials'
import {cleaning,lane,type Hazard} from './course'
import {boarding,leaving,station,stationEnd,depth,metroY,metroX,doors,carCenter,laneScale,type Rail} from './metroPath'

const ink=0x172b3b,silver=0xabbec8,ivory=0xe6eeee,lime=0x88c73d,gold=0xffbd32,teal=0x168396
const half=Math.PI/2
function sign(title:string,en:string,exit=false){
 return new T.MeshBasicMaterial({map:paint(768,144,c=>{
   c.fillStyle='#102131';c.fillRect(0,0,768,144)
   c.fillStyle=exit?'#ffcd48':'#8fc641';c.fillRect(0,0,136,144)
   c.textAlign='center';c.fillStyle='#122235';c.font='bold 98px Arial';c.fillText(exit?'↑':'2',68,105)
   c.fillStyle='#ffffff';c.font='bold 51px sans-serif';c.fillText(title,454,65,568)
   c.font='bold 32px Arial';c.fillText(en,454,112,572)
   c.fillStyle=exit?'#ffcd48':'#8fc641';c.fillRect(136,137,632,7)
 })})
}
function tile(){
 const r=random(215)
 return new T.MeshBasicMaterial({map:paint(512,512,c=>{
   c.fillStyle='#526476';c.fillRect(0,0,512,512)
   for(let i=0;i<8;i++)for(let j=0;j<8;j++){
     const x=i*64,y=j*64,v=115+r()*13
     c.fillStyle='rgb('+v+','+(v+14)+','+(v+26)+')';c.fillRect(x+1,y+1,63,63)
     c.fillStyle='#ffffff35';c.fillRect(x+1,y+1,63,1)
   }
   for(let i=0;i<19000;i++){
     c.fillStyle=i%2?'#ffffff1d':'#08264222';c.fillRect(r()*512,r()*512,1.7,1.4)
   }
   for(const x of [104,398]){
     const g=c.createLinearGradient(x-48,0,x+48,0)
     g.addColorStop(0,'#edfaff00');g.addColorStop(.5,'#edfaff56');g.addColorStop(1,'#edfaff00')
     c.fillStyle=g;c.fillRect(x-48,0,96,512)
   }
 })})
}
function glass(){
 return new T.MeshBasicMaterial({map:paint(384,144,c=>{
   const g=c.createLinearGradient(0,0,0,144)
   for(const [t,col] of [[0,'#1b3646'],[.21,'#537489'],[.55,'#244657'],[1,'#0d2433']] as const)g.addColorStop(t,col)
   c.fillStyle=g;c.fillRect(0,0,384,144)
   c.transform(1,0,-.32,1,0,0)
   for(const x of [36,56,64,288]){
     c.fillStyle='#cef7ff11';c.fillRect(x,0,x===288?54:15,144)
   }
   for(const x of [13,208]){
     c.fillStyle='#d9faff85';c.fillRect(x,14,164,3)
     c.fillStyle='#c1eeff38';c.fillRect(x,19,164,6)
   }
   c.fillStyle='#96c67740';c.fillRect(0,76,448,4)
 })})
}
function carpet(){
 const r=random(1278)
 return new T.MeshBasicMaterial({map:paint(512,512,c=>{
   const gradient=c.createLinearGradient(0,0,512,0)
   for(const [at,color] of [[0,'#1a3444'],[.22,'#476070'],[.32,'#698594'],[.5,'#527080'],
     [.68,'#698594'],[.78,'#476070'],[1,'#1a3444']] as const)gradient.addColorStop(at,color)
   c.fillStyle=gradient;c.fillRect(0,0,512,512)
   for(let i=0;i<17500;i++){
     c.fillStyle=i%2?'#e7f8ff30':'#12263635'
     c.fillRect(r()*512,r()*512,1+r()*1.7,1.5)
   }
   for(const x of [109,400]){
     c.fillStyle='#ffdc78';c.fillRect(x,0,3,512)
   }
   c.fillStyle='#293e4b66';c.fillRect(0,0,512,2)
 })})
}
function routeMap(){
 return new T.MeshBasicMaterial({map:paint(768,96,c=>{
   c.fillStyle='#e3eef1';c.fillRect(0,0,768,96)
   c.fillStyle='#69af27';c.fillRect(0,51,768,8)
   for(const [i,name] of ['静安寺','南京西路','人民广场','南京东路','陆家嘴','东昌路','世纪大道'].entries()){
     const x=i*108+60
     c.fillStyle=i===3?'#d93521':'#18505d';c.font='bold 21px sans-serif';c.textAlign='center';c.fillText(name,x,32)
     c.beginPath();c.arc(x,55,11,0,7);c.fill()
     c.fillStyle='white';c.beginPath();c.arc(x,55,6,0,7);c.fill()
   }
 })})
}

// Platform and car are independent assemblies. Keep each batch short enough
// for the frustum to discard it after the camera passes its last bay.
export function metro(scene:T.Scene){
 const line=sign('南京东路','East Nanjing Road'),out=sign('出口　外滩','Exit   ·   The Bund',true)
 const direction=sign('往 浦东1号2号航站楼','Pudong Airport    →'),map=routeMap(),floor=tile()
 const service=lineService(scene)
 const platformCells=new Map<number,T.Group>(),carCells=new Map<number,T.Group>()
 let cells=platformCells
 function cell(s:number){
   const key=Math.floor((s-station)/32)
   let group=cells.get(key)
   if(!group){
     group=new T.Group();scene.add(group);cells.set(key,group)
   }
   return group
 }
 const batches=new Map<T.Group,Parts>()
 function parts(s:number,x=0,y=metroY(s)){
   const group=cell(s)
   let p=batches.get(group)
   if(!p){p=new Parts(group);batches.set(group,p)}
   return p.frame(x,s,0,y)
 }
 for(const s of [station,stationEnd]){
   const entrance=s===station,p=parts(s)
   for(const k of [-1,1]){
     p.box(ink,k*4.85,2.95,0,.54,6,1.35)
     p.put(cube,glow,lime,k*4.64,2.3,-.69,.085,4.6,.035)
     p.box(ink,k*7.68,2.95,0,5.25,6,1)
     if(!entrance){
       p.box(ink,k*5.25,.6,6,.22,1.2,12)
       p.put(cube,glow,0xc3eeff,k*5.25,1.22,6,.24,.05,12)
     }
   }
   p.box(ink,0,5.33,0,10.18,1.58,1.4)
   p.put(flat,entrance?line:out,0xffffff,0,5.28,-.71,6.65,1.25,1)
   p.put(cube,glow,lime,0,4.53,-.68,10,.065,.09)
 }
 // One-metre chords keep the walking surface within millimetres of the
 // eased incline. The handrail and roof follow those same endpoints.
 for(let i=0;i<32;i++)for(const first of [true,false]){
   const s=(first?station:stationEnd-32)+i
   const dy=metroY(s+1)-metroY(s),a=Math.atan(dy),d=Math.hypot(1,dy)
   const p=parts(s+.5,0,metroY(s)+dy/2)
   p.box(0x697f8d,0,-.077,0,9.76,.14,d+.022,a)
   p.box(ink,0,5.42,0,9.8,.22,d+.05,a)
   for(const k of [-1,1]){
     p.box(ivory,k*4.88,2.55,0,.22,6.38,1.005)
     for(const [h,c] of [[.28,ink],[1,lime],[3.6,teal]])p.box(c,k*4.73,h,0,.12,.17,d+.03,a)
     p.box(silver,k*4.53,1.08,0,.16,.12,d+.03,a)
     p.put(cube,glow,0xecfeff,k*2.33,5.21,0,.34,.052,d-.043,a)
     p.box(gold,k*3.35,.007,0,.28,.018,d+.011,a)
   }
   p.box(0xb9cbd5,0,.012,0,6.38,.014,.025,a)
 }
 for(let s=station+36;s<stationEnd-32;s+=8){
   const p=parts(s),platform=s>=station+60&&s<=station+340
   p.put(flat,floor,0xffffff,-.86,0,0,8.06,8.01,1,-half)
   p.box(ink,2,5.57,0,14,.32,8.03)
   p.box(0x344656,2,5.28,-3.91,14,.27,.15)
   for(const x of [-3.34,.9,6.11]){
     p.box(silver,x,5.2,0,.65,.16,7.89)
     p.put(cube,glow,0xe4faff,x,5.09,0,.5,.073,7.8)
   }
   for(const k of [-1,1]){
     const x=k<0?-4.94:8.51
     p.box(ivory,x,2.67,0,.22,5.9,8.02)
     p.box(ink,x-k*.12,.21,0,.14,.42,8.02)
     p.box(lime,x-k*.13,3.54,0,.1,.36,8.02)
     for(let i=0;i<4;i++)p.box(silver,x-k*.12,2,-3.97+i*2,.05,3.97,.025)
     if((s-station)%24===12){
       p.put(flat,line,0xffffff,x-k*.23,2.28,0,4.66,.88,1,0,-k*half)
     }else{
       p.box(teal,x-k*.18,1.92,0,.12,2.39,5.5)
       p.put(flat,map,0xffffff,x-k*.25,1.93,0,5.36,.71,1,0,-k*half)
     }
   }
   if(platform){
     p.box(0x182d3e,8.51,-.82,0,.24,1.58,8.02)
     p.box(0x455664,2.98,-.73,0,.38,1.45,8.02)
     p.box(ink,5.64,-1.46,0,5.65,.18,8.02)
     for(const k of [-1,1])p.box(silver,carCenter+k*.74,-1.16,0,.12,.18,8.02)
     for(let i=-3;i<=4;i++)p.box(0x566270,carCenter,-1.31,i,3.14,.16,.24)
     if(Math.min(...doors.map(d=>Math.abs(s-d)))>9){
       p.box(gold,2.75,.008,0,.27,.014,8.01)
       p.box(0xffdf83,2.2,.009,0,.055,.014,8.01)
     }
   }else{
     p.box(0x798c9a,5.81,-.15,0,5.31,.29,8.02)
     p.box(teal,3.69,2.67,0,.64,5.36,8.02)
     p.put(cube,glow,lime,3.35,1.13,0,.06,.12,8.02)
   }
   if((s-station)%24===20){
     p.box(0x345665,-4.32,2.63,0,.78,5.28,.88)
     for(const y of [.35,3.72])p.box(lime,-4.32,y,0,.85,.18,.96)
   }
   if([36,340,364].includes(s-station)){
     for(const k of [-1,1])p.rod(silver,k*1.9,5,0,.051,.77,.051)
     p.box(ink,-.51,4.14,0,5.6,1.02,.16)
     p.put(flat,s>doors[1]?out:line,0xffffff,-.51,4.14,-.09,5.28,.99,1)
   }
 }
 // The two end cars have a dark windscreen, paired headlights and a coupler.
 const vinyl=carpet(),pane=glass(),nose=new RoundedBoxGeometry(1,1,1,2,.134)
 const start=trainStart,end=trainEnd
 cells=carCells
 for(const s of [start,end]){
   const p=parts(s,carCenter)
   p.put(nose,matte,ivory,0,1.76,0,4.38,4.45,.54)
   p.put(nose,matte,ink,0,2.23,-.245,4.14,2.55,.15)
   p.put(nose,matte,lime,0,.67,-.23,4.32,.48,.15)
   p.put(nose,matte,0x293d4b,0,-.54,-.22,3.8,.61,.41)
   for(let j=0;j<4;j++)for(const k of [-1,1]){
     p.box(0x111f2a,k*1.04,-.35-j*.087,-.43,1.03,.04,.021)
   }
   p.box(ink,0,-.42,-.45,.63,.36,.78)
   p.box(ink,0,.014,-.29,4.12,.33,.32)
   for(const k of [-1,1]){
     p.box(0x12212a,.95*k,1.62,-.376,1.19,.041,.045,0,0,k*.46)
     p.box(silver,1.18*k,1.58,-.38,.68,.019,.022,0,0,-k*.43)
     p.box(ink,1.49*k,.357,-.309,1.03,.34,.206)
     for(const j of [-1,1])p.rod(j===1?0xf9eed6:0x9eb3bd,1.49*k+.22*j,.357,-.42,.213,.042,.213,half)
   }
   p.put(flat,direction,0xffffff,0,3,-.32,3.28,.62,1)
   for(const k of [-1,1]){
     p.put(flat,pane,0xffffff,k*.96,1.96,-.36,1.74,1.28,1)
     p.put(cube,glow,0xfffedd,k*1.49,.357,-.418,.149,.143,.04)
   }
 }
 for(let s=start+2;s<end;s+=4){
   const p=parts(s,carCenter),bay=(s-start-2)%24
   const door=doors.find(d=>Math.abs(s-d)<=4)
   p.box(ink,0,-.325,0,4.22,.47,4.01)
   if(bay===0||bay===20){
     p.box(0x152634,0,-.68,0,2.24,.36,3.4)
     for(const j of [-1,1])for(const k of [-1,1]){
       p.rod(0x101c27,.74*k,-.73,j*1.14,.68,.22,.68,0,0,half)
       p.rod(silver,.86*k,-.73,j*1.14,.39,.042,.39,0,0,half)
     }
   }
   p.put(flat,vinyl,0xffffff,0,0,0,4.32,4,1,-half)
   p.box(0x688393,0,-.053,0,4.32,.094,4.002)
   p.box(0xe4eeee,0,3.87,0,4.36,.22,4.01)
   for(const k of [-1,1]){
     const x=k*2.125
     p.put(cube,glow,0xedffff,k*.83,3.72,0,.36,.08,3.89)
     p.box(silver,k*1.67,3.53,0,.93,.12,4.01,0,0,-k*.43)
     if(k<0&&door){
       p.box(0xffc142,-2.16,.004,0,.46,.02,4.01)
       p.box(ink,-2.14,3.54,0,.19,.39,4.01)
       if(s!==door)p.box(gold,-2.15,1.75,Math.sign(s-door)*1.96,.21,3.49,.085)
       continue
     }
     if(k<0&&closedDoor(s)&&(s<doors[0]-12||s>doors[1]+12)){
       // Ordinary pairs of doors remain visible during arrival and departure.
       p.box(ivory,x,3.61,0,.17,.67,4.005)
       p.box(gold,x,0,0,.32,.034,2.85)
       for(const j of [-1,1]){
         p.box(ivory,x,1.58,j*1.69,.17,3.39,.62)
         p.box(ink,x,1.62,j*1.39,.18,3.27,.064)
         p.box(lime,x,.57,j*1.71,.19,.41,.58)
       }
       continue
     }
     p.box(ivory,x,.44,0,.17,1.64,4.005)
     p.box(lime,x+k*.086,.57,0,.026,.41,4.005)
     p.box(ivory,x,3.14,0,.17,1.28,4.005)
     // Recessed windows with raised seals and vertical mullions.
     p.box(ink,x,1.88,0,.15,1.44,4)
     if(!closedDoor(s))for(const face of [-1,1]){
       p.put(flat,pane,0xffffff,x+.09*face,1.87,0,3.36,1.17,1,0,face*half)
     }
     p.box(silver,x,1.94,-1.97,.19,3.62,.06)
     if(closedDoor(s)){
       for(const j of [-1,1]){
         p.box(silver,x,1.58,j*.82,.21,3.18,1.61)
         p.box(ink,x,1.9,j*.82,.22,1.49,1.18)
         p.box(0x234352,x,1.92,j*.82,.23,1.29,.98)
         p.box(gold,x,1.56,j*.087,.24,3.12,.06)
         p.box(lime,x+k*.115,.56,j*.82,.018,.4,1.39)
       }
       p.put(flat,map,0xffffff,k*1.94,3.32,0,3.53,.44,1,0,-k*half)
     }else{
       p.box(ink,k*1.75,.29,0,.56,.37,3.79)
       for(let j=0;j<6;j++){
         const z=cushion(j),c=j===0&&bay===8?0xd79451:0x269da6
         p.box(c,k*1.71,.51,z,.67,.125,.63)
         p.box(c,k*1.98,.86,z,.103,.75,.63,0,0,-k*.13)
       }
       p.rod(silver,k*1.42,1.89,-1.88,.059,3.78,.059)
       p.rod(silver,k*1.42,2.98,0,.057,4,.057,half)
       for(const z of [-1.33,-.25,.82]){
         p.box(ink,k*1.42,2.82,z,.046,.33,.05)
         for(const j of [-1,1])p.box(gold,k*1.42+j*.066,2.58,z,.033,.2,.043,0,0,j*.57)
         p.box(gold,k*1.42,2.5,z,.24,.035,.048)
       }
     }
     if(bay===12){
       p.put(flat,line,0xffffff,x+k*.11,3.08,0,3.31,.62,1,0,k*half)
       p.put(flat,map,0xffffff,x-k*.11,3.08,0,3.23,.41,1,0,-k*half)
     }
   }
   if(!bay&&s>start+2&&!door){
     for(let j=-2;j<=2;j++){
       const c=j%2?ink:silver,z=-2+j*.095
       for(const k of [-1,1])p.box(c,k*1.88,1.87,z,.56,3.73,.094)
       p.box(c,0,3.54,z,3.64,.42,.094)
     }
     p.box(silver,0,.017,-2,3.41,.03,.53)
   }
 }
 // Close the distant sightline in the same haze as the last visible bay.
 // This travels beyond the farthest obstacle but before the streaming edge.
 const endFog=new T.Mesh(flat,new T.MeshBasicMaterial({color:0x7796ac,fog:false}))
 endFog.scale.set(15,9,1)
 scene.add(endFog)
 return (s:number,quay=false)=>{
   endFog.visible=s>station-112&&s<stationEnd-144
   endFog.position.set(1.7,-depth+2.2,-s-119)
   service(s)
   for(const [i,g] of platformCells){
     const d=station+i*32-s
     // Both windows and the sliding doors are opaque except at the two
     // vestibules. Restore the whole platform well before either opening.
     const hidden=!quay&&s>boarding+22&&s<leaving-43&&d> -48&&d+32<leaving-10-s
     g.visible=!hidden&&d>=-48&&d<154
   }
   const shift=trainShift(s)
   for(const [i,g] of carCells){
     const d=station+i*32+shift-s
     g.position.z=-shift
     g.visible=d>=-48&&d<154
   }
 }
}

export function railObstacle(p:Parts,o:Hazard,item:Rail,s:number){
 const place=o.alternate?(_s:number,x=0)=>x:metroX
 const scale=o.alternate?1:laneScale(o.s)
 p.frame(place(o.s,o.lane*lane),o.s,0,-depth)
 if(item==='shutter'){
   if(o.alternate)p.squeeze(.84)
   p.box(ink,0,3.46,0,7.07,3.83,.24)
   for(let j=0;j<19;j++)p.box(silver,0,1.69+j*.194,-.13,7,.16,.081)
   for(let j=-7;j<=7;j++)p.box(j%2?gold:ink,j*.45,1.47,-.15,.455,.28,.17)
   for(const k of [-1,1])p.box(ink,3.22*k,2.68,0,.25,5.36,.45)
 }else if(item==='gate'){
   for(const x of [-2.91,-.97,.97,2.91]){
     p.box(silver,x,.54,0,.39,1.08,1.52)
     p.box(ink,x,1.08,0,.4,.11,1.52)
     p.put(cube,glow,0x4af5a1,x,.86,-.77,.23,.09,.04)
   }
   p.box(0x204155,0,.68,0,1.65,1.36,.11)
   for(const k of [-1,1])p.put(cube,glow,0xff5436,0,.99,-.07,.69,.1,.04,0,0,k*.78)
 }else if(item==='cart'){
   const f=cleaning(o,s)
   p.frame(place(o.s,o.lane*lane),f.z,0,-depth)
   p.box(0x275567,0,.58,0,1.13,.87,.82)
   p.box(gold,0,1.01,0,1.22,.16,.9)
   p.box(0xf4cc78,0,.6,-.42,.77,.1,.04)
   for(const k of [-1,1]){
     for(const j of [-1,1]){
       p.rod(ink,k*.42,.114,j*.29,.224,.11,.224,0,0,half)
       p.rod(silver,k*.48,.114,j*.29,.088,.022,.088,0,0,half)
     }
     p.rod(silver,k*.48,.84,.442,.052,.46,.052)
   }
   p.box(ink,0,1.067,.442,1.05,.06,.06)
   p.rod(teal,.32,1.219,.15,.18,.258,.18)
   p.rod(ivory,.32,1.375,.15,.088,.075,.088)
   p.box(gold,-.136,1.15,.027,.56,.117,.59)
   p.box(ivory,-.136,1.253,.027,.525,.089,.54)
 }else{
   const low=item==='cases',n=low?(scale<1?3:5):1
   const gap=scale<1?.89:1.13
   if(low){
     // A tipped luggage rack. The solid base spans every playable lane.
     p.box(ink,0,.082,0,n*gap,.113,.62)
     for(const k of [-1,1])p.box(gold,k*(n*gap/2-.06),.256,0,.1,.47,.56)
   }
   for(let i=0;i<n;i++){
     const j=(i+o.s)%5
     const w=low?gap-.12-.024*j:.6,h=low?.41+j*.032:1.04
     const offset=(i-(n-1)/2)*gap,c=[0xc04b31,0xb88541,0x2c617c,0x97424f,0x225769][j]
     if(low)p.frame(place(o.s)+offset,o.s+.045*Math.sin(j*3),.084*Math.cos(j),-depth+.065)
     p.box(c,0,h/2+.065,0,w,h,.44)
     for(const k of [-1,1]){
       p.box(ink,k*w*.31,h/2+.065,0,.061,h+.018,.46)
       p.rod(ink,k*w*.38,.065,0,.128,.09,.128,half)
       if(!low)p.rod(silver,k*.111,1.31,0,.034,.45,.034)
     }
     p.box(ink,0,low?h+.084:1.54,0,.29,.052,.07)
     p.box(ivory,.08,h*.76,-.23,.103,.16,.021,0,0,.29)
   }
 }
}
