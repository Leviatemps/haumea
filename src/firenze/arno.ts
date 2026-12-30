import {sunward,horizon} from './daylight'
import * as T from 'three'
import {surfaceGLSL} from './current'
import {paint} from './paint'
import {center,split} from './course'

// Match the two-metre stations of the riverside masonry and floating dock.
// Interpolate their edges on the plane so the shadow follows the bend and
// the channel between the two paths stays in shade.
export function riverBed(quay:boolean){
 const geo=quay?new T.PlaneGeometry(112,620,1,310):new T.PlaneGeometry(90,344)
 const pos=geo.attributes.position,bank=new T.BufferAttribute(new Float32Array(pos.count*2),2)
 for(let i=0;i<pos.count;i++){
   const s=1750+pos.getY(i)
   const far=quay?center(s,1)+(split(s)===1?3.5:3.55):8.5
   const near=quay&&split(s)===1?center(s,-1)+3.5:far
   bank.setXY(i,near,far)
 }
 geo.setAttribute('shore',bank)
 return geo
}

// A single, prepainted elevation follows the actual shop dimensions. The
// shader projects the reflected view ray onto it and ripples the hit point.
export function arno(scene:T.Scene,shops:{x:number,height:number,facade:number}[],bankHeights:number[],flow:T.Texture){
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
   p.fillStyle='#67452d';p.fillRect(0,0,500,3.3)
   p.fillStyle='#3b443b';p.fillRect(0,0,500,.68)
   p.fillStyle='#ead4b0';p.fillRect(0,3.12,500,.3)
   bankHeights.forEach((top,i)=>{
     const h=top+12.7
     if((i+90)%3===0){p.fillStyle='#987253';p.fillRect(i*10+4.3,0,1.4,3.4)}
     p.fillStyle=['#ce955c','#efc790','#da9867','#f4e3bc'][i%4]
     p.fillRect(i*10,3.35,10,h-3.35)
     p.fillStyle='#984229';p.fillRect(i*10,h,10,.89)
     p.fillStyle='#3d3c31'
     for(let j=0;j<3;j++)for(let y=h-2.6;y>3.32;y-=3.5)p.fillRect(i*10+1+j*3,y,1.66,1.76)
   })
 })
 bank.wrapS=bank.wrapT=T.ClampToEdgeWrapping
 const material=new T.ShaderMaterial({
   uniforms:{flow:{value:flow},sunward:{value:sunward},haze:{value:new T.Color(horizon)},clock:{value:0},bridge:{value:bridge},bank:{value:bank}},
   vertexShader:`varying vec3 wp;
   attribute vec2 shore;
   varying vec2 edge;
   void main(){
     edge=shore;
     wp=(modelMatrix*vec4(position,1.)).xyz;
     gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
   fragmentShader:`varying vec3 wp;
   varying vec2 edge;
   ${surfaceGLSL}
   uniform vec3 sunward,haze;
   uniform sampler2D bridge,bank;
   void main(){
     vec2 q=wp.xz;
     vec3 eye=wp-cameraPosition;
     float dist=length(eye);
     vec3 v=eye/dist;
     vec3 current=surface(q);
     bool quay=q.y < -1350.;
     float wall=quay?40.5-q.x:q.x-8.5;
     float bankLight=smoothstep(.15,6.8,wall);
     float sunlit=smoothstep(-1.6,3.8,q.x-edge.y+.18*current.z);
     float masonry=min(q.x-edge.x,wall);
     float under=quay?1.:smoothstep(3.9,9.5,abs(q.y+368.));
     vec2 slopes=current.xy*(.63+.37*bankLight);
     vec3 normal=normalize(vec3(slopes.x,1.,slopes.y));
     vec3 ray=reflect(v,normal);
     float grazing=1.-clamp(-dot(v,normal),0.,1.);
     float fresnel=.026+.974*pow(grazing,5.);
     float halo=pow(max(0.,dot(normalize(v.xz),normalize(sunward.xz))),11.);
     vec3 sky=mix(vec3(.29,.50,.61),vec3(.99,.706,.411),halo*.63);
     // A green-grey body under the reflected sky, warmer over silty shallows.
     float streak=texture2D(flow,q*vec2(.013,.006)-vec2(.0,.002)*clock).b;
     vec3 body=mix(vec3(.021,.101,.098),vec3(.09,.225,.182),streak);
     body=mix(vec3(.043,.082,.054),body,.37+.63*bankLight);
     body*=.88+.23*current.z;
     vec3 reflection=sky;
     float mask=0.;
     // Ray intersections with the actual facing elevations. Mip selection
     // depends on distance, not the difference between adjacent wave normals.
     float lod=clamp(log2(max(1.,dist*.072)),0.,4.);
     if(quay){
       float along=wall/max(.001,ray.x);
       vec2 uv=vec2((-q.y-ray.z*along-1500.)/500.,ray.y*along/16.);
       vec4 tint=textureLod(bank,uv,lod*.5);
       float visible=step(0.,along)*step(.001,ray.x)*step(0.,uv.y)*step(uv.y,1.)*step(0.,uv.x)*step(uv.x,1.);
       mask=tint.a*visible*(1.-smoothstep(48.,148.,along));
       reflection=mix(sky,tint.rgb*vec3(.91,.93,.96)+vec3(.028,.052,.065),mask);
     }else{
       float front=q.y < -368. ? -373.35 : -362.65;
       float k=(front-q.y)/min(-.001,ray.z);
       vec2 hit=vec2(q.x-8.5,0.)+ray.xy*k;
       vec4 face=textureLod(bridge,hit/vec2(60.,16.),lod);
       mask=step(0.,k)*step(0.,hit.x)*step(hit.x,60.)*step(0.,hit.y)*step(hit.y,16.)*face.a;
       reflection=mix(sky,face.rgb*vec3(1.,.94,.87)+vec3(.025,.037,.04),mask);
     }
     // Diffuse reflected stone and the timber underside close to the runner.
     reflection=mix(vec3(.135,.145,.116),reflection,.29+.71*sunlit);
     float gloss=.13+.78*fresnel;
     vec3 col=mix(body,reflection,gloss);
     // The broader sunset sheen survives at a distance. Isolated sparkles
     // break up close to the camera and fade behind piers and banks.
     float alignment=max(0.,dot(ray,sunward));
     float width=max(length(dFdx(q)),length(dFdy(q)));
     float glints=pow(alignment,1250.)*(1.-smoothstep(.085,.65,width));
     float shine=pow(alignment,77.)*.16+glints*(1.55+current.z*.72);
     col+=vec3(1.,.735,.41)*shine*(1.-mask*.96)*bankLight;
     float shoreLight=smoothstep(-.25,2.1,masonry+.09*current.z);
     col*=(.59+.41*shoreLight)*(.42+.58*under)*(.61+.39*sunlit);
     float lap=abs(masonry-.31-.085*sin(clock*1.08+q.y*2.7)-current.z*.28);
     col+=vec3(.113,.14,.118)*(1.-smoothstep(.0,.21,lap))*smoothstep(-.22,.44,current.z);
     col=mix(col,haze,smoothstep(26.,169.,dist));
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
   }`
 })
 const water=new T.Mesh(riverBed(false),material)
 water.rotation.x=-Math.PI/2;water.position.set(44,-16.74,-299);scene.add(water)
 const quay=new T.Mesh(riverBed(true),material)
 quay.rotation.x=-Math.PI/2;quay.position.set(17,-12.7,-1750);scene.add(quay)
 return (s:number,time:number)=>{
   quay.visible=s>=1280&&s<2070
   water.visible=s>=24&&s<=445
   material.uniforms.clock.value=time
 }
}
