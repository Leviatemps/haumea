import {ease} from './course'

// Path in metres, including its sign for pedestrians walking toward the
// camera. During support the shoe travels back at the exact ground speed.
// A smooth return with a toe-off and a heel strike closes the cycle.
export function footfall(cycle:number,length:number,amount:number,side:number){
 const phase=cycle+(side===1?.5:0)
 const u=phase-Math.floor(phase)
 const swing=Math.max(0,(u-.6)/.4)
 const sweep=.3-u+ease(swing,0,1)
 const lift=Math.sin(swing*Math.PI)**2
 return {
   z:sweep*length*amount+side*.046*(1-amount),
   lift:amount*(.117*lift+.034*Math.sin(swing*Math.PI)),
   pitch:amount*(.46*Math.sin(swing*Math.PI*2)*Math.sin(swing*Math.PI)+.14*lift)
 }
}

// Two equal length bones meet at the forward solution of the knee.
export function knee(height:number,ankleY:number,z:number){
 const dy=height-ankleY
 const span=Math.hypot(dy,z)
 const bend=Math.sqrt(Math.max(0,.438**2-.25*span*span))/span
 return {y:(height+ankleY)*.5+z*bend,z:z*.5+dy*bend}
}

// A wrist target and a soft elbow guide define the plane of the arm.
// Keep the two bone lengths through a wave, folded arms or a half turn.
// The small outwards bias keeps the elbow away from the ribs as the
// wrist passes the shoulder, including almost straight extension.
export function bendArm(shoulder:number,sy:number,ex:number,ey:number,ez:number,hx:number,hy:number,hz:number){
 const dx=hx-shoulder,dy=hy-sy
 const span=Math.max(1e-6,Math.hypot(dx,dy,hz))
 const x=dx/span,y=dy/span,z=hz/span
 const reach=Math.min(.554,span)
 const radius=Math.sqrt(.279**2-.25*reach*reach)
 const gx=ex-shoulder+.037*Math.sign(shoulder),gy=ey-sy-.032,gz=ez-.033
 const along=gx*x+gy*y+gz*z
 const px=gx-along*x,py=gy-along*y,pz=gz-along*z
 const scale=radius/Math.max(.0001,Math.hypot(px,py,pz))
 return {ex:shoulder+x*reach*.5+px*scale,ey:sy+y*reach*.5+py*scale,ez:z*reach*.5+pz*scale,
   hx:shoulder+x*reach,hy:sy+y*reach,hz:z*reach}
}
