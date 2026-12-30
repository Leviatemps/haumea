import {sunward,horizon} from './daylight'
import * as T from 'three'
import {surfaceGLSL,wavesGLSL} from './current'
import {paint} from './paint'
import {center,split} from './course'

// Match the two-metre stations of the riverside masonry and floating dock.
// Interpolate their edges on the plane so the shadow follows the bend and
// the channel between the two paths stays in shade.
export function riverBed(quay:boolean){
 const geo=quay?new T.PlaneGeometry(112,620,56,310):new T.PlaneGeometry(90,344,60,220)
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
export function arno(scene:T.Scene,shops:{x:number,height:number,facade:number}[],waterfront:{top:number,facade:number}[],atlas:HTMLCanvasElement,flow:T.Texture,mirror:T.IUniform){
 // Reuse the plaster, windows and shutters from the very same façades.
 function plaster(p:CanvasRenderingContext2D,id:number,x:number,top:number,w:number,h:number){
   p.save();p.translate(x,top);p.scale(1,-1)
   p.drawImage(atlas,(id%2)*512,(id>>1)*768,512,768,0,0,w,h)
   p.restore()
 }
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
     plaster(p,shop.facade,x,y+shop.height,6.6,shop.height)
     p.fillStyle='#914432';p.fillRect(x,y+shop.height,6.6,.68)
     p.fillStyle='#553921'
     p.fillRect(x,y,6.6,.25)
     for(const dx of [1.32,5.32])p.fillRect(x+dx,4.23,.27,1.62)
   }
 })
 bridge.wrapS=bridge.wrapT=T.ClampToEdgeWrapping
 // One elevation atlas for the entire opposite bank. The reflection
 // follows the camera without a second city render on phones.
 const bank=paint(1600,96,p=>{
   p.scale(3.2,-6);p.translate(0,-16)
   waterfront.forEach(({top,facade},i)=>{
     const h=top+12.7
     plaster(p,facade,i*10,h,10,Math.min(17,top+21))
     p.fillStyle='#984229';p.fillRect(i*10,h,10,.89)
   })
   p.fillStyle='#67452d';p.fillRect(0,0,500,3.3)
   p.fillStyle='#3b443b';p.fillRect(0,0,500,.68)
   p.fillStyle='#ead4b0';p.fillRect(0,3.12,500,.3)
   waterfront.forEach((_,i)=>{
     if((i+90)%3===0){p.fillStyle='#987253';p.fillRect(i*10+4.3,0,1.4,3.4)}
     if((i+90)%9===1){
       p.fillStyle='#364426';p.beginPath();p.ellipse(i*10+5,6.65,.78,3.58,0,0,Math.PI*2);p.fill()
     }
   })
 })
 bank.wrapS=bank.wrapT=T.ClampToEdgeWrapping
 const material=new T.ShaderMaterial({
   uniforms:{mirror,flow:{value:flow},sunward:{value:sunward},haze:{value:new T.Color(horizon)},clock:{value:0},bridge:{value:bridge},bank:{value:bank}},
   vertexShader:`varying vec3 wp;
   uniform float clock;
   ${wavesGLSL}
   varying vec4 projected;
   varying vec2 swell;
   attribute vec2 shore;
   varying vec2 edge;
   void main(){
     edge=shore;
     wp=(modelMatrix*vec4(position,1.)).xyz;
     vec3 field=riverWave(wp.xz,clock);
     wp.y+=field.z;
     swell=field.xy;
     projected=projectionMatrix*viewMatrix*vec4(wp,1.);
     gl_Position=projected;
   }`,
   fragmentShader:`varying vec3 wp;
   varying vec2 edge;
   ${surfaceGLSL}
   uniform vec3 sunward,haze;
   uniform sampler2D bridge,bank,mirror;
   varying vec4 projected;
   varying vec2 swell;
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
     // Ripples fan out around the stone cutwaters and lap against the quays.
     vec2 pier=vec2(mod(q.x+1.5,20.)-10.,max(0.,abs(q.y+368.)-5.3));
     float radius=length(pier);
     float lee=quay?0.:(1.-smoothstep(1.2,8.,radius))*step(q.x,56.);
     float ripple=cos(5.8*radius-clock*2.7+current.z*.9)*lee;
     vec2 slopes=swell+current.xy*(.64+.43*bankLight);
     slopes+=.026*ripple*vec2(pier.x,sign(q.y+368.)*pier.y)/max(radius,.1);
     slopes.x+=.014*sin(masonry*5.-clock*1.67+q.y*.63+current.z)*(1.-smoothstep(.0,3.,abs(masonry)));
     vec3 normal=normalize(vec3(slopes.x,1.,slopes.y));
     vec3 ray=reflect(v,normal);
     float grazing=1.-clamp(-dot(v,normal),0.,1.);
     float fresnel=.026+.974*pow(grazing,5.);
     float halo=pow(max(0.,dot(normalize(v.xz),normalize(sunward.xz))),11.);
     vec3 sky=mix(vec3(.32,.54,.69),vec3(1.,.736,.451),halo*.74);
     // A green-grey body under the reflected sky, warmer over silty shallows.
     float streak=texture2D(flow,q*vec2(.013,.006)-vec2(.0,.002)*clock).b;
     vec3 body=mix(vec3(.013,.072,.089),vec3(.088,.232,.186),streak);
     body+=vec3(.017,.014,.006)*(1.-bankLight)*smoothstep(-.13,.31,current.z);
     body=mix(vec3(.043,.082,.054),body,.37+.63*bankLight);
     body*=.88+.23*current.z;
     vec3 reflection=sky;
     float mask=0.;
     // Ray intersections with the actual facing elevations. Mip selection
     // depends on distance, not the difference between adjacent wave normals.
     float lod=clamp(log2(max(1.,dist*.072)),0.,4.);
     if(quay){
       float along=wall/max(.001,ray.x);
       // Homes are set back 3.5 metres behind the coping.
       float behind=along+smoothstep(3.12,3.44,ray.y*along)*3.5/max(.001,ray.x);
       vec2 uv=vec2((-q.y-ray.z*behind-1500.)/500.,ray.y*behind/16.);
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
     // Only boats are rendered into this small planar reflection. Short
     // waves displace their projection more strongly at grazing angles.
     vec2 uv=projected.xy/projected.w*.5+.5;
     vec2 warp=slopes*vec2(.082,.16+.14*grazing);
     vec4 silhouette=texture2D(mirror,uv+warp);
     silhouette=mix(silhouette,texture2D(mirror,uv+warp*.74),.31);
     float cover=silhouette.a*smoothstep(.0,.026,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
     float gloss=.115+.81*fresnel;
     vec3 col=mix(body,reflection,gloss);
     vec3 reflected=silhouette.rgb/max(.001,silhouette.a);
     col=mix(col,reflected*vec3(.72,.74,.72)+body*.22,cover*(.40+.44*fresnel));
     // The broader sunset sheen survives at a distance. Isolated sparkles
     // break up close to the camera and fade behind piers and banks.
     float alignment=max(0.,dot(ray,sunward));
     float width=max(length(dFdx(q)),length(dFdy(q)));
     float glints=pow(alignment,1460.)*(1.-smoothstep(.085,.65,width));
     float glitter=pow(alignment,235.)*smoothstep(.19,.62,current.z)*.76;
     float shine=pow(alignment,77.)*.095+glitter+glints*(1.7+current.z*.85);
     col+=vec3(1.,.735,.41)*shine*(1.-mask*.96)*bankLight*(1.-cover*.94);
     // Fine wind streaks catch light between the reflected façades.
     float glimmer=smoothstep(.15,.55,current.z)*(.19+.81*halo);
     col+=vec3(.098,.071,.047)*glimmer*(1.-cover)*bankLight;
     float shoreLight=smoothstep(-.25,2.1,masonry+.09*current.z);
     col*=(.59+.41*shoreLight)*(.42+.58*under)*(.61+.39*sunlit);
     float lap=abs(masonry-.31-.085*sin(clock*1.08+q.y*2.7)-current.z*.28);
     col+=vec3(.113,.14,.118)*(1.-smoothstep(.0,.21,lap))*smoothstep(-.22,.44,current.z);
     col*=1.-.39*lee*(1.-smoothstep(.9,3.8,radius));
     col+=vec3(.27,.29,.26)*max(0.,ripple-.57)*smoothstep(-.1,.3,current.z);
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
