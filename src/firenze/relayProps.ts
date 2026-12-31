import * as T from 'three'
import {center,level,ease,type Dispatch} from './course'
import {equestrian} from './ride'

const oak=0x794025,dark=0x4c291e,red=0x9d2933,brass=0xf7ba4e,cream=0xffe6bc
// Shared batches for the two branches, including the unchosen road.
export function relayProps(scene:T.Scene){
 const wood=new T.MeshStandardMaterial({roughness:.82})
 const cube=new T.InstancedMesh(new T.BoxGeometry(),wood,250)
 const wheel=new T.InstancedMesh(new T.TorusGeometry(.49,.056,6,24),wood,6)
 const hay=new T.InstancedMesh(new T.CylinderGeometry(.24,.28,1,13),wood,88)
 const batches=[cube,wheel,hay]
 for(const b of batches){b.frustumCulled=false;b.receiveShadow=true;b.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(b)}
 const frame=new T.Object3D(),piece=new T.Object3D(),m=new T.Matrix4(),color=new T.Color()
 function place(at:number,branch:-1|0|1=0){
   frame.position.set(center(at,branch),level(at,branch),-at)
   frame.rotation.set(Math.atan((level(at+1,branch)-level(at-1,branch))*.5),0,0)
   frame.updateMatrix()
 }
 function box(c:number,x:number,y:number,z:number,w:number,h:number,l:number,rz=0,b:T.InstancedMesh=cube,ry=0){
   piece.position.set(x,y,z);piece.rotation.set(0,ry,rz,'YXZ')
   piece.scale.set(w,h,l);piece.updateMatrix()
   b.setMatrixAt(b.count,m.multiplyMatrices(frame.matrix,piece.matrix))
   b.setColorAt(b.count++,color.setHex(c))
 }
 return (g:Dispatch)=>{
   const s=g.s
   for(const b of batches){b.count=0;b.visible=false}
   if(s<2490||s>2925||g.promenade)return
   for(const at of [2584,2895]){
     if(at-s>79||at-s< -9)continue
     place(at)
     for(const k of [-1,1]){
       box(oak,k*3.06,2,0,.17,4.1,.17)
       box(brass,k*3.06,4.11,0,.26,.26,.26,.785)
       box(oak,k*2.7,3.8,0,1.08,.085,.085)
       box(red,k*2.59,3.18,0,.69,1.21,.073)
       box(brass,k*2.59,3.21,.052,.29,.29,.038,.785)
       box(cream,k*2.59,2.7,.052,.7,.082,.033)
     }
   }
   if(s>2515&&s<2602){
     place(2593)
     // A short mounting block on the outside of the lane.
     for(let j=0;j<3;j++)box(oak,2.97,.085*(j+1),.45-j*.46,.74,.17*(j+1),.46)
   }
   if(s>2830){
     // Braced timber landing. Leave the stable side open until the
     // horse clears the road. The deck itself is part of the city mesh.
     for(const side of [-1,1]){
       for(let at=side===1?2914:2906;at<=2918;at+=4){
         place(at)
         const x=3.22*side
         box(oak,x,1.46,0,.17,2.92,.17)
         box(dark,x,.21,0,.32,.42,.3)
         box(brass,x,2.64,0,.19,.076,.19)
         if(at===2918)continue
         const dx=center(at+4)-center(at),dy=level(at+4)-level(at)
         place(at+2)
         const len=Math.hypot(dx,4),yaw=-Math.atan2(dx,4)
         for(const y of [.48,1.18,2.83])box(oak,x,y,0,.15,.13,len+.08,0,cube,yaw)
         for(const k of [-1,1]){
           piece.position.set(x,1.48,0)
           piece.rotation.set(Math.atan2(dy+k*2.52,len),yaw,0,'YXZ')
           piece.scale.set(.12,.13,Math.hypot(dy+k*2.52,len))
           piece.updateMatrix()
           cube.setMatrixAt(cube.count,m.multiplyMatrices(frame.matrix,piece.matrix))
           cube.setColorAt(cube.count++,color.setHex(dark))
         }
       }
     }
   }
   if(g.mountAt&&s<2616){
     place(2607)
     for(let j=-4;j<=4;j++)box(j%2?0xa5663b:0x99572b,0,-.076,j*.235,7.08,.16,.234)
   }
   if(g.mountAt){
     let start=g.firstVisible
     while(start&&g.items[start-1].s>s-9)start--
     for(let i=start;i<g.items.length;i++){
       const o=g.items[i],d=o.s-s
       if(d>78)break
       if(!equestrian(o.kind)||d< -9)continue
       place(o.s,o.branch)
       // Fold overhead elements away only behind the rider, before
       // they can pass through the chase camera.
       const retreat=ease(d,-1,-5.5)
       if(o.kind==='wain'){
         const x=-o.lane*1.04
         for(const k of [-1,1]){
           const u=x+k*1.47
           box(dark,u,.512,0,1,1,1,0,wheel,Math.PI/2)
           for(let j=0;j<5;j++)box(oak,u,.512,0,.965,.045,.045,j*.628,cube,Math.PI/2)
           box(brass,u,.512,0,.19,.15,.15)
           box(oak,x+k*.53,.406,.93,.12,.13,1.89,.02)
           for(let j=0;j<4;j++)box(j%2?0xab5e32:oak,x,.85+.195*j,k*.61,2.75,.181,.086)
           for(const b of [-1,1])box(dark,x+k*1.23,1.193,b*.7,.104,1.02,.12)
         }
         box(oak,x,.703,0,2.87,.17,1.48)
         for(let j=-2;j<=2;j++)box(j%2?0xc59137:0xdfa953,x+j*.49,1.48,0,1,1.03,1,-.12*j,hay)
       }else if(o.kind==='palisade'){
         for(let j=0;j<9;j++){
           const x=-o.lane*(j*.38-.52),h=1.77+.22*Math.cos(j*2.2)
           box(j%2?oak:dark,x,h*.5,0,.355,h,.25)
           box(brass,x,h-.18,.14,.356,.079,.04)
         }
         for(const y of [.44,1.24])box(oak,-o.lane,y,.19,3.48,.146,.094)
         for(const k of [-1,1])box(cream,-o.lane,k*.137+.831,.26,.47,.093,.05,-o.lane*k*.748)
       }else if(o.kind==='sheaves'){
         for(let j=-6;j<=6;j++){
           const x=j*.49,h=.77+.14*Math.cos(j*2.1)
           box(j%2?0xdd9c3d:0xf5c361,x,h*.5,0,1.06,h,1,.045*j,hay)
           for(const y of [.22,.49])box(0x88572e,x,y,0,1.13,.04,1.11,0,hay)
           box(0xe4ac4d,x+.066,h,.063,.17,.184,.205,-.29)
         }
       }else{
         const low=o.kind==='hurdle',top=low?1.13:4.34
         for(const k of [-1,1]){
           box(oak,k*3,top/2,0,.19,top,.26)
           box(brass,k*3,top,0,.28,.26,.31,.785)
           box(dark,k*3,.165,0,.39,.33,.68)
         }
         if(low){
           for(const y of [.32,.79]){
             box(oak,0,y,0,6,.145,.16)
             for(let j=-4;j<=4;j++)box(j%2?cream:red,j*.65,y,.009,.61,.151,.172)
           }
         }else{
           const door=o.kind==='lintel',bottom=2.415+1.52*retreat
           box(dark,0,4.15,0,6.26,.28,.35)
           for(let j=-4;j<=4;j++){
             const h=4.05-bottom+(door?0:.044*Math.sin(g.time*4+j))
             const x=j*.63
             box(door?(j%2?oak:dark):j%2?red:0x294676,x,bottom+h/2,0,.608,h,.127)
             box(brass,x,bottom+.053,.08,.609,.082,.052)
             if(h>.56)box(cream,x,bottom+.38,.08,.23,.23,.047,Math.PI/4)
           }
         }
       }
     }
   }
   for(const b of batches){
     b.visible=b.count>0;b.instanceMatrix.needsUpdate=true
     if(b.instanceColor)b.instanceColor.needsUpdate=true
   }
 }
}
