import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {knee,bendArm} from '../firenze/stride'
import type {Anatomy} from '../firenze/anatomy'
import {at} from './avenue'
import {along,type Run} from './course'
import {Parts,cube,flat,matte,glow} from './geometry'
import type {limbs} from './limbs'
import {filterLane,pedalFoot,riding,overtake} from './mobility'

const tire=0x1d2128,chrome=0xc4ced3,white=0xf5f2d9
const rim=new T.TorusGeometry(.298,.031,6,24)
const wheel=new T.TorusGeometry(.204,.054,7,24)
const fairing=new RoundedBoxGeometry(1,1,1,2,.22)
const caseShape=new RoundedBoxGeometry(1,1,1,1,.083)
const round=new T.SphereGeometry(.5,16,10)
const gear=new T.TorusGeometry(.096,.012,4,18)
const colors=[0xc6432d,0x307077,0xe4ddca,0x425160,0x8c4039]
function tube(p:Parts,color:number,y:number,z:number,Y:number,Z:number,width:number,x=0){
 p.rod(color,x,(y+Y)/2,(z+Z)/2,width,Math.hypot(Y-y,Z-z),width,Math.atan2(z-Z,Y-y))
}
function frame(p:Parts,bike:boolean,travel:number,paint:number,lit:boolean,close:boolean,repair=false){
 const radius=bike?.33:.258
 for(const k of [-1,1]){
   if(repair&&k===1){
     for(const a of [-1,1])tube(p,chrome,.25,.55,.772,.454,.037,.067*a)
     p.box(0xd24928,0,.117,.32,.346,.234,.37)
     p.put(wheel,matte,tire,.43,.258,.33,1,1,1,0,.48,-.17)
     continue
   }
   const z=k*.55
   p.put(bike?rim:wheel,matte,tire,0,radius,z,1,1,1,0,Math.PI/2)
   p.rod(chrome,0,radius,z,bike?.084:.26,bike?.103:.123,bike?.084:.26,0,0,Math.PI/2)
   if(close){
     const n=bike?10:4
     for(let j=0;j<n;j++){
       p.box(bike?chrome:0x525965,0,radius,z,bike?.008:.078,bike?.58:.397,bike?.007:.026,-travel/radius+j*Math.PI/n)
     }
   }
   for(const a of [-1,1]){
     tube(p,paint,radius,z,k>0?.772:bike?.85:.51,k>0?.454:-.21,.04,.067*a)
   }
 }
 tube(p,tire,.72,.454,1.121,.403,.043)
 p.box(tire,0,1.12,.403,.666,.036,.039)
 for(const k of [-1,1])p.rod(0x413b36,k*.264,1.12,.403,.052,.144,.052,0,0,Math.PI/2)
 if(bike){
   tube(p,paint,.33,-.55,.332,0,.043)
   tube(p,paint,.332,0,.705,.465,.071)
   tube(p,paint,.332,0,.897,-.205,.047)
   tube(p,paint,.786,.455,.747,-.152,.046)
   p.put(gear,matte,tire,.094,.332,0,1,1,1,0,Math.PI/2)
   for(const k of [-1,1])tube(p,tire,.332+.096*k,0,.33+.052*k,-.55,.012,.092)
   p.put(fairing,matte,tire,0,.909,-.174,.217,.071,.282)
   p.ellipse(white,0,.971,.464,.104,.082,.08)
 }else{
   p.put(fairing,matte,paint,0,.499,-.303,.462,.442,.819)
   p.put(fairing,matte,tire,0,.284,.008,.525,.102,1.015)
   p.put(fairing,matte,tire,0,.746,-.277,.441,.149,.71)
   if(!repair)p.put(fairing,matte,paint,0,.665,.498,.473,.68,.193,-.16)
   p.put(fairing,matte,paint,0,1.114,.497,.464,.247,.251)
   p.put(fairing,matte,tire,0,1.123,.615,.351,.185,.054)
   p.put(fairing,lit?glow:matte,lit?0xffefbf:0xb8c3c0,0,1.123,.635,.301,.132,.029)
   if(close){
     p.put(fairing,matte,tire,0,.745,.593,.269,.121,.023)
     p.put(fairing,matte,chrome,0,.755,.604,.193,.026,.014)
     for(const k of [-1,1]){
       p.put(fairing,matte,chrome,k*.228,.551,-.346,.01,.027,.449)
       p.put(fairing,matte,tire,k*.231,.487,-.328,.012,.046,.263)
     }
   }
   p.put(fairing,matte,paint,0,.529,.578,.195,.093,.426)
   p.put(fairing,matte,0x90231e,0,.638,-.711,.314,.087,.047)
   for(const k of [-1,1]){
     p.rod(tire,k*.36,1.224,.477,.02,.254,.02,0,0,-k*.42)
     p.ellipse(tire,k*.424,1.354,.476,.164,.102,.069)
     p.ellipse(chrome,k*.424,1.354,.448,.14,.08,.019)
     p.ellipse(0xe78821,k*.19,.872,.593,.069,.056,.042)
   }
 }
}
// The player rides a light electric step-through with a two-level saddle.
export function playerScooter(p:Parts,travel:number,brake:number){
 frame(p,false,travel,0xf14d22,true,true)
 p.put(fairing,matte,0xf65a21,0,.517,-.544,.532,.287,.557)
 p.put(fairing,matte,tire,0,.724,-.562,.473,.101,.509)
 for(const side of [-1,1]){
   tube(p,chrome,.687,-.787,.737,-.511,.031,.236*side)
   p.put(fairing,matte,0x263542,.246*side,.462,-.413,.022,.086,.423)
   p.put(cube,glow,0xffa236,.216*side,.603,-.805,.055,.049,.044)
 }
 p.put(fairing,matte,0x2b2630,0,.59,-.823,.41,.154,.059)
 p.put(fairing,glow,brake>.08?0xff7762:0xff2217,0,.608,-.856,.347,.042+.065*brake,.029)
 p.box(tire,0,.377,-.791,.263,.165,.053,.18)
 p.box(0x66c0b9,0,.389,-.826,.227,.104,.019,.18)
 for(let i=-2;i<=2;i++)p.box(0x163948,.036*i,.39,-.839,.022,.048,.01)
}
export function parked(p:Parts,shade:T.Material,index:number,repair=false){
 p.put(flat,shade,0xffffff,0,.021,0,1.54,2.44,1,-Math.PI/2)
 frame(p,false,0,colors[index],false,false,repair)
 for(const k of [-1,1])tube(p,tire,.32,-.22,.02,-.31,.026,.13*k)
}

type RiderKit={rig:ReturnType<typeof limbs>,body:Anatomy,top:T.BufferGeometry,cloth:T.Material,
 leather:T.Material,face:T.Material,ids:T.InstancedBufferAttribute,looks:T.InstancedBufferAttribute}
export function couriers(p:Parts,shade:T.Material,g:Run,kit:RiderKit){
 for(const o of g.obstacles){
   const bike=o.kind==='bike'&&!o.express||o.kind==='cycle'
   const filtering=o.kind==='taxi'&&o.s!==64&&(!o.turn||g.seed%3===0)
   const passing=o.s===64&&g.seed%4!==3
   if(!passing&&!filtering&&!o.express&&!bike&&o.kind!=='scooter')continue
   const d=o.s-g.distance
   if(d< -9||d>54)continue
   const v=filtering?filterLane(-d,-o.lane,g.seed):passing?overtake(g.distance,-o.lane,g.seed):riding(o,g.distance)
   if(passing&&(v.z<g.distance-6||Math.abs(v.x)>28))continue
   const q=at(o.evening?along(v.z):filtering?o.s+v.z:v.z,v.x)
   const close=d<24
   p.frame(q.x,q.z,q.a+v.yaw)
   p.put(flat,shade,0xffffff,0,.021,0,1.38,2.59,1,-Math.PI/2)
   const coat=bike?0x187577:filtering?0xc52c31:passing?0x227ab4:0xf0a11b,helmet=bike?0xeacea2:passing?0xf9f6ec:0xffb523
   const paint=bike?0xe6a022:colors[(g.seed*3)%colors.length]
   frame(p,bike,v.travel,paint,true,close)
   if(o.kind==='cycle'&&!o.evening&&d<22&&d>4)p.put(cube,glow,0xff2914,0,.785,-.943,.174,.075,.038)
   const cargo=bike?-.638:-.761,base=bike?.774:.779
   p.box(tire,0,base-.023,cargo,.509,.043,.547)
   for(const k of [-1,1])tube(p,tire,bike?.33:.396,-.55,base,cargo-.104,.026,.119*k)
   p.put(caseShape,matte,coat,0,base+.231,cargo,.555,.471,.492)
   p.put(caseShape,matte,tire,0,base+.406,cargo,.568,.057,.509)
   for(const k of [-1,1]){
     p.box(white,k*.279,base+.281,cargo,.012,.038,.443)
     p.box(tire,k*.282,base+.165,cargo-.138,.018,.32,.035)
   }
   const hip=bike?1.014-.047*v.stopped:.92,hz=bike?-.163:-.126
   const pitch=bike?.356-.09*v.stopped:.114
   const sway=v.lean+(bike?.021*Math.sin(v.pedal):0)
   const sy=hip+.424*Math.cos(pitch),sz=hz+.424*Math.sin(pitch)
   const skin=bike?0xe0b28a:0xc9916c
   const {body,rig}=kit
   p.put(kit.top,kit.cloth,coat,-.952*sway,hip-.952*Math.cos(pitch),hz-.952*Math.sin(pitch),
     1,1,1,-pitch,0,-sway)
   p.ellipse(tire,0,hip,hz,.368,.207,.324)
   const hy=sy+.224,headZ=sz+.069,headX=.61*sway
   p.rod(skin,headX,sy+.105,headZ-.025,.119,.182,.119,-.24)
   if(close){
     const id=p.put(body.head,kit.face,skin,headX,hy,headZ,1,1,1,.022,Math.PI-v.look)
     const blink=Math.max(0,1-15*Math.abs(Math.sin(.89*g.time+o.s)))
     kit.ids.setXYZW(id,(bike?2:0)+12+6*(g.seed%3),blink,0,.1)
     kit.looks.setXY(id,v.look,0)
   }else p.ellipse(skin,headX,hy,headZ,.2,.26,.215)
   p.put(round,matte,tire,headX,hy+.026,headZ-.036,.233,.224,.205)
   p.put(round,matte,helmet,headX,hy+.103,headZ,.286,.173,.314)
   p.put(fairing,matte,tire,headX+.086*Math.sin(v.look),hy+.066,headZ+.11*Math.cos(v.look),.246,.023,.163,0,-v.look)
   for(const k of [-1,1]){
     const down=k===(filtering?o.lane:-o.lane)?v.stopped:0
     const foot=pedalFoot(v.pedal,k,down)
     const ax=bike?foot.x:k*(.19+.078*down),ay=bike?foot.ankleY:.419-.321*down,az=bike?foot.ankleZ:.114-.163*down
     if(bike){
       tube(p,chrome,.332,0,foot.y,foot.z,.028,k*.112)
       p.box(tire,k*.146,foot.y,foot.z,.111,.022,.104)
     }
     const leg=knee(hip,ay,az-hz)
     rig.draw(p,1,true,.941,tire,skin,2,k*.112,hip,hz,ax,leg.y,hz+leg.z,ax,ay,az)
     p.put(body.shoe,kit.leather,white,ax,ay,az,1,1,1,0,Math.PI)
     const sx=.417*sway+k*.187
     const arm=bendArm(sx,sy,k*.33,sy-.28,.12,k*.26,1.14,.381-sz)
     rig.draw(p,1,false,1,coat,skin,2,sx,sy,sz,arm.ex,arm.ey,sz+arm.ez,arm.hx,arm.hy,sz+arm.hz)
     p.ellipse(0x323336,k*.26,1.14,.388,.092,.098,.127)
     if(close){
       p.rod(tire,headX+.09*k,hy-.023,headZ+.014,.013,.148,.014,.45)
       p.rod(white,headX+.072*k,hy+.164,headZ,.017,.089,.017,.99)
     }
   }
 }
}

export function parkedBicycle(p:Parts,shade:T.Material,color:number,basket:boolean,crank:number){
 p.put(flat,shade,0xffffff,0,.017,0,.94,2.38,1,-Math.PI/2)
 frame(p,true,crank*.33,color,false,true)
 p.rod(tire,-.16,.172,-.14,.026,.394,.026,0,0,-.55)
 for(const k of [-1,1]){
   const y=.332+k*.168*Math.cos(crank),z=k*.168*Math.sin(crank)
   tube(p,chrome,.332,0,y,z,.023,k*.108)
   p.box(tire,k*.167,y,z,.13,.033,.078)
 }
 if(!basket)return
 p.box(tire,0,.791,.63,.36,.033,.317)
 for(const k of [-1,1]){
   p.box(tire,k*.187,1.008,.63,.021,.022,.326)
   p.box(tire,0,1.008,.63+k*.16,.394,.022,.019)
   for(let j=-2;j<=2;j++){
     p.box(tire,k*.18,.9,.63+j*.076,.012,.22,.012)
     p.box(tire,j*.07,.9,.63+k*.159,.012,.22,.012)
   }
 }
}
