import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {Parts,cube,flat,glow,shadowMaterial} from './geometry'
import {along,height,type Run} from './course'
import {aircraft,bund,duration,ease,passenger,river} from './transfer'
import {settings} from '../config'
import {paint} from './materials'

// The cabin and skids share the same local datum on the two pads.
export function airlift(scene:T.Scene){
 const hull=new T.Group(),rotor=new T.Group(),tail=new T.Group(),door=new T.Group()
 scene.add(hull)
 hull.add(rotor,tail,door)
 const p=new Parts(hull),r=new Parts(rotor),back=new Parts(tail),panel=new Parts(door)
 const pearl=0xf5f2e7,red=0xe74721,trim=0x152739,steel=0x84949f
 const bubble=new T.SphereGeometry(.5,32,18)
 // End the nose and rear skin at the doorposts, leaving the central aisle open.
 const nose=bubble.clone(),aft=bubble.clone()
 const noseXYZ=nose.attributes.position,tailXYZ=aft.attributes.position
 for(let i=0;i<noseXYZ.count;i++){
   noseXYZ.setZ(i,Math.min(.24,noseXYZ.getZ(i)))
   tailXYZ.setZ(i,Math.max(-.212,tailXYZ.getZ(i)))
 }
 const round=new RoundedBoxGeometry(1,1,1,2,.146)
 const shell=new T.MeshPhongMaterial({shininess:63,specular:0x858585})
 const glazing=new T.MeshPhongMaterial({shininess:98,specular:0xb1ceeb})
 const box=(c:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0)=>
   p.put(round,shell,c,x,y,z,w,h,d,rx)
 // Centre cabin with a recessed passenger bay on the port side.
 box(trim,.471,1.33,0,1.16,1.65,2.1)
 box(pearl,0,.699,0,2.09,.486,3.54)
 box(pearl,0,2.135,-.12,2.11,.396,3.51)
 box(red,0,2.38,-.568,1.59,.48,2.49)
 p.put(aft,shell,pearl,0,1.35,-1.23,2.048,1.79,2.47)
 p.put(nose,shell,pearl,0,1.182,1.39,2.073,1.357,2.94)
 p.put(nose,glazing,0x214759,0,1.524,1.39,2.029,1.338,2.88)
 p.put(nose,shell,red,0,1.53,1.403,.105,1.352,2.895)
 for(const k of [-1,1]){
   box(red,k*.981,1.462,.831,.096,1.36,.138)
   box(pearl,k*.947,1.39,-.91,.121,1.42,.372)
   box(red,k*.984,.779,-.033,.125,.117,2.84)
   box(trim,k*.991,1.488,-1.14,.083,.724,.421)
   p.rod(trim,k*.51,2.426,-1.74,.407,.54,.407,Math.PI/2)
   p.rod(steel,k*.51,2.426,-1.999,.43,.075,.43,Math.PI/2)
   p.rod(trim,k*.51,2.426,-2.04,.354,.032,.354,Math.PI/2)
   p.rod(trim,k*1.019,.091,0,.139,4.104,.139,Math.PI/2)
   p.rod(trim,k*1.019,.159,2.179,.139,.349,.139,1.11)
   for(const j of [-1,1])p.rod(steel,k*.806,.397,j*1.171,.119,.756,.119,0,0,k*.642)
   p.put(cube,glow,k===1?0x41ffe1:0xff3120,k*1.067,2.072,.79,.087,.072,.15)
 }
 box(steel,-1.086,.364,0,.484,.063,1.42)
 box(trim,-.136,1.455,0,.057,1.24,1.348)
 box(steel,-.412,1.197,0,.23,.145,1.11)
 box(steel,-.895,.868,0,.3,.069,1.337)
 for(const k of [-1,1])p.rod(pearl,-1.035,1.47,k*.691,.042,1.061,.042)
 panel.put(round,shell,pearl,-1.062,1.417,0,.117,1.373,1.453)
 panel.put(round,glazing,0x1e4354,-1.123,1.582,0,.034,.811,1.244)
 panel.box(red,-1.123,.9,0,.022,.134,1.434)
 panel.box(trim,-1.148,1.095,.498,.054,.047,.234)
 // Cockpit glazing ribs, service hatches and handrail.
 for(const k of [-1,1]){
   p.rod(pearl,k*.852,1.606,2.02,.067,1.019,.067,.656,0,k*.23)
   p.rod(trim,k*.91,1.345,1.661,.055,1.153,.055,1.48)
   p.box(trim,k*.786,2.405,-.78,.057,.261,1.07)
   for(let j=0;j<8;j++)p.box(steel,k*.82,2.41,-1.21+j*.125,.034,.216,.041,.19)
   p.put(cube,glow,0xffdda2,k*.424,1.105,2.707,.239,.074,.071)
 }
 const badge=new T.MeshBasicMaterial({map:paint(512,96,c=>{
   c.fillStyle='#edeee7';c.fillRect(0,0,512,96);c.fillStyle='#0a2840';c.font='bold 70px sans-serif';c.fillText('沪   SH–032',18,72)
 })})
 panel.put(flat,badge,0xffffff,-1.132,1.073,-.147,.862,.161,1,0,-Math.PI/2)
 // Tapered tail boom, vertical fin and stabilizer.
 const boom=new T.CylinderGeometry(.132,.519,5.33,16)
 p.put(boom,shell,pearl,0,1.689,-4.04,1,1,1,1.414)
 box(red,0,2.45,-6.46,.159,1.863,.72,.36)
 box(trim,0,3.298,-6.78,.197,.167,.738)
 box(red,0,1.906,-5.39,2.69,.105,.555)
 p.put(cube,glow,0xff4633,0,3.416,-6.78,.11,.08,.173)
 p.rod(trim,0,2.477,-6.47,.208,.653,.208,0,0,Math.PI/2)
 tail.position.set(-.35,2.477,6.47)
 for(let i=0;i<4;i++){
   const a=i*Math.PI/2
   back.box(trim,0,.386*Math.cos(a),-.386*Math.sin(a),.039,.763,.094,a)
   back.box(red,0,.734*Math.cos(a),-.734*Math.sin(a),.043,.089,.098,a)
 }
 p.rod(steel,0,2.774,0,.181,.537,.181)
 p.rod(trim,0,2.682,0,.509,.25,.509)
 rotor.position.y=3.038
 r.rod(trim,0,0,0,.746,.156,.746)
 for(let i=0;i<4;i++){
   const a=i*Math.PI/2
   for(const [z,d,c] of [[.512,.737,steel],[3.036,4.39,trim],[5.315,.17,0xffb426]])
     r.box(c,z*Math.sin(a),.018,z*Math.cos(a),.226,.044,d,0,-a)
 }
 const wash=new T.Mesh(new T.RingGeometry(.72,5.41,64),new T.MeshBasicMaterial({color:0x243447,transparent:true,opacity:.088,side:T.DoubleSide,depthWrite:false}))
 wash.rotation.x=Math.PI/2;wash.position.y=3.036;hull.add(wash)
 const shade=shadowMaterial(),shadow=new T.Mesh(flat,shade)
 shadow.rotation.x=-Math.PI/2;shadow.scale.set(5.2,8.4,1)
 scene.add(shadow)
 const dust=new T.InstancedMesh(cube,new T.MeshBasicMaterial({color:0xf5daba,transparent:true,opacity:.56}),57)
 dust.frustumCulled=false;scene.add(dust)
 const particle=new T.Object3D(),eye=new T.Vector3(),aim=new T.Vector3(),look=new T.Vector3()
 const z0=along(bund)
 return (g:Run,hero:T.Object3D,camera:T.PerspectiveCamera,haze:T.FogExp2)=>{
   const t=g.transfer,s=g.distance
   hero.visible=true
   hull.visible=shadow.visible=s>=bund-125&&s<bund+23
   dust.visible=false
   haze.density-=.0042*(ease(s,bund-94,bund-23)-ease(s,bund+3,bund+80))
   if(!hull.visible)return
   const f=aircraft(t),v=passenger(t),z=z0+f.forward
   hull.position.set(1.63,height+f.altitude,-z)
   hull.rotation.set(-f.pitch,0,f.bank)
   rotor.rotation.y=g.time*24
   tail.rotation.x=g.time*47
   door.position.z=f.door*1.55
   shadow.position.set(1.63,height+.073,-z)
   shade.opacity=.87*(1-ease(f.altitude,0,10))
   const breeze=(1-ease(f.altitude,0,9))*ease(s,bund-26,bund-10)*(1-ease(s,bund+3,bund+16))
   if(breeze>0&&settings.motion){
     dust.visible=true
     for(let i=0;i<dust.count;i++){
       const u=(i*.618+g.time*.88)%1,rad=.77+u*6.82
       particle.position.set(1.63+rad*Math.sin(i*37),height+.099+Math.sin(u*Math.PI)*(.16+.075*(i%9)),-z+rad*Math.cos(i*37))
       particle.scale.set(.088,.012,.046).multiplyScalar(breeze*Math.sin(Math.PI*u))
       particle.rotation.set(t*9+i,i+u*5,g.time*11)
       particle.updateMatrix();dust.setMatrixAt(i,particle.matrix)
     }
     dust.instanceMatrix.needsUpdate=true
   }
   if(!g.airborne)return
   hero.visible=!v.hidden
   hero.position.set(v.x,height+.051+v.step,-z0-v.z-(t>=15.62?river-8:0))
   hero.rotation.set(insideLean(t),-v.turn,0)
   const portrait=camera.aspect<.87,wide=ease(t,2.16,6.54)-ease(t,12.01,15.92)
   const weight=ease(t,0,1.42)-ease(t,16.62,duration)
   const orbit=settings.motion?Math.sin(f.progress*Math.PI*2):0
   const radius=portrait?17.2:10.4
   eye.set(-3.55-wide*(radius+orbit*3),height+f.altitude+1.69+wide*(portrait?6.6:4.08),
     -z+2.32-3.23*ease(t,11,15)+wide*(5.2+orbit*3.1))
   // Continuous approach to the port door alongside the landing pad.
   eye.x-=1.4*ease(t,15.92,17.42)
   aim.set(.66+wide,height+f.altitude+1.23+wide*.26,-z+wide*.89)
   camera.getWorldDirection(look).multiplyScalar(5).add(camera.position)
   camera.position.lerp(eye,weight)
   camera.lookAt(look.lerp(aim,weight))
   haze.density=.0038-.00039*wide
 }
}
function insideLean(t:number){return -.27*(ease(t,1.32,2.08)-ease(t,15.81,16.58))}
