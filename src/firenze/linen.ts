import * as T from 'three'
import type {LinenContact} from './course'

// A small, reusable cloth grid. Only panels within reach of the courier
// are simulated. Work in metres relative to the centre of the clothesline.
export type Panel={x:number,w:number,h:number,slope?:number}
const hz=90,gravity=9.81/(hz*hz)
export class LinenPanel {
 readonly position:Float32Array
 private readonly before:Float32Array
 private readonly rest:Float32Array
 private readonly links:Float32Array
 private tick=0
 private cx=0
 private top=0
 private speed=0
 constructor(readonly cols:number,readonly rows:number){
   this.position=new Float32Array(cols*rows*3)
   this.before=new Float32Array(this.position.length)
   this.rest=new Float32Array(this.position.length)
   const links:number[]=[]
   for(let j=1;j<rows;j++)for(let i=0;i<cols;i++){
     const a=3*(i+j*cols)
     const link=(length:number,strength:number)=>links.push(a,a-3*length,0,strength)
     link(cols,.98)
     if(i>0){link(1,.9);link(cols+1,.32)}
     if(i<cols-1)link(cols-1,.32)
     if(i>1)link(2,.13)
     if(j>1)link(2*cols,.11)
   }
   this.links=new Float32Array(links)
 }
 reset(panel:Panel,hit:LinenContact){
   const {cols,rows,position:p,links}=this
   this.tick=0
   this.cx=hit.x-panel.x
   this.speed=hit.speed
   // Leave the pinned edge clear even when the courier jumps.
   this.top=Math.min(-.68,1.79-(1.18+panel.h)+hit.lift)
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
     const u=i/(cols-1),v=j/(rows-1),k=3*(i+j*cols)
     p[k]=(u-.5)*panel.w
     p[k+1]=panel.h*(-v+(u-.5)*(panel.slope??0))-.033*Math.sin(u*Math.PI)
     p[k+2]=.048*Math.sin(u*19+panel.x+.66*v)*v
   }
   this.rest.set(p);this.before.set(p)
   for(let i=0;i<links.length;i+=4){
     const a=links[i],b=links[i+1]
     links[i+2]=Math.hypot(p[a]-p[b],p[a+1]-p[b+1],p[a+2]-p[b+2])
   }
 }
 advance(seconds:number){
   const target=Math.min(Math.round(seconds*hz),hz*1.5)
   const {position:p,before,rest,links,cols}=this
   if(target<this.tick){this.tick=0;p.set(rest);before.set(rest)}
   while(this.tick<target){
     const age=++this.tick/hz
     const z=.45-this.speed*age
     // Verlet integration with air drag. The hem keeps its momentum
     // after it leaves the shoulders, and only gravity brings it back.
     for(let k=3*cols;k<p.length;k+=3){
       const dx=p[k]-before[k],dy=p[k+1]-before[k+1],dz=p[k+2]-before[k+2]
       // A raised panel catches the air broadside on the upswing.
       const lifted=Math.max(0,p[k+1]-.59*rest[k+1])
       const drag=.974-Math.min(.19,.23*Math.sqrt(dx*dx+dy*dy+dz*dz)+(dy>0?.14*lifted:0))
       for(let n=k;n<k+3;n++){
         const v=(p[n]-before[n])*drag
         before[n]=p[n];p[n]+=v
       }
       p[k+1]-=gravity
       p[k+2]+=(rest[k+2]-p[k+2])*.00048
     }
     for(let pass=0;pass<4;pass++){
       // Alternate constraint direction to avoid pulling the fabric to one side.
       for(let i=pass%2?links.length-4:0;i>=0&&i<links.length;i+=pass%2?-4:4){
         const a=links[i],b=links[i+1]
         const x=p[a]-p[b],y=p[a+1]-p[b+1],z=p[a+2]-p[b+2]
         const length=Math.sqrt(x*x+y*y+z*z)
         const free=b>=3*cols
         const scale=(1-links[i+2]/Math.max(length,.00001))*links[i+3]*(free?.5:1)
         p[a]-=scale*x;p[a+1]-=scale*y;p[a+2]-=scale*z
         if(free){p[b]+=scale*x;p[b+1]+=scale*y;p[b+2]+=scale*z}
       }
       if(z< -2.6)continue
       // Sweep an upright capsule with a rounded head. Points near the
       // sides slip around it, while points above the crown lift up.
       for(let k=3*cols;k<p.length;k+=3){
         const dx=p[k]-this.cx,dy=Math.max(0,p[k+1]-this.top+.364),dz=p[k+2]-z
         const r=.364+.078*Math.min(1,Math.max(0,(this.top-p[k+1]-.37)*6))
         const len2=dx*dx+dy*dy+dz*dz
         if(len2>=r*r)continue
         const f=r/Math.sqrt(Math.max(.000001,len2))-1
         p[k]+=f*dx;p[k+1]+=f*dy;p[k+2]+=f*dz
       }
     }
   }
 }
 // Pack the displacement and the normal into adjacent rows of one small
 // vertex texture shared by all fabrics and by the shadow pass.
 write(panel:Panel,buffer:Float32Array,base:number){
   const {position:p,cols,rows}=this
   const vector=new T.Vector3(),cross=new T.Vector3()
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
     const u=i/(cols-1),v=j/(rows-1),k=3*(i+j*cols),at=base+4*(j*cols+i)
     const l=k-(i?3:0),r=k+(i<cols-1?3:0)
     const b=k+(j<rows-1?cols*3:0),t=k-(j?cols*3:0)
     vector.set(p[r]-p[l],p[r+1]-p[l+1],p[r+2]-p[l+2])
     cross.set(p[t]-p[b],p[t+1]-p[b+1],p[t+2]-p[b+2])
     vector.cross(cross).normalize()
     buffer[at]=p[k]/panel.w-(u-.5)
     buffer[at+1]=(p[k+1]+.033*Math.sin(u*Math.PI))/panel.h+v-(u-.5)*(panel.slope??0)
     buffer[at+2]=p[k+2]-this.rest[k+2]
     const n=at+4*rows*cols
     buffer[n]=vector.x*panel.w;buffer[n+1]=vector.y*panel.h;buffer[n+2]=vector.z
   }
 }
}
