import * as T from 'three'
import {Parts,cube,flat,glow} from './geometry'
import {entry,height,type Run} from './course'
import {paint,random} from './materials'

const rail=0x243546,steel=0x9ca8af,light=0xffe6b2
export function elevator(scene:T.Scene){
 const car=new T.Group(),shaft=new T.Group(),p=new Parts(car),base=new Parts(shaft)
 scene.add(car,shaft)
 shaft.position.z=car.position.z=-entry
 const r=random(173)
 const brushed=new T.MeshPhongMaterial({shininess:54,specular:0x606974,map:paint(256,512,c=>{
   const g=c.createLinearGradient(0,0,256,134)
   for(const [x,v] of [0x62,0x93,0xd3,0x97,0x70,0x90,0xab].entries())g.addColorStop(x/6,'rgb('+v+','+(v+9)+','+(v+16)+')')
   c.fillStyle=g;c.fillRect(0,0,256,512)
   for(let j=0;j<512;j++){c.fillStyle=r()<.5?'#ffffff0d':'#151e240f';c.fillRect(0,j,256,1)}
 })})
 const pane=new T.MeshPhongMaterial({color:0xb8e6ff,transparent:true,opacity:.115,depthWrite:false,side:T.DoubleSide,shininess:72})
 const deck=new T.MeshPhongMaterial({shininess:28,specular:0x536273,map:paint(512,512,c=>{
   c.fillStyle='#414e58';c.fillRect(0,0,512,512)
   for(let y=0;y<512;y+=128)for(let x=0;x<512;x+=128){
     c.fillStyle='#78848c';c.fillRect(x+1,y+1,126,126)
     for(let i=0;i<3200;i++){
       c.fillStyle=r()<.5?'#ffffff17':'#1c364525'
       c.fillRect(x+127*r(),y+127*r(),1+r()*2,1.3)
     }
   }
 })})
 // Sole travelling floor, flush at both landings.
 p.box(rail,0,-.144,0,6.8,.268,6)
 p.put(new T.PlaneGeometry(1,1,6,6),deck,0xffffff,0,0,0,6.78,6,1,-Math.PI/2)
 p.box(rail,0,3.98,0,6.8,.23,6)
 base.box(rail,0,-.36,0,7,.13,6)
 const doorSets:{node:T.Group,side:number,rear:boolean}[]=[]
 for(const k of [-1,1]){
   for(const j of [-1,1]){
     base.box(rail,k*3.54,34,j*2.85,.22,68,.27)
     base.box(steel,k*3.405,34,j*2.85,.052,68,.14)
     p.box(rail,k*3.29,1.94,j*2.78,.21,3.88,.28)
     p.box(steel,k*3.196,1.94,j*2.75,.054,3.88,.18)
     p.box(steel,k*3.14,1.02,j*2.18,.27,.045,.067)
   }
   for(let i=0;i<=height;i+=4)base.box(rail,k*3.57,i,0,.2,.11,5.64)
   p.box(rail,k*3.29,1.93,0,.076,3.86,.069)
   p.put(flat,pane,0xffffff,k*3.29,1.92,0,5.65,3.84,1,0,Math.PI/2)
   p.rod(steel,k*3.01,1.04,0,.069,5.52,.069,Math.PI/2)
   for(const y of [.12,3.75]){
     p.box(rail,k*3.24,y,0,.28,.24,5.76)
     p.put(cube,glow,light,k*3.095,y,0,.023,.032,5.52)
   }
   p.put(cube,glow,light,k*2.98,.006,0,.04,.01,5.54)
   p.put(cube,glow,0xfffcde,k*1.52,3.86,0,.16,.026,5.43)
 }
 for(const j of [-1,1]){
   const rear=j<0
   p.box(rail,0,3.44,j*2.82,6.6,.87,.3)
   p.box(steel,0,3.045,j*2.648,3.49,.065,.09)
   p.box(steel,0,.009,j*2.86,3.36,.017,.26)
   p.box(rail,0,.02,j*2.87,3.34,.009,.048)
   for(const k of [-1,1]){
     // Pocket doors slide behind separate front and back skins.
     for(const z of [2.67,2.978]){
       p.box(rail,k*2.446,1.52,j*z,1.648,3.04,.04)
       p.put(flat,brushed,0xdde1e4,k*2.45,1.55,j*(z+(z>2.8?.025:-.025)),1.49,2.94,1,0,j*(z>2.8?1:-1)>0?Math.PI:0)
     }
     p.put(cube,glow,light,k*1.63,1.52,j*2.624,.038,3,.047)
     const node=new T.Group(),leaf=new Parts(node)
     node.position.z=-j*2.82
     car.add(node);doorSets.push({node,side:k,rear})
     leaf.put(cube,brushed,0xf2f5ff,0,1.518,0,1.632,3.02,.124)
     for(const f of [-1,1]){
       leaf.box(rail,-k*.799,1.52,f*.067,.035,3.01,.012)
       leaf.box(steel,0,.149,f*.068,1.608,.21,.01)
       leaf.box(rail,0,1.073,f*.069,1.608,.017,.012)
     }
   }
 }
 const display=document.createElement('canvas')
 display.width=512;display.height=96
 const ctx=display.getContext('2d')!,screen=new T.CanvasTexture(display)
 screen.colorSpace=T.SRGBColorSpace
 const led=new T.MeshBasicMaterial({map:screen})
 p.put(flat,led,0xffffff,0,3.46,2.65,2.34,.44,1)
 // Identical floor markers on the two interior side panels remain visible during the pan.
 for(const k of [-1,1])p.put(flat,led,0xffffff,2.37*k,1.71,2.629,1.21,.227,1)
 let last=''
 return (g:Run)=>{
   car.visible=shaft.visible=g.distance<height+entry+11
   if(!car.visible)return
   car.position.y=Math.min(height,Math.max(0,g.distance-entry))
   for(const {node,side,rear} of doorSets){
     const opening=rear?g.rearDoor:g.door
     node.position.x=side*(.817+opening*1.642)
   }
   const label=g.door>.3?'22   ·   天台':g.lift>.88?'↑    '+String(1+Math.round(car.position.y*21/height)).padStart(2,'0')+'    /    22':'01   ·   大厅'
   if(last!==label){
     last=label
     ctx.fillStyle='#081720';ctx.fillRect(0,0,512,96)
     ctx.fillStyle='#ffe0a6';ctx.font='bold 54px Arial,sans-serif';ctx.textAlign='center';ctx.fillText(label,256,68)
     screen.needsUpdate=true
   }
 }
}
