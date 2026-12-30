import * as T from 'three'
import {swapGate,offset,finish,type LinenContact} from './course'
import {paint} from './paint'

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
export function silk(scene:T.Scene,pieces:Cloth[],mobile:boolean,atlas:T.Texture=brocade()){
 const geo=new T.PlaneGeometry(1,1,mobile?10:16,mobile?6:9)
 geo.translate(0,-.5,0)
 const bolt=new T.InstancedBufferAttribute(new Float32Array(pieces.length*4),4)
 geo.setAttribute('bolt',bolt)
 const material=new T.MeshLambertMaterial({side:T.DoubleSide,map:atlas,transparent:true,forceSinglePass:true})
 const clock={value:0},station={value:0},contact={value:new T.Vector4()}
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
   float swing=0.;
   if(bolt.y>.5){
     cloth.y-=.03*sin(3.14159*u)*(1.-drop);
     cloth.x+=.016*drop*sin(3.*u+breeze);
     if(abs(impact.x+instanceMatrix[3].z)<.1 && impact.w>0.){
       // A local, damped pendulum. A wave reaches the shoulders first,
       // then spreads along the hem. All distances below are in metres.
       float w=instanceMatrix[0].x, h=instanceMatrix[1].y;
       float centre=instanceMatrix[3].x-impact.y;
       float dx=centre+position.x*w;
       float delay=.039*abs(dx)+.058*abs(drop-.72);
       float age=max(0.,impact.z-delay);
       float reach=1.-smoothstep(.20,1.53,abs(dx));
       float impulse=impact.w*reach*exp(-3.35*age);
       float wave=sin(age*6.6)*impulse;
       float flutter=sin(age*24.-abs(dx)*3.)*impulse*.043*smoothstep(0.,.065,age);
       swing=wave*(.63+.37*drop)+flutter;
       // Redirect the free end sideways when the runner brushes an edge.
       float side=clamp(centre*1.13,-.62,.62);
       float radius=h*drop;
       float arc=radius*sin(swing);
       cloth.z-=arc*sqrt(1.-side*side);
       cloth.x+=side*arc/w;
       cloth.y+=drop*(1.-cos(swing));
       tangent+=wave*dx*drop*1.6;
     }
   }
 `
 // Project the same billow into the depth pass on shadow-enabled devices.
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
 for(const mat of [material,depth])mat.onBeforeCompile=shader=>{
   shader.uniforms.windTime=clock;shader.uniforms.station=station;shader.uniforms.impact=contact
   shader.vertexShader='attribute vec4 bolt; uniform float windTime,station; uniform vec4 impact; varying float passed;\n'+shader.vertexShader
    .replace('#include <uv_vertex>',`
      #include <uv_vertex>
      ${deformation}
      #ifdef USE_MAP
      vec2 tile=vec2(mod(bolt.x,4.),2.-floor(bolt.x/4.));
      vMapUv=(tile+.014+.972*uv)*vec2(.25,1./3.);
      #endif
    `)
    .replace('#include <beginnormal_vertex>',`
      vec3 objectNormal=vec3(-tangent,-sin(swing),cos(swing));
    `)
    .replace('#include <begin_vertex>',`
      vec3 transformed=cloth;
      // Let a struck panel swing fully into view before the camera
      // reaches it. On a clean slide the sheet stays closed.
      float struck=abs(impact.x+instanceMatrix[3].z)<.1 && impact.w>0. ? 1. : 0.;
      passed=bolt.y*smoothstep(.38+1.62*struck,1.8+1.72*struck,station+instanceMatrix[3].z);
    `)
   if(mat===material){
     // Only soften cloth between the camera and the courier. Keep the
     // folds at the edges visible, without a screen-door dissolve.
     shader.fragmentShader='varying float passed;\n'+shader.fragmentShader
       .replace('#include <opaque_fragment>',`
         vec2 screen=vViewPosition.xy / max(.1,vViewPosition.z);
         float margin=smoothstep(.18,.55,length(screen*vec2(.98,1.25)));
         float visibility=mix(.085,1.,margin*smoothstep(.14,1.64,vViewPosition.z));
         diffuseColor.a*=mix(1.,visibility,passed);
         #include <opaque_fragment>
       `)
   }
 }
 const mesh=new T.InstancedMesh(geo,material,pieces.length)
 mesh.customDepthMaterial=depth
 mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
 const node=new T.Object3D()
 const entries=pieces.map(o=>{
   node.position.set(o.x,o.y,-o.s)
   node.rotation.y=o.side?Math.PI/2:0
   node.scale.set(o.w,o.h,1)
   node.updateMatrix()
   return {...o,matrix:node.matrix.clone(),color:new T.Color(o.dye??0xffffff)}
 })
 let lower=Infinity,upper=-Infinity
 let previous=-1
 return (s:number,t:number,lap=0,hit?:LinenContact,now=t)=>{
   if(previous!==lap){lower=Infinity;previous=lap}
   clock.value=t;station.value=s
   if(hit){
     const velocity=Math.min(1.48,hit.speed/8.9)
     contact.value.set(hit.s,hit.x,Math.max(0,now-hit.time)*velocity,2.02+.18*velocity+.11*Math.min(2,hit.lift))
   }else contact.value.set(0,0,0,0)
   if(s>=lower&&s<upper)return
   lower=s<finish/2?-Infinity:finish/2;upper=s<finish/2?finish/2:Infinity
   let i=0
   for(const o of entries){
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
