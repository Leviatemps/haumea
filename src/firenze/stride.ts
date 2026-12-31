import {ease} from './course'
import type {Character} from './neighbours'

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

// The support foot takes the weight while the other heel clears the
// ground. Only vary the swing, never change the planted foot's speed.
export function walkPose(p:Character,cycle:number,motion:number,stop:number){
 const a=cycle*2*Math.PI
 const load=Math.sin(a-.28)
 const tired=p.fatigue
 const support=motion*(load+.17*Math.sin(2*a-p.lag)+p.imbalance)
 const pelvis=Math.cos(a-.14)*motion*(.105-.033*tired)
 const shoulders=-Math.cos(a-p.lag)*motion*(.108-.041*tired)*p.sway
 const arm=motion*p.arm*(1-.32*tired)*(Math.cos(a-p.lag-.15)+.115*Math.sin(2*a-.41))
 const cloth=motion*(.021+.018*p.drag)*Math.sin(a-p.drag-.35)
 return {support,pelvis,shoulders,arm,cloth,
   bob:motion*(p.rise*Math.cos(2*a-.39)+.007*tired*load),
   lean:motion*(.076*tired+.019*Math.sin(a*2-.45))+.054*stop,
   roll:motion*(.041*load+p.imbalance*.32)+stop*p.handed*.049}
}
