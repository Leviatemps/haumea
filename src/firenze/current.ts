import * as T from 'three'
import {random} from './paint'

// A seamless height field built once. Integer wave numbers make the slopes
// match across both seams. Filter them with mipmaps before shading distant
// highlights, rather than evaluating dozens of short waves per pixel.
export function currentMap(){
 const n=128,r=random(896),h=new Float32Array(n*n)
 const line=new Float32Array(n)
 for(let j=0;j<37;j++){
   const k=3+r()*11,angle=2*Math.PI*r(),a=Math.round(k*Math.cos(angle)),b=Math.round(k*Math.sin(angle))
   const shift=r()*n
   for(let i=0;i<n;i++)line[i]=Math.sin((i+shift)*2*Math.PI/n)/k
   for(let y=0;y<n;y++)for(let x=0;x<n;x++)h[y*n+x]+=line[(x*a+y*b)&(n-1)]
 }
 const texels=new Uint8ClampedArray(n*n*4)
 for(let i=0;i<h.length;i++){
   const x=i%n,y=i-x
   texels[4*i]=128+128*(h[y+(x+1)%n]-h[y+(x+n-1)%n])
   texels[4*i+1]=128+128*(h[(i+n)%h.length]-h[(i+h.length-n)%h.length])
   texels[4*i+2]=128+52*h[i]
   texels[4*i+3]=255
 }
 const tex=new T.DataTexture(new Uint8Array(texels.buffer),n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
 tex.needsUpdate=true
 return tex
}

// Use the same field on the river and the small patches around each boat.
// Positive Z is downstream. Two slower oblique currents modulate the fine chop.
export const surfaceGLSL=`
 uniform sampler2D flow;
 uniform float clock;
 vec3 surface(vec2 q){
   vec2 drift=q-vec2(.033,.32)*clock;
   vec3 swell=texture2D(flow,drift*vec2(.040,.059)).xyz*2.-1.;
   vec2 side=mat2(.8,.6,-.6,.8)*(q+vec2(.12,-.137)*clock);
   vec3 eddy=texture2D(flow,side*vec2(.095,.154)+.027*swell.xy).xyz*2.-1.;
   vec3 chop=texture2D(flow,(q+vec2(-.076,-.216)*clock)*vec2(.223,.445)+.04*eddy.xy).xyz*2.-1.;
   vec2 slope=swell.xy*vec2(.032,.052)+mat2(.8,-.6,.6,.8)*(eddy.xy*vec2(.032,.049));
   slope+=chop.xy*vec2(.032,.049)*(.96+.41*swell.z);
   vec2 capillary=texture2D(flow,drift*vec2(.42,.91)+.027*chop.xy).xy*2.-1.;
   slope+=capillary*vec2(.012,.024)*(.81+.45*eddy.z);
   return vec3(slope,.61*swell.z+.39*eddy.z);
 }
`

// Long ripples travel down the Arno. Use the same amplitudes, wave
// vectors and clock for displacement, the tangent plane and flotation.
const waves=[
 [.017,.17,.48,.89],
 [.011,-.49,.62,1.21],
 [.008,.72,.68,1.44]
]
export function waterHeight(x:number,z:number,t:number){
 let h=0
 for(let i=0;i<waves.length;i++){
   const w=waves[i]
   h+=w[0]*Math.sin(w[1]*x+w[2]*z-w[3]*t)
 }
 return h
}
export const wavesGLSL=`
 vec3 riverWave(vec2 q,float t){
   vec3 field=vec3(0.);
   ${waves.map(([a,x,z,f])=>`{
     vec2 k=vec2(${x},${z});
     float phase=dot(k,q)-${f}*t;
     field+=${a}*vec3(-k*cos(phase),sin(phase));
   }`).join('\n')}
   return field;
 }
`
