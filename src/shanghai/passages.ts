import * as T from 'three'
import {at,bridge,bridgeY} from './avenue'
import {Parts,cube,flat,glow} from './geometry'
import {paint} from './materials'
const glass=new T.MeshPhongMaterial({transparent:true,opacity:.48,depthWrite:false,shininess:85,specular:0x96aab7})

type Block=(s:number)=>Parts
const steel=0x284152,trim=0xa9bbb8,brass=0xe1aa58,ivory=0xfff0cc
function plaque(p:Parts,cn:string,en:string,y:number,z:number){
 const mat=new T.MeshBasicMaterial({map:paint(768,160,c=>{
   c.fillStyle='#153e42';c.fillRect(0,0,768,160)
   c.strokeStyle='#e2b875';c.lineWidth=4;c.strokeRect(8,8,752,144)
   c.fillStyle='#ffe1a1';c.textAlign='center'
   c.font='bold 73px sans-serif';c.fillText(cn,384,85)
   c.font='bold 36px sans-serif';c.fillText(en,384,132)
 })})
 p.put(flat,mat,0xffffff,0,y,z,4.3,.89,1)
}

// The stairs and both landings share the same run and rise as the runner.
// A long tread gives the steps a silhouette without shaking the chase camera.
export function passages(block:Block){
 const {start,top,down,end,height,steps}=bridge
 const local=(s:number)=>{
   const q=at(s)
   return block(s).frame(q.x,q.z,q.a)
 }
 const p=local((top+down)/2)
 p.box(steel,0,height-.29,0,6.42,.51,down-top)
 p.box(0x867c72,0,height-.035,0,6.31,.07,down-top)
 p.box(0x40464d,0,.009,0,17.7,.016,13.8)
 for(let i=-3;i<=3;i++)p.box(ivory,i*2.35,.021,0,1.42,.006,.12)
 for(const k of [-1,1]){
   p.box(steel,0,height-.65,k*6.92,6.68,.46,.54)
   for(const j of [-1,1])p.box(0x9a9990,k*2.77,(height-.52)/2,j*6.92,.55,height-.52,.67)
   p.box(brass,k*2.79,height+.008,0,.14,.012,16)
 }
 for(const [a,b] of [[start,top],[top,down],[down,end]]){
   const rise=bridgeY(b)-bridgeY(a),pitch=Math.atan2(rise,b-a),length=Math.hypot(b-a,rise)
   const part=local((a+b)/2),y=(bridgeY(b)+bridgeY(a))/2
   if(rise){
     part.box(steel,0,y-.36,0,6.33,.38,length,pitch)
     for(let i=0;i<steps;i++){
       const z=(i+.5-steps/2)*(b-a)/steps,h=y+z*rise/(b-a)
       part.box(i%2?0xa9a499:0xb4aea1,0,h-.134,z,6.23,.268,(b-a)/steps+.001)
       part.box(0xe4c078,0,h+.003,z-.172,6.08,.006,.054)
     }
   }
   for(const k of [-1,1]){
     part.box(steel,k*3.13,y+.11,0,.2,.39,length,pitch)
     part.box(trim,k*3.13,y+1.23,0,.128,.102,length,pitch)
     part.put(cube,glow,0xffd995,k*3.064,y+1.157,0,.029,.035,length,pitch)
     for(let i=0;i<=36;i++){
       const z=(b-a)*(i/36-.5)
       part.box(i%6?trim:steel,k*3.13,y+.71+z*rise/(b-a),z,.072,1.04,i%6?.034:.105)
     }
   }
 }
 // Narrow market lane, with a scaffold protecting the wall run.
 const lane=local(275)
 for(const k of [-1,1]){
   for(let j=-12;j<=12;j+=4){
     lane.rod(steel,3.01*k,2.77,j,.105,5.54,.105)
     lane.box(0xb24b28,3.01*k,.48,j,.224,.96,.234)
     lane.box(steel,2.42*k,5.02,j,1.66,.094,.107,0,0,-k*.73)
     if(k===1)lane.box(steel,0,5.64,j,6.29,.127,.141)
   }
   for(const y of [.23,1.06,5.48])lane.box(steel,3.01*k,y,0,.115,.092,24)
   if(k===1)for(let j=-10;j<=10;j+=4){
     lane.box(0x164849,3.164,1.79,j,.212,3.58,3.93)
     for(let m=-3;m<=3;m++)lane.box(0x356566,3.049,1.79,j+m*.53,.052,3.58,.036)
     lane.box(brass,3.04,1.36,j,.054,.072,3.83)
   }
 }
 lane.box(0x5e4d3e,0,5.77,0,6.44,.14,24)
 plaque(lane,'市 集 通 道','MARKET LANE',5.04,-12.1)
 // Ribbed glass galleria. The open ridge allows daylight over the delivery site.
 const gallery=local(490)
 for(const k of [-1,1]){
   gallery.box(steel,k*4.78,5.75,0,.31,.32,40)
   gallery.put(cube,glass,0x88afba,k*2.42,6.763,0,5.14,.073,40,0,0,k*-.36)
   gallery.put(cube,glow,ivory,k*4.623,5.61,0,.06,.061,39.97)
   for(let j=-20;j<=20;j+=5){
     gallery.box(steel,k*4.78,2.87,j,.235,5.74,.244)
     gallery.box(brass,k*4.78,.53,j,.36,1.06,.36)
     gallery.box(steel,k*2.42,6.67,j,5.23,.176,.208,0,0,-k*.36)
     gallery.box(brass,k*4.11,5.46,j,2.13,.124,.14,0,0,-k*.77)
     if(j%10===0){
       gallery.rod(steel,k*3.21,5.74,j,.03,1.13,.03)
       gallery.ellipse(0xad3123,k*3.21,4.92,j,.64,.76,.64)
       for(const y of [4.57,5.27])gallery.rod(brass,k*3.21,y,j,.34,.097,.34)
       gallery.rod(brass,k*3.21,4.37,j,.069,.29,.069)
     }
   }
 }
 plaque(gallery,'福 州 路 商 廊','FUZHOU ROAD ARCADE',5.85,-20.2)
}
