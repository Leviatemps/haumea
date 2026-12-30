import * as T from 'three'
import {ease} from './course'

// Each instance carries its own clock and impulse. The depth pass follows
// the same displacement so the shadows never detach from the ropes or silk.
const fields={
 rope:`
   float x=position.x;
   float envelope=max(0.,1.-x*x/9.);
   float arrival=abs(x-pulse.w)*.023;
   float dt=max(0.,pulse.z-arrival);
   float rebound=sin(33.*dt)*exp(-6.3*dt);
   float flap=max(0.,.82+.015*x*x-position.y);
   float wind=pulse.x*3.1+x*1.72;
   body.y+=envelope*(pulse.y+.064*rebound);
   // Both ends stay wound around the drums. Lay the ribbons forward
   // along the tiles, following their slope across the three lanes.
   float loose=slack.x*(1.-smoothstep(2.42,2.99,abs(x)));
   body.y=mix(body.y,.055-slack.y*abs(x)/2.99+(position.y-.82-.015*x*x)*.09,loose);
   body.z-=loose*flap;
   body.z+=envelope*(.015*sin(wind)-.40*rebound)+flap*(.19*sin(wind-x*2.)-.08);
 `,
 flag:`
   float u=position.x;
   float freeEdge=clamp((2.94-position.y)*1.13,0.,1.);
   float a=3.5*pulse.x+4.8*u-2.2*freeEdge;
   float b=1.77*pulse.x+1.6*freeEdge;
   body.z+=freeEdge*(.102*sin(a)+.11*sin(b)+.083);
   body.x+=freeEdge*.04*cos(b);
   body.y+=freeEdge*(.034*sin(a)+.019*cos(b));
   slope.x=.49*freeEdge*cos(a);
   slope.y=-.19*sin(b);
 `,
 vat:`
   vec2 p=position.xz;
   float r=length(p);
   float t=pulse.x,dt=pulse.z;
   float k=exp(-3.9*dt)*sin(15.*dt);
   float wave=r*25.-t*3.;
   float crest=(p.y+.44*p.x*pulse.w)*.154*k;
   body.y+=crest+.009*sin(wave)+.011*sin(p.x*11.+t)*cos(p.y*8.-t*.72);
   slope.xz=.225*cos(wave)*p/max(r,.001)+vec2(.068*pulse.w,.154)*k;
   slope.x+=.121*cos(p.x*11.+t)*cos(p.y*8.-t*.72);
   slope.z-=.088*sin(p.x*11.+t)*sin(p.y*8.-t*.72);
 `
}
export function ripple(mesh:T.InstancedMesh,key:keyof typeof fields){
 const pulse=new T.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count*4),4)
 pulse.setUsage(T.DynamicDrawUsage)
 mesh.geometry.setAttribute('pulse',pulse)
 const material=(mesh.material as T.Material).clone()
 mesh.material=material
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
 mesh.customDepthMaterial=depth
 for(const m of [material,depth]){
   m.customProgramCacheKey=()=>key
   m.onBeforeCompile=shader=>{
     shader.vertexShader=(key==='rope'?'attribute vec2 slack;':'')+'attribute vec4 pulse;\n'+shader.vertexShader
       .replace('#include <uv_vertex>',`#include <uv_vertex>
         vec3 body=position;
         vec3 slope=vec3(0.);
         ${fields[key]}
       `)
       .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(normal-slope);')
       .replace('#include <begin_vertex>', 'vec3 transformed=body;')
   if(key==='flag'&&m===material)shader.vertexShader=shader.vertexShader.replace(
     '#include <color_vertex>',
     `#include <color_vertex>
       if (color.b>.66) vColor.rgb*=mix(vec3(.43,.025,.042),vec3(.023,.089,.29),pulse.y);`)
   }
 }
 return pulse
}

// Tension is applied between the winches. The endpoints stay on the
// drums even when the centre is low and while the line recoils.
export function tension(seconds:number){
 const pull=ease(seconds,2.4,.78)
 return -.28*(1-pull)+.022*Math.sin(pull*3*Math.PI)*(1-pull)*pull
}

// Suspension motion is a function of wheel travel, not the frame rate.
export function jolts(distance:number,stop:number,age:number){
 const road=distance*5.7+stop*1.7
 const impact=Math.exp(-7*age)*Math.sin(22*age)
 const pitch=.014*Math.sin(road)+.01*Math.sin(2.42*road)+.05*impact
 const roll=.012*Math.sin(1.37*road)+.04*impact
 const lift=.009*Math.cos(road*1.18)+.011*Math.sin(1.97*road)+.033*impact
 return {pitch,roll,lift,kick:.017*Math.cos(road*1.93-.3)+.056*impact}
}
