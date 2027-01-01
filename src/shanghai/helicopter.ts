import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {Parts,cube,flat,glow} from './geometry'
import {paint} from './materials'

// Cross sections of the fuselage in metres, nose along local -Z.
// Each station gives the width, keel and crown of the pressure shell.
const stations=[
 [-6.83,.04,1.96,2.14],[-6.58,.152,1.88,2.21],[-5.9,.184,1.82,2.22],
 [-3,.355,1.28,2.16],[-2.45,.49,1.011,2.13],[-2.08,.72,.759,2.16],
 [-1.76,.91,.573,2.207],[-1.42,1.015,.49,2.239],[-.72,1.072,.45,2.26],
 [.72,1.072,.45,2.26],[1.16,1.039,.475,2.23],[1.56,.98,.511,2.163],
 [1.946,.91,.567,2.062],[2.25,.81,.643,1.936],[2.54,.65,.737,1.746],
 [2.77,.432,.829,1.526],[2.893,.22,.961,1.341],[2.93,0,1.102,1.193]
]
const blue=0x143348,trim=0x112230,pearl=0xf1f0e7,red=0xe84a22,steel=0x899aa3
function skin(p:Parts,shell:T.Material,glass:T.Material){
 // Horizontal bands follow the taper, including the swept lower cheatline.
 const handles=[[0,0],[.51,.026],[.784,.094],[.92,.17],[.962,.224],[.985,.26],[1,.318],[1,.4],[.995,.68],[.974,.802],[.91,.891],[.753,.96],[.41,.992],[0,1]]
 const vs:number[]=[],colors:number[]=[],faces:number[]=[],windows:number[]=[],c=new T.Color()
 const point=(i:number,j:number,k:number)=>{
   const [z,w,b,h]=stations[i], [u,v]=handles[j]
   const sweep=Math.max(0,Math.min(1,(-z-.82)/2.6))*.225
   return [k*w*u,b+(h-b)*(v+sweep*Math.sin(Math.PI*v)),-z]
 }
 for(const k of [-1,1])for(let i=0;i<stations.length-1;i++)for(let j=0;j<handles.length-1;j++){
   if(i===8&&j>=3&&j<11&&k<0)continue
   const cockpit=i>=9&&i<16&&j>=(i>12?6:7)&&j<(i>=12?13:11)
   const cabin=(i===7||i===8)&&j>=7&&j<11
   const pane=cockpit||cabin
   const col=pane?0x143140:j<3?blue:j===4||j===5?red:j===6&&i<9?blue:pearl
   const index=vs.length/3,tri=pane?windows:faces
   for(const [a,b] of [[i,j],[i+1,j],[i+1,j+1],[i,j+1]]){
     vs.push(...point(a,b,k));colors.push(...c.setHex(col).toArray())
   }
   for(const a of k>0?[0,1,2,0,2,3]:[0,2,1,0,3,2])tri.push(index+a)
 }
 for(const [idx,mat] of [[faces,shell],[windows,glass]] as const){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(vs,3))
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   geo.setIndex(idx);geo.computeVertexNormals()
   // Blend adjacent normals without bleeding paint between separate panels.
   const normals=geo.attributes.normal,n=new T.Vector3(),avg=new Map<string,T.Vector3>()
   const keys=vs.filter((_,i)=>!(i%3)).map((_,i)=>vs.slice(i*3,i*3+3).join('/'))
   for(const [i,key] of keys.entries()){
     if(!avg.has(key))avg.set(key,new T.Vector3())
     avg.get(key)!.add(n.fromBufferAttribute(normals,i))
   }
   for(const [i,key] of keys.entries()){
     n.copy(avg.get(key)!).normalize();normals.setXYZ(i,n.x,n.y,n.z)
   }
   p.put(geo,mat,0xffffff,0,0,0,1,1,1)
 }
 // Windscreen centre post, side pillars and window seals follow the curvature.
 function seam(i:number,j:number,k:number,di:number,dj:number,r:number){
   const [x,y,z]=point(i,j,k),[u,v,w]=point(i+di,j+dj,k)
   const d=new T.Vector3(u-x,v-y,w-z),geo=new T.CylinderGeometry(r,r,d.length()+.017,7)
   geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()))
   geo.translate((x+u)/2,(y+v)/2,(z+w)/2)
   ribs.push(geo)
 }
 const ribs:T.BufferGeometry[]=[]
 for(const k of [-1,1]){
   for(const i of [7,8,9,12,16])for(let j=i===16?6:7;j<(i>=12?13:11);j++)seam(i,j,k,0,1,i===12?.042:.031)
   for(let i=7;i<16;i++)if(i!==8||k===1){
     seam(i,i>=13?6:7,k,1,0,.019)
     if(i<12)seam(i,11,k,1,0,.022)
   }
 }
 for(let i=12;i<16;i++)seam(i,13,1,1,0,.043)
 const vertices:number[]=[]
 for(const geo of ribs){
   const pos=geo.attributes.position
   for(const index of geo.index!.array)vertices.push(pos.getX(index),pos.getY(index),pos.getZ(index))
   geo.dispose()
 }
 const frame=new T.BufferGeometry()
 frame.setAttribute('position',new T.Float32BufferAttribute(vertices,3));frame.computeVertexNormals()
 frame.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(vertices.length).fill(1),3))
 p.put(frame,shell,trim,0,0,0,1,1,1)
}

function finish(sky:T.Texture,glass:boolean){
 const m=new T.MeshPhongMaterial({shininess:glass?112:57,specular:glass?0xcad3ec:0x858585,vertexColors:true,side:T.DoubleSide})
 m.userData.bodywork=true
 m.customProgramCacheKey=()=>glass?'sh-flight-window':'sh-flight-paint'
 m.onBeforeCompile=shader=>{
   shader.uniforms.skyline={value:sky}
   shader.fragmentShader='uniform sampler2D skyline;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
     vec2 uvSky=vec2(atan(ray.x,-ray.z)*.2193+.689,.41+ray.y*.57);
     vec3 city=texture2D(skyline,uvSky,${glass?'1.05':'2.8'}).rgb;
     city=mix(vec3(.032,.067,.088),city,smoothstep(-.43,.04,ray.y));
     float fres=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
     outgoingLight=mix(outgoingLight,city,${glass?'.31+.44*fres':'.081+.29*fres'});
     #include <opaque_fragment>
   `)
 }
 return m
}

// Integrate a short swept arc behind each blade to keep the rotor legible
// even when the frame rate is close to a multiple of the blade pass rate.
function swept(radius:number,fast:boolean){
 const t=paint(512,512,c=>{
   c.translate(256,256)
   for(let i=0;i<4;i++){
     c.rotate(Math.PI/2)
     for(let j=0;j<39;j++){
       c.rotate(.024)
       c.fillStyle='rgba(16,32,49,'+(.071*(1-j/40))+')';c.fillRect(22,-6,222,12)
       c.fillStyle='rgba(255,175,50,'+(.095*(1-j/40))+')';c.fillRect(241,-6,13,12)
     }
     c.rotate(-.024*39)
   }
 })
 const m=new T.MeshBasicMaterial({map:t,transparent:true,side:T.DoubleSide,depthWrite:false,opacity:fast?.82:.68})
 const mesh=new T.Mesh(new T.PlaneGeometry(radius*2,radius*2),m)
 if(fast)mesh.rotation.y=Math.PI/2
 else mesh.rotation.x=-Math.PI/2
 return mesh
}
export function helicopter(sky:T.Texture){
 const hull=new T.Group(),body=new T.Group(),rotor=new T.Group(),tail=new T.Group(),door=new T.Group()
 hull.add(body);body.add(rotor,tail,door)
 const p=new Parts(body),r=new Parts(rotor),back=new Parts(tail),panel=new Parts(door),gear=new Parts(hull)
 const shell=finish(sky,false),glass=finish(sky,true)
 skin(p,shell,glass)
 const paintwork=new T.MeshPhongMaterial({shininess:58,specular:0x8e979c})
 paintwork.userData.bodywork=true
 const round=new RoundedBoxGeometry(1,1,1,3,.18)
 round.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(round.attributes.position.count*3).fill(1),3))
 const box=(c:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0)=>
   p.put(round,paintwork,c,x,y,z,w,h,d,rx)
 // Engine doghouse, intakes, exhausts and service covers.
 box(pearl,0,2.158,-.22,1.77,.328,3.09)
 box(blue,0,2.316,-.54,1.45,.49,2.5)
 box(red,0,2.38,-.568,1.37,.402,2.398)
 for(const k of [-1,1]){
   p.rod(trim,k*.398,2.368,-1.827,.388,.54,.388,Math.PI/2)
   p.rod(steel,k*.398,2.368,-2.085,.414,.075,.414,Math.PI/2)
   p.rod(0x0b141a,k*.398,2.368,-2.124,.352,.032,.352,Math.PI/2)
   box(trim,k*.688,2.392,-.81,.055,.237,.997)
   for(let j=0;j<10;j++)p.box(steel,k*.722,2.395,-1.24+j*.097,.022,.206,.023,.24)
   box(trim,k*.698,2.408,.304,.106,.207,.408)
   for(let j=0;j<4;j++)p.box(steel,k*.755,2.407,.17+j*.087,.018,.149,.024,.33)
   // Port and starboard lights, inspection dots and landing beams.
   p.put(cube,glow,k===1?0x41ffe1:0xff3120,k*1.044,1.992,.769,.087,.072,.15)
   p.put(cube,glow,0xffebad,k*.253,1.03,2.862,.16,.069,.086)
   box(trim,k*1.054,1.119,1.055,.052,.044,.176)
   for(let j=0;j<8;j++)p.box(steel,k*1.03,.984,.785+j*.061,.024,.018,.018)
   gear.rod(trim,k*1.016,.098,0,.144,4.114,.144,Math.PI/2)
   gear.rod(trim,k*1.016,.166,2.186,.144,.364,.144,1.156)
   for(const j of [-1,1]){
     gear.rod(steel,k*.811,.388,j*1.137,.128,.81,.128,0,0,k*.642)
     gear.box(trim,k*1.016,.133,j*1.137,.179,.124,.227)
     gear.box(0x888d90,k*1.016,.046,j*1.137,.16,.041,.32)
   }
 }
 // Recessed cabin. The sliding door clears the outer sill and its rails.
 box(0x141f28,.41,1.366,0,.64,1.651,1.59)
 box(0x39464d,-.58,.634,0,1,.136,1.53)
 box(trim,-.684,2.11,0,.812,.239,1.57)
 for(const k of [-1,1]){
   box(trim,-.49,1.36,k*.735,1.072,1.36,.097)
   box(steel,-1.032,1.382,k*.726,.073,1.383,.084)
   p.rod(0xf8a228,-1.103,1.36,k*.642,.047,.829,.047)
   box(blue,-.176,1.104,k*.354,.34,.197,.565)
   box(0x4c6071,-.068,1.425,k*.354,.148,.728,.512)
   box(trim,-1.04,1.39+k*.671,-.762,.08,.063,2.963)
   gear.box(steel,-1.096,.245,k*.465,.09,.221,.095)
 }
 gear.box(steel,-1.176,.355,0,.465,.067,1.254)
 for(let j=-4;j<=4;j++)gear.box(trim,-1.176,.393,j*.124,.412,.012,.075)
 panel.put(round,paintwork,pearl,-1.079,1.382,0,.097,1.365,1.481)
 panel.put(round,paintwork,trim,-1.133,1.622,0,.037,.826,1.277)
 panel.put(round,glass,0x123148,-1.16,1.622,0,.031,.74,1.188)
 panel.box(red,-1.137,.888,0,.028,.105,1.459)
 panel.box(blue,-1.137,.995,0,.027,.109,1.46)
 panel.box(trim,-1.162,1.116,.507,.064,.043,.202)
 const badge=new T.MeshBasicMaterial({map:paint(512,96,c=>{
   c.fillStyle='#edeee7';c.fillRect(0,0,512,96);c.fillStyle='#0a2840';c.font='bold 70px sans-serif';c.fillText('沪   SH–032',18,72)
 })})
 panel.put(flat,badge,0xffffff,-1.142,1.122,-.132,.858,.16,1,0,-Math.PI/2)
 // Vertical stabilizer, tailplane, beacon and gearbox.
 box(red,0,2.455,-6.454,.174,1.97,.731,.367)
 box(blue,0,3.345,-6.799,.197,.161,.738)
 box(blue,0,1.906,-5.39,2.69,.105,.555)
 for(const k of [-1,1]){
   box(red,k*1.321,1.96,-5.39,.083,.32,.54)
   p.box(pearl,k*.094,2.985,-6.661,.022,.105,.721,.367)
 }
 const beacon=new T.Mesh(new T.SphereGeometry(.089,10,7),new T.MeshBasicMaterial({color:0xff5634}))
 beacon.position.set(0,3.458,6.82);body.add(beacon)
 p.rod(trim,0,2.477,-6.47,.208,.653,.208,0,0,Math.PI/2)
 tail.position.set(-.35,2.477,6.47)
 rotor.position.y=3.038
 rotor.add(swept(5.43,false));tail.add(swept(.822,true))
 p.rod(steel,0,2.778,0,.167,.552,.167)
 p.rod(trim,0,2.624,0,.477,.22,.477)
 r.rod(trim,0,0,0,.641,.163,.641)
 r.rod(steel,0,.091,0,.397,.108,.397)
 const blades=new T.MeshBasicMaterial({transparent:true,opacity:.32,depthWrite:false})
 for(let i=0;i<4;i++){
   const a=i*Math.PI/2
   back.put(cube,blades,trim,0,.408*Math.cos(a),-.408*Math.sin(a),.039,.793,.094,a)
   for(const [z,d,c] of [[.512,.737,steel],[3.036,4.39,trim],[5.315,.17,0xffb426]]){
     r.put(cube,z<1?glow:blades,c,z*Math.sin(a),.018,z*Math.cos(a),.226,.044,d,0,-a)
   }
   p.rod(steel,.146*Math.sin(a),2.823,.146*Math.cos(a),.035,.379,.035)
 }
 return {hull,body,rotor,tail,door,beacon}
}
