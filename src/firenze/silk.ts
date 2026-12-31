import * as T from 'three'
import {swapGate,offset,finish,level,center,laneWidth,type Item,type LinenContact} from './course'
import {LinenPanel} from './linen'
import {paint,random} from './paint'

// One woven atlas. The same bolts of cloth appear on the houses, on the
// slide gates and as small offcuts on the laundry lines.
function brocade(){
 return paint(1024,1152,p=>{
   const gilt='#ffc975',ivory='#ffedc5'
   for(let i=0;i<12;i++){
     p.save();p.translate(i%4*256,Math.floor(i/4)*384)
     const base=['#fff2cd','#921932','#16404b','#b86a15','#892232','#255963','#fff6da','#e5a041','#f2e3bf','#d3c4a6','#a2b3b0','#d3ac93'][i]
     const thread=i===0?'#ab1831':i===6?'#a5563a':gilt
     p.fillStyle=base;p.fillRect(0,0,256,384)
     p.strokeStyle=thread
     if(i>=8){
       for(const edge of [10,367]){
         p.fillStyle=i%2?'#8b4d40':'#526973'
         p.fillRect(0,edge,256,3);p.fillRect(0,edge+6,256,1)
       }
       for(let j=0;j<384;j+=3){
         p.fillStyle='#77473514';p.fillRect(0,j,256,1)
       }
     }else for(const edge of [8,17,28]){
       p.lineWidth=edge===17?5:1.75
       if(i<6)p.strokeRect(edge,edge,256-2*edge,384-2*edge)
       else for(const y of [edge,384-edge]){p.beginPath();p.moveTo(0,y);p.lineTo(256,y);p.stroke()}
     }
     p.fillStyle=thread
     if(i<6){
       for(const y of [43,341])for(let x=43;x<=214;x+=17){
         p.save();p.translate(x,y);p.rotate(Math.PI/4);p.fillRect(-3,-3,6,6);p.restore()
       }
       for(const x of [38,218])for(let y=72;y<=314;y+=20){
         p.beginPath();p.arc(x,y,1.8,0,7);p.fill()
       }
       p.save();p.translate(128,192)
       p.globalAlpha=.13
       for(let j=0;j<12;j++){
         p.rotate(Math.PI/6)
         p.beginPath();p.ellipse(0,57,14,67,0,0,Math.PI*2);p.fill()
       }
       p.globalAlpha=1
       if(i<=1){
         // Mirrored petals and stamens of a Florentine red lily.
         p.scale(.9,1.1)
         for(const d of [-1,1]){
           p.save();p.scale(d,1)
           p.fill(new Path2D('M0 -104 Q35 -65 19 -38 Q6 -13 7 28 L0 74 Z M12 30 C16 -38 85 -56 88 1 C89 38 49 37 53 12 C39 11 30 18 27 33 Z M23 40 Q38 65 58 47 Q50 83 11 56 L0 93 V39 Z'))
           p.lineWidth=4;p.stroke(new Path2D('M11 8 Q14 -35 46 -54'))
           p.beginPath();p.arc(47,-55,6,0,7);p.fill();p.restore()
         }
         p.fillRect(-33,28,66,9)
       }else if(i<=3){
         for(let j=0;j<16;j++){
           p.rotate(Math.PI/8)
           p.fill(new Path2D('M-6 39 L0 71 L6 39 Z'))
         }
         p.beginPath();p.arc(0,0,33,0,7);p.fill()
         p.fillStyle=ivory;p.beginPath();p.arc(-8,-8,16,0,7);p.fill()
       }else{
         p.lineWidth=3
         for(let j=0;j<3;j++){
           p.save();p.translate(0,(j-1)*77);p.rotate(Math.PI/4)
           p.strokeRect(-24,-24,48,48);p.fillRect(-9,-9,18,18);p.restore()
         }
       }
       p.restore()
     }
     // Discolour the lower hem without changing the silhouette of a gate.
     const wear=random(35233+i*73)
     const wash=p.createLinearGradient(0,193,45,384)
     wash.addColorStop(0,'#e7c79600');wash.addColorStop(1,i<6?'#ebd3a921':'#af845637')
     p.fillStyle=wash;p.fillRect(0,0,256,384)
     for(let j=0;j<185;j++){
       p.fillStyle=j%3?'#ffe5ae28':'#642f191e'
       p.fillRect(wear()*255,383-87*wear()**3,.5+wear(),1+wear()*4)
     }
     for(let x=0;x<256;x++){
       const q=Math.cos(x*.113)+.42*Math.sin(x*.31)
       p.fillStyle=q>0?'#fff1c1':'#21091a';p.globalAlpha=Math.abs(q)*.095
       p.fillRect(x,0,1,384)
     }
     p.restore()
   }
 },13)
}

// Keep the anchor and cloth until even the farthest follow camera has passed.
export const fabricTrail=10

export type Cloth={
 x:number,y:number,s:number,w:number,h:number,pattern:number,
 side?:boolean,gate?:boolean,alternate?:boolean,pennant?:boolean,dye?:number,slope?:number
}
// The workshop bolts share the same weave, pinned edge and contact
// simulation as the laundry. The route only changes once per delivery.
const pigments=[0xaf3045,0x26597b,0x22817c,0xcf7731]
export function workshopLinen(route:Item[]){
 const pieces:Cloth[]=[]
 for(const o of route){
   if(o.kind!=='dyes')continue
   const x=center(o.s,o.branch),y=level(o.s,o.branch)
   for(let j=-1;j<=1;j++){
     if(j===o.lane)continue
     pieces.push({x:x+j*laneWidth,y:y+2.35,s:o.s,w:1.757,h:1.146,
       pattern:6,gate:true,dye:pigments[(o.s+j)&3]})
   }
 }
 return pieces
}
export function silk(scene:T.Scene,pieces:Cloth[],mobile:boolean,atlas:T.Texture=brocade()){
 const cols=mobile?11:15,rows=mobile?9:12
 const geo=new T.PlaneGeometry(1,1,cols-1,rows-1)
 geo.translate(0,-.5,0)
 const capacity=pieces.length+32
 const bolt=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
 geo.setAttribute('bolt',bolt)
 const material=new T.MeshLambertMaterial({side:T.DoubleSide,map:atlas})
 const clock={value:0},contact={value:new T.Vector4()}
 const centres={value:new T.Vector3(1e4,1e4,1e4)}
 const panels=Array.from({length:3},()=>new LinenPanel(cols,rows))
 const data=new Float32Array(cols*rows*4*2*panels.length)
 const grid=new T.DataTexture(data,cols,rows*2*panels.length,T.RGBAFormat,T.FloatType)
 grid.needsUpdate=true
 let active:LinenContact|undefined
 const nearby:Cloth[]=[]
 function simulate(hit:LinenContact|undefined,now:number,lap:number){
   if(!hit){contact.value.set(0,0,0,0);active=undefined;return}
   const age=Math.max(0,now-hit.time)
   if(hit===active&&age===contact.value.z)return
   if(hit!==active){
     nearby.length=0;centres.value.setScalar(1e4)
     for(const o of entries){
       if(!o.gate||o.s!==hit.s||Math.abs(o.x-hit.x)>o.w*.5+.56)continue
       if(o.alternate!==undefined&&o.alternate!==swapGate(o.s,lap))continue
       if(nearby.length===panels.length)break
       const i=nearby.length
       centres.value.setComponent(i,o.x)
       panels[i].reset(o,hit);nearby.push(o)
     }
     active=hit
   }
   contact.value.set(hit.s,hit.x,age,hit.speed)
   for(let i=0;i<nearby.length;i++){
     panels[i].advance(age)
     panels[i].write(nearby[i],data,i*8*cols*rows)
   }
   if(nearby.length)grid.needsUpdate=true
 }
 const deformation=`
   float u=uv.x, drop=1.-uv.y, phase=instanceMatrix[3].x*.68+instanceMatrix[3].z*.18;
   float breeze=windTime*1.95+phase-drop*2.7;
   float fold=16.*u+phase+.57*sin(breeze+u*3.);
   float force=bolt.y>.5?.092:.13;
   float swell=force*drop*(.64*sin(breeze+u*2.)+.36*sin(fold));
   float tangent=force*drop*(1.28*cos(breeze+u*2.)+5.76*cos(fold));
   vec3 cloth=position;
   cloth.x*=1.-bolt.z*drop;
   cloth.y+=cloth.x*bolt.w+.018*drop*sin(fold);
   cloth.z+=swell;
   vec3 clothNormal=vec3(-tangent,0.,1.);
   if(bolt.y>.5){
     cloth.y-=.033*sin(3.14159*u)/instanceMatrix[1].y;
     cloth.x+=.016*drop*sin(3.*u+breeze);
     if(abs(impact.x+instanceMatrix[3].z)<.1 && impact.w>0.){
       vec3 dist=abs(centres-instanceMatrix[3].x);
       int layer=dist.x<.01?0:dist.y<.01?1:dist.z<.01?2:-1;
       if(layer>=0){
         ivec2 ij=ivec2(round(vec2(u,drop)*vec2(${cols-1}.,${rows-1}.)));
         ij.y+=layer*${rows*2};
         cloth+=texelFetch(weft,ij,0).xyz;
         clothNormal+=texelFetch(weft,ij+ivec2(0,${rows}),0).xyz-vec3(0.,0.,1.);
       }
     }
   }
 `
 // Project the same billow into the depth pass on shadow-enabled devices.
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
 for(const mat of [material,depth])mat.onBeforeCompile=shader=>{
   shader.uniforms.windTime=clock;shader.uniforms.centres=centres;shader.uniforms.weft={value:grid};shader.uniforms.impact=contact
   shader.vertexShader='attribute vec4 bolt; uniform float windTime; uniform vec4 impact; uniform vec3 centres; uniform highp sampler2D weft;\n'+shader.vertexShader
    .replace('#include <uv_vertex>',`
      #include <uv_vertex>
      ${deformation}
      #ifdef USE_MAP
      vec2 tile=vec2(mod(bolt.x,4.),2.-floor(bolt.x/4.));
      vMapUv=(tile+.014+.972*uv)*vec2(.25,1./3.);
      #endif
    `)
    .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=clothNormal;')
    .replace('#include <begin_vertex>', 'vec3 transformed=cloth;')
 }
 const mesh=new T.InstancedMesh(geo,material,capacity)
 mesh.customDepthMaterial=depth
 mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
 const node=new T.Object3D()
 function prepare(o:Cloth){
   node.position.set(o.x,o.y,-o.s)
   node.rotation.y=o.side?Math.PI/2:0
   node.scale.set(o.w,o.h,1)
   node.updateMatrix()
   return {...o,matrix:node.matrix.clone(),color:new T.Color(o.dye??0xffffff)}
 }
 const entries=pieces.map(prepare)
 let current:Item[]|undefined
 let lower=Infinity,upper=-Infinity
 let previous=-1
 return (s:number,t:number,lap=0,hit?:LinenContact,now=t,route?:Item[])=>{
   if(route!==current){
     current=route;active=undefined;lower=Infinity
     entries.length=pieces.length
     if(route)for(const o of workshopLinen(route))entries.push(prepare(o))
   }
   if(previous!==lap){lower=Infinity;previous=lap}
   clock.value=t
   simulate(hit,now,lap)
   if(s>=lower&&s<upper)return
   lower=s<finish/2?-Infinity:finish/2;upper=s<finish/2?finish/2:Infinity
   let i=0
   for(const o of entries){
     if(o.gate&&route?.length===0)continue
     // Invalidate the cached range when the nearest copy changes.
     const boundary=o.s<finish/2?o.s+finish/2:o.s-finish/2
     if(s<boundary)upper=Math.min(upper,boundary)
     else lower=Math.max(lower,boundary)
     const shift=offset(o.s,s)
     const start=o.s+shift-110,end=o.s+shift+fabricTrail
     if(s<start){upper=Math.min(upper,start);continue}
     if(s>=end){lower=Math.max(lower,end);continue}
     lower=Math.max(lower,start);upper=Math.min(upper,end)
     if(o.gate&&o.alternate!==undefined&&o.alternate!==swapGate(o.s,lap+Math.sign(shift)))continue
     o.matrix.elements[14]=-o.s-shift
     mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,o.color)
     bolt.setXYZW(i++,o.pattern,Number(!!o.gate),Number(!!o.pennant),o.slope??0)
   }
   mesh.count=i
   mesh.visible=i>0;bolt.needsUpdate=mesh.instanceMatrix.needsUpdate=true
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
 }
}
