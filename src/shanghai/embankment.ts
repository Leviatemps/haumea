import {pudongNight} from './pudongNight'
import {harbour,fleet} from './vessels'
import * as T from 'three'
import {Parts,cube,glow,flat} from './geometry'
import {random} from './materials'
import {at} from './avenue'
import {along,finish} from './course'

// Render the far bank and its reflection in the same fixed frame. One water
// surface spans the bend, including the view beyond the finish.
export function embankment(scene:T.Scene,site:(s:number,x?:number)=>Parts,pool:T.Material,tree:T.Material,tick:{value:number}){
 const r=random(845)
 const origin=at(along(finish))
 const bank=site(finish-24).frame(origin.x,origin.z)
 const light=(c:number,x:number,y:number,z:number,w:number,h:number,d:number)=>bank.put(cube,glow,c,x,y,z,w,h,d)
 const pink=0xf15f92,pearl=0xfadaac
 pudongNight(bank,pool)
 // The twin observation spheres rise above the low riverfront warehouses.
 const x=13,z=54
 for(const side of [-1,0,1]){
   bank.rod(0x9b7992,x+side*1.98,4.52,z,.58,10,.58,0,0,side*.38)
   light(pearl,x+side*.58,14,z,.23,13,.23)
 }
 bank.rod(0xb78a9e,x,24,z,.34,13,.34)
 for(const [y,w] of [[8.9,6.34],[20.6,4.1],[25.7,1.31]]){
   bank.put(sphere,pearlGlass,0xffffff,x,y,z,w,w,w)
   for(let j=-3;j<=3;j++){
     const width=w*Math.sqrt(1-(j*.237)**2)+.09
     bank.put(ring,glow,j===0?pearl:j%2?pink:0xbe4682,x,y+j*w*.118,z,width,.089,width)
   }
   bank.put(flat,pool,pink,x,y,z-w*.52,w*1.63,w*1.63,1)
 }
 light(0xff3447,x,30.52,z,.27,.25,.27)
 // The road ends at the far promenade, well past the finish gate.
 for(let j=-4;j<=4;j++){
   bank.box(0x474059,j*1.56,.62,38,.22,1.27,.22)
   if(j%2===0)light(pearl,j*1.56,1.29,38,.22,.21,.22)
 }
 for(const y of [.36,.81,1.14])bank.box(0x9a8b7b,0,y,38,12.58,.069,.089)
 for(const k of [-1,1]){
   bank.box(0x392937,4.24*k,.41,34,2.44,.84,3.8)
   const height=k>0?6.75:7.44
   for(const a of [-.32,1.16])bank.put(flat,tree,0x939477,4.24*k,.78+height*.5,34,height*.65,height,1,0,a)
   for(const side of [-1,1])bank.put(flat,tree,0x62775b,4.24*k+.48*side,.94,33,1.44,1.69,1,0,.37*side)
   bank.put(flat,pool,0xe89c43,4.24*k,3.36,32.4,4.44,6.11,1)
 }
 const water=new T.MeshBasicMaterial()
 const waves=new T.DataTexture(Uint8Array.from({length:256*256},()=>r()*256),256,256,T.RedFormat)
 waves.wrapS=waves.wrapT=T.RepeatWrapping
 waves.generateMipmaps=true
 waves.minFilter=T.LinearMipmapLinearFilter;waves.magFilter=T.LinearFilter;waves.needsUpdate=true
 water.onBeforeCompile=shader=>{
   shader.uniforms.seconds=tick
   shader.uniforms.ripple={value:waves}
   shader.uniforms.craft={value:fleet.map(v=>new T.Vector4(v.x,v.z,Math.sin(v.heading),Math.cos(v.heading)))}
   shader.uniforms.hull={value:fleet.map(v=>new T.Vector3(v.length/2,v.beam/2,v.deck))}
   shader.uniforms.cabin={value:fleet.map(v=>new T.Color(v.light))}
   shader.uniforms.quay={value:new T.Vector2(origin.x,-origin.z)}
   shader.vertexShader='varying vec3 worldWater;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nworldWater=(instanceMatrix*vec4(position,1.)).xyz;')
   shader.fragmentShader='varying vec3 worldWater;uniform vec2 quay;uniform sampler2D ripple;uniform vec4 craft[3];uniform vec3 hull[3],cabin[3];uniform float seconds;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     vec2 q=(worldWater.xz-quay)*vec2(1.,-1.);
     vec2 eye=(cameraPosition.xz-quay)*vec2(1.,-1.);
     vec2 dir=normalize(q-eye);
     float t=seconds*.78;
     vec2 flow=vec2(q.x*.87+q.y*.49,q.y*.87-q.x*.49);
     float swell=texture2D(ripple,(flow+vec2(.71,-.25)*t)*vec2(.0013,.0036)).r-.5;
     float chop=texture2D(ripple,(q-vec2(.24,.37)*t)*vec2(.008,.015)).r-.5;
     float fine=texture2D(ripple,(flow+vec2(.12,.18)*t)*vec2(.028,.052)).r-.5;
     float w=swell*1.5+chop*3.7+fine*2.1;
     float dist=min((45.-eye.x)/max(.01,dir.x),(60.-eye.y)/max(.01,dir.y));
     vec2 farBank=eye+dist*dir;
     float strip=farBank.x+farBank.y+2.7*w;
     float crest=smoothstep(-.86,1.95,w);
     float beacon=abs(dot(vec2(-dir.y,dir.x),vec2(13.,54.)-eye)+w*1.9);
     vec3 windows=mix(vec3(.02,.26,.56),vec3(.76,.265,.045),.5+.5*cos(.3*strip));
     vec3 wash=windows*pow(.5+.5*sin(.56*strip),4.)+vec3(.83,.045,.24)*(1.-smoothstep(.6,4.1,beacon));
     vec3 river=vec3(.008,.018,.046)+vec3(.022,.048,.095)*crest+wash*(.08+crest*.71);
     // Project the reflected eye ray against each nearest hull side. Break
     // up the cabin lights at grazing angles and darken the waterline.
     float raySlope=(cameraPosition.y+.024)/max(1.,length(q-eye));
     for(int i=0;i<3;i++){
       vec2 delta=q-craft[i].xy,axis=craft[i].zw,normal=vec2(axis.y,-axis.x);
       vec2 offset=vec2(dot(delta,axis),dot(delta,normal));
       vec2 gap=abs(offset)-hull[i].xy;
       float contact=length(max(gap,vec2(0.)));
       if(contact>32.)continue;
       vec2 course=vec2(dot(dir,axis),dot(dir,normal));
       vec2 inv=1./(max(abs(course),vec2(.0001))*mix(vec2(-1.),vec2(1.),step(vec2(0.),course)));
       vec2 nearSide=-offset*inv-hull[i].xy*abs(inv);
       vec2 farSide=-offset*inv+hull[i].xy*abs(inv);
       float reach=max(nearSide.x,nearSide.y);
       float along=offset.x+reach*course.x+w*.49;
       float h=reach*raySlope+w*(.23+.055*abs(reach));
       float mask=smoothstep(-.4,.7,min(farSide.x,farSide.y)-reach+.23*w)*(1.-smoothstep(3.,5.4,h))*smoothstep(-.18,.1,reach);
       float cabinLight=smoothstep(hull[i].z-.3,hull[i].z+.95,h)*(.65+.35*cos(along*4.8));
       river=mix(river,vec3(.012,.019,.032)+cabin[i]*cabinLight*(.2+crest*1.18),mask*(1.-smoothstep(24.,32.,contact)));
       river*=.36+.64*smoothstep(.04,1.3,contact);
       river+=vec3(.13,.21,.25)*(1.-smoothstep(.0,.54,abs(contact-.39+w*.16)))*crest*smoothstep(-.1,.2,contact);
     }
     diffuseColor.rgb=river;
   `)
 }
 bank.put(flat,water,0xffffff,34,-.024,-20,100,202,1,-Math.PI/2)
 return harbour(scene,origin)
}
const pearlGlass=new T.MeshBasicMaterial()
pearlGlass.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 dome;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\ndome=position;')
 shader.fragmentShader='varying vec3 dome;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   float curve=clamp(.15+dome.x*.59+dome.y*.64,.0,.65);
   float seam=smoothstep(.86,1.,abs(sin(16.*atan(dome.x,dome.z))));
   diffuseColor.rgb=mix(vec3(.061,.007,.031),vec3(.86,.061,.17),curve)*(1.-seam*.58);
 `)
}
const sphere=new T.SphereGeometry(.5,32,18)
const ring=new T.CylinderGeometry(.5,.5,1,36)
