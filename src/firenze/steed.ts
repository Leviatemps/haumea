import * as T from 'three'
import {footprint} from './atelier'
import {surface} from './surfaces'
import {center,level,ease,laneWidth,type Dispatch} from './course'
import {gallop,relay,stride} from './ride'

const gold=0xf5c15a,leather=0x451e15,black=0x21161b,blue=0x253e74,ivory=0xffe6c6
const coats=[0x884023,0xb66030,0x513129,0xc1b39e,0x63302a]

// Local -Z is forward. Reuse the courier's actual skinned skeleton and
// restore its sampled pose before each mixer tick (including pause).
export function rider(root:T.Group){
 const bone=(name:string)=>root.getObjectByName(name)!
 const joints=['thigh','calf','foot','upperarm','lowerarm','hand']
 const local=new T.Quaternion()
 const limbs=[-1,1].map(side=>{
   const suffix=side<0?'_l':'_r'
   const chain=joints.concat('ball','middle_01').map(n=>bone(n+suffix))
   return {side,chain,rest:chain.map(()=>new T.Quaternion())}
 })
 const v=new T.Vector3(),a=new T.Vector3(),p=new T.Vector3(),q=new T.Quaternion(),parent=new T.Quaternion()
 let posed=false
 return {
   restore(){
     if(posed)for(const {chain,rest} of limbs)chain.forEach((b,j)=>b.quaternion.copy(rest[j]))
     posed=false
   },
   sit(amount:number,lean:number){
     if(!amount)return
     posed=true
     for(const {side:k,chain,rest} of limbs){
       chain.forEach((b,j)=>rest[j].copy(b.quaternion))
       const aim=(i:number,j:number,x:number,y:number,z:number)=>{
         const b=chain[i]
         b.getWorldPosition(p)
         chain[j].getWorldPosition(a).sub(p).normalize()
         v.set(x,y,z).applyQuaternion(root.quaternion).normalize()
         b.parent!.getWorldQuaternion(parent)
         q.setFromUnitVectors(a,v)
         local.copy(parent).invert().multiply(q).multiply(parent).multiply(rest[i])
         b.quaternion.slerp(local,amount)
       }
       aim(0,1,k*.295,-.22,-.235)
       aim(1,2,k*.018,-.41,.092)
       aim(2,6,k*.018,-.034,-.154)
       aim(3,4,k*.055,-.23,-.098+.08*lean)
       aim(4,5,-k*.063,.011-.08*lean,-.234)
       aim(5,7,-k*.021,-.08,-.075)
     }
   }
 }
}

export function steed(scene:T.Scene){
 const rig=new T.Group(),temp=new T.Object3D(),color=new T.Color()
 const dir=new T.Vector3(),up=new T.Vector3(0,1,0)
 const batches:T.InstancedMesh[]=[]
 scene.add(rig)
 const batch=(geo:T.BufferGeometry,capacity:number,mat:T.Material)=>{
   const b=new T.InstancedMesh(geo,mat,capacity)
   b.instanceMatrix.setUsage(T.DynamicDrawUsage);b.frustumCulled=false;b.receiveShadow=true
   batches.push(b);rig.add(b)
   return b
 }
 const material=new T.MeshStandardMaterial({roughness:.72})
 const fur=batch(new T.SphereGeometry(1,21,14),34,surface(0))
 const muscle=batch(new T.SphereGeometry(1,12,9),102,material)
 const rod=batch(new T.CylinderGeometry(.86,1,2,9),62,material)
 const shade=batch(footprint(),8,new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}))
 const rings=batch(new T.TorusGeometry(1,.123,6,16),8,material)
 function put(b:T.InstancedMesh,tint:number){
   temp.updateMatrix()
   b.setMatrixAt(b.count,temp.matrix);b.setColorAt(b.count++,color.setHex(tint))
 }
 function shape(b:T.InstancedMesh,c:number,x:number,y:number,z:number,w:number,h:number,l:number,rx=0,ry=0,rz=0){
   temp.position.set(x,y,z);temp.scale.set(w,h,l);temp.rotation.set(rx,ry,rz)
   put(b,c)
 }
 function bar(c:number,x:number,y:number,z:number,X:number,Y:number,Z:number,r:number){
   dir.set(X-x,Y-y,Z-z);temp.scale.set(r,dir.length()*.54,r)
   temp.position.set((x+X)/2,(y+Y)/2,(z+Z)/2)
   temp.quaternion.setFromUnitVectors(up,dir.normalize());put(rod,c)
 }
 return (g:Dispatch,heading:number,lean:number)=>{
   const s=g.s
   rig.visible=s>2556&&s<(g.mountAt?2920:2606)&&!g.promenade
   if(!rig.visible)return 0
   for(const b of batches)b.count=0
   const catchUp=1-ease(s,2520,2600),miss=g.mountAt?0:ease(s,2594,2606)
   const arriving=1-ease(s,2556,2576)
   const left=Math.max(0,s-relay.end)
   // Arrive from a neighbouring street, then fall behind as the runner
   // clears the scaffold. Off the foot route before its first open gap.
   const at=s+24*catchUp-miss*4-Math.max(0,left-6)*ease(left,5,16)*.85
   const lateral=g.riding?g.x:left?g.exitX+(11-g.exitX)*ease(left,0,16):
     laneWidth+8*arriving+miss*9
   const ground=level(at,g.branch),jump=g.horseJump
   const coat=coats[(g.variant+g.deliveries)%coats.length],mane=coat===0xc1b39e?0x65524b:0x26171a
   const phase=at/stride*Math.PI*2
   const bob=.067*Math.sin(phase-1.6)*(1-jump),lift=(g.riding?g.y:0)+bob
   rig.position.set(center(at,g.branch)+lateral,ground,-at)
   const yaw=-Math.atan((center(at+1,g.branch)-center(at-1,g.branch))*.5)
   rig.rotation.set(Math.atan((level(at+1,g.branch)-level(at-1,g.branch))*.5),g.riding?heading:yaw+.91*arriving-1.42*(miss+ease(left,0,14)),0,'YXZ')
   const pitch=(g.riding?.35*jump*Math.cos(g.jumpTime/.98*Math.PI):0)
   const h=1.255+lift
   shape(shade,0x311a0f,0,.026,0,.75,1,1.59)
   shape(fur,coat,0,h,-.025,.375,.431,.944,pitch)
   shape(fur,coat,0,h+.035-pitch*.59,.59,.412,.448,.502,pitch)
   shape(fur,coat,0,h+.012+pitch*.56,-.56,.37,.48,.443,pitch)
   // Sloped crest, poll, muzzle, forelock, brass snaffle and noseband.
   const nod=.067*Math.cos(phase)+.12*jump-.13*lean
   const poll=h+.945+nod+pitch*.53,fore=-1.071-.079*Math.sin(phase)
   shape(fur,coat,0,h+.465+pitch*.53,-.759,.249,.692,.333,-.42)
   for(let j=0;j<11;j++){
     const u=j/10
     shape(muscle,mane,.036*Math.sin(j+phase),h+.32+u*.779+pitch*.55+nod*u,-.395-u*.438,.089,.215,.119,-.48)
   }
   shape(fur,coat,0,poll,fore,.205,.317,.32,-.24)
   shape(fur,coat,0,poll-.192,fore-.281,.169,.188,.397,-.71)
   shape(muscle,0x453132,0,poll-.39,fore-.499,.169,.143,.178)
   shape(muscle,ivory,0,poll-.038,fore-.322,.049,.081,.243,-.81)
   shape(muscle,leather,0,poll-.305,fore-.389,.197,.191,.043,-.72)
   // Quilted saddle cloth, girth, cantle, stirrups and paired reins.
   shape(muscle,blue,0,h+.125,.076,.412,.369,.566,pitch)
   shape(muscle,leather,0,h+.438,.069,.338,.112,.43,pitch)
   shape(muscle,leather,0,h+.488,.386,.283,.147,.088,pitch)
   for(const k of [-1,1]){
     shape(fur,coat,k*.126,poll+.302,fore+.097,.067,.182,.066,.15,0,-k*.22)
     shape(muscle,mane,k*.128,poll+.316,fore+.05,.044,.116,.037,.15,0,-k*.22)
     shape(muscle,black,k*.183,poll+.048,fore-.105,.042,.044,.047)
     shape(muscle,ivory,k*.217,poll+.06,fore-.117,.009,.009,.009)
     shape(muscle,black,k*.119,poll-.38,fore-.602,.041,.039,.045)
     bar(leather,k*.184,poll+.182,fore+.07,k*.174,poll-.36,fore-.41,.026)
     shape(rings,gold,k*.187,poll-.351,fore-.403,.048,.048,.048,0,Math.PI/2)
     bar(leather,k*.183,poll-.354,fore-.41,k*.244,h+.68,-.767,.014)
     bar(leather,k*.244,h+.68,-.767,k*.192,h+.87-.21*lean,-.415-.2*lean,.015)
     shape(muscle,blue,k*.346,h+.058,.104,.081,.37,.428,pitch)
     bar(gold,k*.417,h-.156,-.179,k*.417,h-.158,.365,.019)
     bar(leather,k*.393,h+.255,-.083,k*.434,h-.17,-.109,.038)
     shape(rings,gold,k*.439,h-.184,-.109,.122,.143,.122,0,Math.PI/2)
     shape(muscle,gold,k*.429,h+.073,.227,.017,.089,.054)
     for(const front of [false,true]){
       const f=front?1:-1,id=(front?2:0)+(k===1?1:0)
       const foot=gallop(at,id,jump),x=k*.219,base=-f*.609
       const hoof=base-foot.advance,ankle=.148+foot.height+(g.riding?g.y:0)
       const joint=base-.41*foot.advance-f*(.124+foot.height*.53)
       const knee=.556+lift+.44*foot.height
       const hip=h-.134+pitch*f*.54
       shape(fur,coat,x,hip+.013,base,.183,.384,.232,.21*foot.advance)
       bar(coat,x,hip,base,x,knee,joint,.117)
       shape(muscle,coat,x,knee,joint,.099,.111,.1)
       bar(coat,x,knee,joint,x,ankle,hoof,.067)
       shape(muscle,k===1?ivory:mane,x,ankle+.061,hoof,.08,.096,.082)
       shape(muscle,black,x,ankle-.061,hoof-.031,.104,.087,.131,.2*foot.height)
       if(foot.stance)shape(shade,0x261807,x,.022,hoof,.208,1,.265)
     }
   }
   for(let j=0;j<12;j++){
     const a=j/11,w=.083+.041*Math.sin(a*Math.PI)
     shape(muscle,mane,.144*a*Math.sin(phase-j*.32),h+.194-.913*a-pitch*.57,1.006+.45*a+.093*Math.sin(phase-a*3),w,.223,w*1.12,-.38)
   }
   for(const b of batches){
     b.instanceMatrix.needsUpdate=true
     if(b.instanceColor)b.instanceColor.needsUpdate=true
   }
   return .953+bob
 }
}
