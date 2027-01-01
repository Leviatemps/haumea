import * as T from 'three'
import {at,heading} from './avenue'
import {front,units} from './shops'
import {flat,Parts} from './geometry'
import {paint} from './materials'

// Project a mirrored pedestrian through the eye point onto a fixed pane.
// Work in avenue coordinates so reflections stay on their own wall in bends.
export function paneImage(station:number,side:number,eyeS:number,eyeX:number){
 const k=Math.sign(side)
 const depth=front-k*side
 if(depth<.09||depth>5.95||station<=eyeS)return
 const ratio=(front-k*eyeX)/(front-k*eyeX+depth)
 const s=eyeS+(station-eyeS)*ratio
 const u=units.find(a=>a.side===k&&Math.abs(a.s-s)<a.width/2-.56)
 if(!u||Math.abs(heading(station)-heading(u.s))>.001)return
 const z=s-u.s
 if(Math.abs(z-u.offset)<1.23||u.kind===1&&Math.abs(z+u.offset*.79)<1.18)return
 return {s,k,ratio}
}

export function reflections(){
 // Soft, tinted silhouettes sit on the glass. Only the upper body is
 // needed behind the opaque sill. A single batch serves both pavements.
 const map=paint(96,192,c=>{
   c.fillStyle='#fff';c.filter='blur(2px)'
   c.beginPath();c.ellipse(48,24,16,21,0,0,7);c.fill()
   c.beginPath();c.moveTo(39,35);c.lineTo(57,35);c.lineTo(60,47)
   c.quadraticCurveTo(84,49,84,66);c.lineTo(91,132);c.lineTo(82,134)
   c.lineTo(70,80);c.lineTo(73,137);c.lineTo(66,192);c.lineTo(52,192)
   c.lineTo(47,145);c.lineTo(40,192);c.lineTo(25,192);c.lineTo(23,123)
   c.lineTo(26,79);c.lineTo(14,132);c.lineTo(5,131);c.lineTo(13,62)
   c.quadraticCurveTo(14,49,36,47);c.fill()
 })
 const glass=new T.MeshBasicMaterial({map,transparent:true,opacity:.29,depthWrite:false,color:0xbbc5c6})
 return (p:Parts,camera:T.Camera,station:number,side:number,scale:number,bob:number,coat:number)=>{
   const q=at(station)
   const eye=camera.position
   const dx=eye.x-q.x,dz=-eye.z-q.z,cos=Math.cos(q.a),sin=Math.sin(q.a)
   const hit=paneImage(station,side,station+dx*sin+dz*cos,dx*cos-dz*sin)
   if(!hit)return
   const {k,s,ratio}=hit
   const h=1.38*ratio*scale
   const y=eye.y+(scale*(1.79+bob)-eye.y)*ratio-h/2
   if(y-h/2<.38||y+h/2>3.2)return
   const panel=at(s,k*(front-.023))
   p.frame(panel.x,panel.z,panel.a)
   p.put(flat,glass,coat,0,y,0,.68*ratio*scale,h,1,0,-k*Math.PI/2)
 }
}
