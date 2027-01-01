import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {at,bankAt,bowStart,bowEnd} from './avenue'
import {along,height as h,finish,gaps,robot,smooth,type Hazard} from './course'
import {cube,flat,glow,matte,Parts} from './geometry'
import {paint,random} from './materials'
import {sunlit} from './daylight'
import {skywalk,ribbon,chord} from './skywalk'
import {clearPlot,highrise,terrace} from './architecture'
import {patios,patioAt} from './terraces'

const ink=0x203442,steel=0x708a97,ivory=0xffe6bd,copper=0xab562b,wood=0x894627,
 red=0xc33823,jade=0x125450,gold=0xffad31,ice=0x8bfaf3
const round=new RoundedBoxGeometry(1,1,1,2,.11)
const glass=new T.MeshPhongMaterial({color:0x7dc7d7,transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide})
const sign=(title:string,subtitle:string,bg:string)=>new T.MeshBasicMaterial({map:paint(512,144,c=>{
 c.fillStyle=bg;c.fillRect(0,0,512,144);c.strokeStyle='#ffdc91';c.lineWidth=3;c.strokeRect(7,7,498,130)
 c.textAlign='center';c.fillStyle='#ffedcd';c.font='bold 66px sans-serif';c.fillText(title,256,78,466)
 c.font='bold 27px sans-serif';c.fillText(subtitle,256,117,470)
})})
const banners=[
 sign('云端集市','SKY MARKET','#9c261d'),sign('鲜果','FRESH FRUIT','#105048'),
 sign('小笼包','XIAOLONGBAO','#852d19'),sign('茉莉花茶','JASMINE TEA','#076053'),
 sign('云中花园','CLOUD GARDEN','#14513d'),sign('龙桥','DRAGON BRIDGE','#233349'),
 sign('上海中心','SHANGHAI TOWER   •   3 000 m','#123f55')
]

function arch(p:Parts,index:number){
 const trim=index===0?red:index===4?jade:ink
 for(const k of [-1,1]){
   p.box(trim,4.35*k,2.77,0,.32,5.54,.48)
   p.box(steel,4.35*k,.38,0,.51,.76,.66)
   p.box(gold,4.35*k,4.08,0,.42,.12,.58)
   p.box(trim,3.54*k,4.36,0,.18,2.03,.22,0,0,k*.78)
 }
 p.box(trim,0,5.3,0,9.73,.47,.59)
 p.box(gold,0,5.55,0,9.93,.083,.73)
 p.box(ink,0,4.87,0,5.34,1.58,.5)
 p.put(flat,banners[index],0xffffff,0,4.87,-.306,5.21,1.46,1)
}
function lantern(p:Parts,x:number,y:number,z:number){
 p.rod(ink,x,y+.51,z,.024,.52,.024)
 p.ellipse(red,x,y,z,.61,.58,.61)
 for(const k of [-1,1])p.rod(gold,x,y+.264*k,z,.306,.086,.306)
 p.rod(copper,x,y-.445,z,.065,.285,.065)
}
function stall(p:Parts,k:number,kind:number,r:()=>number){
 const x=k*5.56,cloth=[jade,red,0x1c7972][kind]
 p.box(wood,x,.5,0,1.64,.96,4.06)
 p.box(copper,x,1,0,1.76,.084,4.22)
 for(const a of [-1,1]){
   p.box(ink,x,1.72,a*1.94,.104,3.41,.12)
   lantern(p,x-k*1.21,2.37,a*1.66)
 }
 for(let j=-5;j<=5;j++){
   p.box(j%2?cloth:ivory,x-.59*k,3.19,j*.404,3.34,.086,.407,0,0,k*.183)
   p.box(j%2?cloth:ivory,x-2.216*k,2.777,j*.404,.067,.256,.407)
 }
 p.put(flat,banners[kind+1],0xffffff,x-.147*k,2.15,-2.047,2.27,.64,1)
 p.box(wood,x-.147*k,2.15,-2.01,2.33,.68,.069)
 for(let j=-2;j<=2;j++){
   if(kind===1){
     for(let i=0;i<2+Math.floor(r()*3);i++)p.rod(i%2?0xd39b52:0xe9b674,x,1.134+i*.16,j*.77,.68,.165,.68)
   }else if(kind===2){
     p.rod(j%2?ivory:jade,x,1.28,j*.73,.47,.48,.47)
     p.rod(gold,x,1.53,j*.73,.5,.067,.5)
   }else{
     p.box(wood,x,1.15,j*.757,1.55,.211,.707)
     for(let i=-2;i<=2;i++)p.ellipse([0xeab427,0xe97716,0x91ac42,0xe5381f][Math.floor(r()*4)],x+.263*i,1.327+r()*.05,j*.75,.32,.3,.38)
   }
 }
}
function garden(p:Parts,k:number,canopy:T.Material,leaves:T.Material,r:()=>number){
 const x=k*5.23
 p.box(jade,x,.36,0,2.14,.72,7.99)
 p.box(0xc68a4d,x,.735,0,2.21,.087,8.01)
 for(let i=-3;i<=3;i++){
   const d=i+r()*.48
   p.put(flat,leaves,0xe7f09c,x-.64*k,1.12+r()*.13,d,2.64,.97,1,0,r()*2)
   if(r()<.4)for(let j=0;j<3;j++)p.ellipse(j===1?ivory:0xe5907c,x-k*(.62+r()*.22),1.48+r()*.23,d+r()*.53,.19,.15,.23)
 }
 const size=3.1+r()*3.04
 for(const yaw of [.22,1.46])p.put(flat,canopy,0xfffcd3,x,size/2+.63,.4,size*.79,size,1,0,yaw*k)
}

// Static geometry is indexed by the same visibility cells as the old city.
// Boundaries are the actual edges used by the physics, including both voids.
export const roofs=[
 [2020,2180],[2232,2352],[2359,2400],[2560,2656],[2672,2728],[2784,3032]
] as const
export function pudong(block:(z:number)=>Parts,tower:T.Material,tree:T.Material,leaves:T.Material,roof:T.Texture){
 const r=random(8643)
 const stone=sunlit(new T.MeshPhongMaterial({map:roof,shininess:27,specular:0x504438}),'bridge')
 const plank=sunlit(new T.MeshPhongMaterial({map:paint(512,512,c=>{
   c.fillStyle='#432e28';c.fillRect(0,0,512,512)
   for(let j=0;j<24;j++){
     const y=j*512/24
     c.fillStyle=['#a96a41','#bb8052','#a47651','#ac7350'][Math.floor(r()*4)]
     c.fillRect(0,y+1,512,20)
     c.fillStyle='#522d2150';c.fillRect(Math.floor(r()*4)*128,y,1.65,21)
     for(let a=0;a<90;a++)c.fillRect(r()*512,y+r()*20,4+r()*32,.37)
   }
 })}),'bridge')
 const frame=(s:number)=>{
   const q=at(along(s))
   return block(along(s)).frame(q.x,q.z,q.a,h)
 }
 // Street grid and setback towers are visible looking down during each swing.
 for(let s=1980;s<3240;s+=40){
   const z=at(along(s)).z,p=block(along(s)).frame()
   p.box(0x646e71,0,-.32,z,700,.48,40.1)
   for(const k of [-1,1]){
     for(let i=0;i<6;i++)p.box(0xd0c7ac,k*5,.03,z-17+6*i,.14,.045,2.1)
     for(let j=0;j<3;j++){
       p.box(j===1?0xd7d8d1:0x215274,k*(2+r()*4),.84,z-12+j*12+r()*4,2,1.61,4.11)
     }
     highrise(p,tower,k*((k>0&&Math.abs(s-3035)<48?106:81)+22*r()),z,27,32,36+r()*118,0xadcad7,0,false)
   }
 }
 for(let s=2040;s<3180;s+=24){
   const z=along(s),q=at(z),p=block(z).frame(q.x,q.z,q.a)
   for(const k of [-1,1]){
     if(k>0&&Math.abs(s-3035)<40)continue
     const deck=patioAt(z,k),curved=s>=2376&&s<=2592
     if(deck)terrace(p,{...deck,z:0},tree)
     const w=17,offset=deck?deck.edge+6.21+w/2:curved?(k<0?27:54):22+r()*19
     const high=deck?99+r()*44:s>=2800&&k>0?32+24*r():48+r()*96
     if(deck||clearPlot(z,k*offset))highrise(p,tower,k*offset,0,w,21,high,[0xbce8ef,0xffedcc,0xb9c9ee][Math.floor(r()*3)],Math.floor(r()*4),true)
   }
 }
 for(const [start,end] of roofs){
   const market=start===2020,green=start===2232,work=start>=2560&&start<2784
   const broad=market||green||start>=2784,w=broad?14:10.4
   for(let s=start;s<end;s+=40){
     const stop=Math.min(s+40,end)
     ribbon(block(along((s+stop)*.5)),along(s),along(stop),w/2,market||green?plank:stone,along(start))
   }
   for(let s=start;s<end;s+=8){
     const length=Math.min(8,end-s),m=s+length*.5
     for(let j=s;j<s+length;j+=2){
       const b=Math.min(j+2,end),a=along(j),t=along(b)
       const p=frame((j+b)/2)
       const depth=b-j+Math.abs(at(t).a-at(a).a)*w*.55
       p.box(ink,0,-h/2-.16,0,w-.06,h-.32,depth)
       p.box(steel,0,-.175,0,w+.06,.32,depth)
       for(const k of [-1,1]){
         const line=chord(p,a,t,k*3.6)
         p.put(cube,glow,work?gold:ice,0,.01,0,.074,.014,line-.04)
         if(broad&&patios.some(deck=>deck.side===k&&Math.abs(deck.s-(j+b)/2)<8))continue
         const len=chord(p,a,t,k*(w*.5-.19))
         p.box(ink,0,.095,0,.29,.19,len+.027)
         p.box(work?gold:steel,0,1.02,0,.104,.104,len+.012)
         if(j===s)p.box(steel,0,.54,0,.07,1,.072)
         if(!work)p.put(cube,glass,0xffffff,0,.56,0,.055,.82,len+.004)
       }
     }
     const p=frame(m)
     for(const k of [-1,1]){
       if(broad&&patios.some(a=>a.side===k&&Math.abs(a.s-m)<8+length/2))continue
       if(length!==8)continue
       if(market&&m>2027&&m<2152&&r()>.19)stall(p,k,Math.floor(r()*3),r)
       if(green||start>=2784&&r()>.31)garden(p,k,tree,leaves,r)
       if(work){
         for(let j=-1;j<=1;j++){
           p.box(steel,k*4.28,.6+.42*j,0,.7,.35,7.74)
           for(const a of [-1,1])p.box(gold,k*4.28,.61+.42*j,a*2.88,.714,.36,.15)
         }
       }
     }
     if(green){
       for(const k of [-1,1]){
         p.box(jade,k*6.66,3.16,0,.14,6.32,.19)
         p.box(jade,k*3.36,6.11,0,7.15,.155,.204,0,0,-k*.313)
       }
       for(let j=s;j<s+length;j+=2){
         const startZ=along(j),endZ=along(j+2)
         for(const k of [-1,1]){
           const len=chord(p,startZ,endZ,k*3.36)
           const overlap=Math.abs(at(startZ).a-at(endZ).a)*3.58
           p.put(cube,glass,0xffffff,0,6.13,0,7.15,.085,len+overlap,0,0,-k*.313)
           p.box(jade,0,6.21,0,.098,.137,len+.022)
           p.put(cube,glow,ivory,0,6.01,0,.053,.054,len+.02)
         }
         const len=chord(p,startZ,endZ,0)
         p.box(ink,0,7.2,0,.23,.17,len+.02)
       }
     }
   }
   if(start!==2020){
     const p=frame(start)
     p.put(flat,tower,0xe5e4d7,0,-h/2-.21,-.024,start===2232||start===2784?14:10.4,h-.42,1)
     p.box(gold,0,-.163,0,10.48,.326,.153)
     for(const k of [-1,1])p.put(cube,glow,ice,4.53*k,-1.69,-.13,.124,3.35,.17)
   }
 }
 for(const gap of gaps)if(gap.start>=2000){
   const p=frame(gap.start)
   for(let i=-6;i<=6;i++)p.box(i%2?gold:ink,i*.702,.021,-.56,.702,.036,.86,0,.23)
   for(const k of [-1,1])for(let j=0;j<3;j++){
     p.put(cube,glow,ice,k*.304,.026,-2.7-j*1.21,.115,.031,.89,0,k*.818)
   }
 }
 for(const [s,i] of [[2022,0],[2241,4],[2398,5],[2999.9,6]])arch(frame(s),i)
 for(let s=2030;s<2150;s+=21){
   const p=frame(s)
   for(let i=-4;i<=4;i++){
     p.box(ink,i*1.08,5.03+.048*i*i,0,1.13,.034,.033,0,0,.089*i)
     if(i%2===0)lantern(p,i*1.08,4.28+.048*i*i,0)
   }
   for(const k of [-1,1])p.rod(ink,k*4.84,2.99,0,.095,5.98,.095)
 }
 // Split the curved span so no cell is culled while the player is still on it.
 for(let z=bowStart;z<bowEnd;z+=40)skywalk(block(z+20),z,z+40,stone)
 for(let s=2400;s<=2560;s+=5){
   const q=at(along(s)),p=block(along(s)).frame(q.x,q.z,q.a,h).bank(bankAt(along(s)))
   const crown=6.9+1.23*Math.sin((s-2400)*.106)
   for(const k of [-1,1]){
     p.box(red,k*4.44,crown*.43,0,.218,crown*.87,.3,0,0,k*.145)
     p.box(red,k*1.96,crown*.922,0,4.34,.248,.29,0,0,-k*.282)
     p.put(cube,glow,gold,k*1.91,crown*.922-.16,0,4.13,.061,.092,0,0,-k*.282)
   }
 }
 // The taper and rotation change together from floor to floor.
 const spire=block(along(2980))
 for(let i=0;i<36;i++){
   const width=44-i*.57,angle=i*.039,y=i*6.5
   spire.frame(53,at(along(3035)).z,angle)
   spire.box(steel,0,y+3.25,0,width,6.5,width)
   for(const k of [-1,1]){
     spire.put(flat,tower,0x9edce6,0,y+3.25,k*(width*.5+.04),width,6.5,1,0,k<0?0:Math.PI)
     spire.put(flat,tower,0x9edce6,k*(width*.5+.04),y+3.25,0,width,6.5,1,0,k*Math.PI/2)
   }
   spire.box(i%6?steel:ivory,0,y+6.48,0,width+.36,i%6?.12:.49,width+.36)
 }
 const p=frame(finish)
 for(let j=-7;j<=7;j++)for(let i=0;i<2;i++)p.box((j+i)%2?ivory:ink,j*.548,.018,i*.55,.549,.03,.551)
}

// Use the same position as the collision code. Everything is expressed in
// the current street frame so even the moving cart stays on its own roof.
export function freight(p:Parts,shade:T.Material,o:Hazard,s:number,t:number){
 if(o.scene==='robot'){
   const {x,rolling}=robot(o,s)
   p.put(flat,shade,0xffffff,x,h+.031,0,2.44,2.07,1,-Math.PI/2)
   p.put(round,matte,ink,x,h+.296,0,1.58,.41,1.19)
   p.put(round,matte,0xf8e8d2,x,h+.862,0,1.52,1.06,1.16)
   p.put(round,matte,red,x,h+1.369,0,1.57,.196,1.22)
   p.put(round,matte,ink,x,h+1.133,-.574,1.37,.307,.083)
   for(const k of [-1,1]){
     for(const j of [-1,1]){
       p.rod(ink,x+k*.761,h+.215,j*.362,.424,.172,.424,0,0,Math.PI/2)
       p.rod(steel,x+k*.852,h+.215,j*.362,.244,.04,.244,0,0,Math.PI/2)
     }
     p.put(cube,glow,ice,x+k*.32,h+1.14,-.628,.161,.044,.035)
     p.box(red,x+k*.57,h+.687,-.589,.094,.44,.03)
   }
   p.put(flat,banners[0],0xffffff,x,h+.712,-.588,.94,.278,1)
   p.rod(ink,x,h+1.55,0,.135,.21,.135)
   p.put(cube,glow,rolling&&Math.cos(11*t)>0?gold:ice,x,h+1.67,0,.19,.075,.19)
 }else if(o.scene==='produce'){
   p.put(flat,shade,0xffffff,0,h+.023,0,8.52,1.85,1,-Math.PI/2)
   for(let i=-2;i<=2;i++){
     const x=i*1.275
     p.box(wood,x,h+.246,0,1.23,.444,.729)
     for(let j=0;j<3;j++)p.box(0xd59351,x,h+.125+j*.142,-.378,1.242,.119,.052)
     for(const k of [-1,1])p.box(copper,x+k*.525,h+.264,-.402,.092,.524,.071)
     for(let j=0;j<8;j++)p.ellipse([0xff9321,0xc43212,0xffc836,0xb7d551][(i+j+o.s)%4],x+(j%4-1.5)*.264,h+.509+.053*Math.cos(i+j),j<4?-.154:.163,.282,.267,.296)
   }
 }else if(o.scene==='irrigation'){
   p.box(jade,0,h+.27,0,6.53,.54,.545)
   for(let j=-4;j<=4;j++){
     p.box(copper,j*.72,h+.34,0,.104,.68,.641)
     p.box(ivory,j*.72,h+.47,-.34,.087,.13,.02)
   }
   p.rod(0x75b5ac,0,h+.538,0,.224,6.51,.224,0,0,Math.PI/2)
 }else{
   const fabric=o.scene==='awning',trim=fabric?red:jade
   const y=h+1.302+.97*(1-smooth(s,o.s-44,o.s-21))
   for(const k of [-1,1]){
     p.box(ink,k*3.51,h+1.97,0,.134,3.94,.229)
     p.box(gold,k*3.51,h+.43,0,.244,.86,.29)
   }
   p.box(trim,0,h+3.68,0,7.36,.33,.31)
   const top=h+3.65
   for(let j=-8;j<=8;j++)p.box(j%2?trim:fabric?ivory:0x679491,j*.397,(top+y)/2,0,.397,top-y,.167)
   p.box(ink,0,y,0,7.06,.12,.19)
   p.put(flat,banners[fabric?2:4],0xffffff,0,y+.61,-.098,2.76,.81,1)
   for(const k of [-1,1])for(const j of [-1,1])
     p.put(cube,glow,gold,k*2.35+j*.182,y+.42,-.128,.48,.082,.043,0,0,j*.663)
 }
}
