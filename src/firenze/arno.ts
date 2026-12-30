import {sunward,horizon} from './daylight'
import * as T from 'three'
import {paint} from './paint'

// A single, prepainted elevation follows the actual shop dimensions. The
// shader projects the reflected view ray onto it and ripples the hit point.
export function arno(scene:T.Scene,shops:{x:number,height:number,facade:number}[],bankHeights:number[]){
 const bridge=paint(1200,320,p=>{
   p.scale(20,-20);p.translate(-8.5,-16)
   p.fillStyle='#be9060';p.fillRect(8.5,0,60,5.75)
   for(let i=0;i<3;i++){
     p.save();p.globalCompositeOperation='destination-out'
     p.beginPath();p.ellipse(18.5+i*20,0,8.9,4.35,0,0,Math.PI*2);p.fill()
     p.restore()
   }
   for(const shop of shops){
     const x=shop.x-3.3,y=5.75
     p.fillStyle=['#eac99b','#d3905b','#ffddaa','#e2a76e'][shop.facade]
     p.fillRect(x,y,6.6,shop.height)
     p.fillStyle='#914432';p.fillRect(x,y+shop.height,6.6,.68)
     p.fillStyle='#33271a'
     for(let i=0;i<3;i++)for(let j=0;j<4;j++)p.fillRect(x+i*2.2+.65,y+j*shop.height/4+.2,1.01,shop.height*.152)
   }
 })
 bridge.wrapS=bridge.wrapT=T.ClampToEdgeWrapping
 // One elevation atlas for the entire opposite bank. The reflection
 // follows the camera without a second city render on phones.
 const bank=paint(1600,96,p=>{
   p.scale(3.2,-6);p.translate(0,-16)
   p.fillStyle='#77553b';p.fillRect(0,0,500,3.3)
   p.fillStyle='#ead4b0';p.fillRect(0,3.12,500,.3)
   bankHeights.forEach((top,i)=>{
     const h=top+12.7
     p.fillStyle=['#ce955c','#efc790','#da9867','#f4e3bc'][i%4]
     p.fillRect(i*10,3.35,10,h-3.35)
     p.fillStyle='#984229';p.fillRect(i*10,h,10,.89)
     p.fillStyle='#3d3c31'
     for(let j=0;j<3;j++)for(let y=h-2.6;y>3.32;y-=3.5)p.fillRect(i*10+1+j*3,y,1.66,1.76)
   })
 })
 bank.wrapS=bank.wrapT=T.ClampToEdgeWrapping
 const material=new T.ShaderMaterial({
   uniforms:{sunward:{value:sunward},haze:{value:new T.Color(horizon)},clock:{value:0},bridge:{value:bridge},bank:{value:bank}},
   vertexShader:`varying vec3 wp;
   void main(){
     wp=(modelMatrix*vec4(position,1.)).xyz;
     gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
   fragmentShader:`varying vec3 wp;
   uniform float clock;
   uniform vec3 sunward,haze;
   uniform sampler2D bridge,bank;
   void main(){
     vec2 q=wp.xz;
     float t=clock*.53;
     vec3 eye=wp-cameraPosition;
     float dist=length(eye);
     vec3 v=eye/dist;
     // Suppress sub-pixel waves in the distance to avoid flashing streaks.
     float footprint=max(length(dFdx(q)),length(dFdy(q)));
     float swell=sin(q.y*1.22+sin(q.x*.74+t)*1.6+t);
     float ripple=sin(q.y*4.15+q.x*.64+sin(q.x*1.83-t)*1.4-t*.85)*(1.-smoothstep(.2,1.1,footprint));
     float fine=sin(q.y*11.7-q.x*2.7+sin(q.x*4.+t)+t*1.36);
     float f=.52*swell+.32*ripple
             +.16*fine*(1.-smoothstep(.09,.45,footprint));
     vec3 normal=normalize(vec3(.021*ripple+.012*swell,1.,.069*f));
     vec3 ray=reflect(v,normal);
     float fresnel=pow(1.-clamp(-dot(v,normal),0.,1.),4.);
     float azimuth=dot(normalize(v.xz),normalize(sunward.xz));
     float halo=pow(max(0.,azimuth),14.);
     vec3 sky=mix(vec3(.30,.54,.67),vec3(1.,.68,.34),halo*.69);
     vec3 col=mix(vec3(.016,.098,.103),vec3(.065,.265,.255),.65+f*.23);
     col=mix(col,sky,.18+.72*fresnel);
     float back=q.y < -368. ? -373.35 : -362.65;
     float k=(back-q.y)/min(-.001,ray.z);
     vec2 hit=vec2(q.x-8.5,0.)+ray.xy*k;
     // Keep the arches attached at the waterline and broaden their
     // reflections with distance from the masonry.
     vec4 face=texture2D(bridge,hit/vec2(60.,16.));
     float mask=step(0.,k)*step(0.,hit.x)*step(hit.x,60.)*step(0.,hit.y)*step(hit.y,16.)*face.a;
     col=mix(col,face.rgb*vec3(.78,.89,1.)+vec3(.014,.042,.054),mask*(.67+.21*fresnel));
     if(q.y < -1350.){
       float along=(40.5-q.x)/max(.001,ray.x);
       vec2 uv=vec2((-q.y-ray.z*along-1500.)/500.,ray.y*along/16.);
       vec4 tint=texture2D(bank,uv);
       float visible=step(0.,along)*step(0.,uv.y)*step(uv.y,1.)*step(0.,uv.x)*step(uv.x,1.);
       mask=tint.a*visible*(1.-smoothstep(25.,130.,along));
       col=mix(col,tint.rgb*vec3(.62,.77,.83)+vec3(.008,.04,.055),.78*mask);
       col*=.55+.45*smoothstep(0.,5.,40.5-q.x);
     }
     float glint=max(0.,dot(ray,sunward));
     float band=pow(glint,48.)*.18+pow(glint,390.)*(.46+smoothstep(.05,.69,f));
     col+=vec3(1.,.68,.28)*band*(1.-mask*.9);
     col*=.37+.63*smoothstep(3.,8.,abs(q.y+368.));
     if(q.y > -1350.)col*=.66+.34*smoothstep(7.,13.,q.x);
     col=mix(col,haze,smoothstep(25.,178.,-eye.z));
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
   }`
 })
 const water=new T.Mesh(new T.PlaneGeometry(90,344),material)
 water.rotation.x=-Math.PI/2;water.position.set(44,-16.74,-299);scene.add(water)
 const quay=new T.Mesh(new T.PlaneGeometry(112,620),material)
 quay.rotation.x=-Math.PI/2;quay.position.set(17,-12.7,-1750);scene.add(quay)
 return (s:number,time:number)=>{
   quay.visible=s>=1280&&s<2070
   water.visible=s>=24&&s<=445
   material.uniforms.clock.value=time
 }
}
