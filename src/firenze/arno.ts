import * as T from 'three'
import {paint} from './paint'

// A single, prepainted elevation follows the actual shop dimensions. The
// shader projects the reflected view ray onto it and ripples the hit point.
export function arno(scene:T.Scene,shops:{x:number,height:number,facade:number}[]){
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
 const material=new T.ShaderMaterial({
   uniforms:{clock:{value:0},bridge:{value:bridge}},
   vertexShader:`varying vec3 wp;
   void main(){
     wp=(modelMatrix*vec4(position,1.)).xyz;
     gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
   fragmentShader:`varying vec3 wp;
   uniform float clock;
   uniform sampler2D bridge;
   void main(){
     vec2 q=wp.xz;
     float t=clock*.72;
     float r1=sin(q.y*4.1+sin(q.x*1.6+t)*2.1+t);
     float r2=sin(q.y*7.9+q.x*1.54-t*1.2);
     float r3=sin(q.y*20.+q.x*2.6+sin(q.x*5.-t)+t*2.);
     float f=r1*.47+r2*.34+r3*.19;
     vec3 eye=wp-cameraPosition;
     float dist=length(eye);
     vec3 ray=reflect(eye,vec3(0.,1.,0.));
     vec3 col=mix(vec3(.015,.102,.107),vec3(.21,.426,.413),.45+f*.23);
     float fresnel=pow(1.-ray.y/dist,3.);
     col=mix(col,vec3(.51,.68,.776),.62*fresnel);
     float back=q.y < -368. ? -373.35 : -362.65;
     float k=(back-q.y)/min(-.001,ray.z);
     vec2 hit=vec2(q.x-8.5,0.)+ray.xy*k;
     hit+=vec2(r2*.56+f*.38,f*1.91+r3*.45)*smoothstep(0.,6.,abs(q.y-back));
     vec4 face=texture2D(bridge,hit/vec2(60.,16.));
     if(k>0. && hit.x>0. && hit.x<60. && hit.y<16.){
       col=mix(col,face.rgb*vec3(.84,.9,1.)+.017,face.a*(.78+.12*f));
     }
     float glint=exp(-pow(abs(q.x-20.+sin(q.y*.48)*3.)*.117,2.));
     col+=vec3(1.,.72,.38)*glint*(.125+smoothstep(.59,.92,f)*2.25);
     col*=.48+.52*smoothstep(3.,7.,abs(q.y+368.));
     col=mix(col,vec3(.578,.503,.412),smoothstep(39.,184.,dist));
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
   }`
 })
 const water=new T.Mesh(new T.PlaneGeometry(90,344),material)
 water.rotation.x=-Math.PI/2;water.position.set(44,-16.74,-299);scene.add(water)
 return (s:number,time:number)=>{
   water.visible=s>=24&&s<=445
   material.uniforms.clock.value=time
 }
}
