import * as T from 'three'
import {castX,castZ} from './daylight'
import {center,laneWidth,makeRoute} from './course'

// Cheap diffuse shading for the mobile profile, where the depth pass is
// normally disabled. Project real prop footprints onto a 24 x 640 m strip.
// One filtered sample covers all paved, tiled and timber running surfaces.
export function pavement(){
 const canvas=document.createElement('canvas')
 canvas.width=192;canvas.height=4096
 const p=canvas.getContext('2d')!
 p.fillStyle='white';p.fillRect(0,0,192,4096)
 p.setTransform(8,0,0,6.4,96,102.4)
 function project(x:number,s:number,w:number,d:number,lo:number,hi:number,tone=88){
   const dx=castX,ds=-castZ
   const l=x-w/2,r=x+w/2,a=s-d/2,b=s+d/2
   p.fillStyle='rgb('+tone+','+tone+','+tone+')'
   p.beginPath()
   p.moveTo(l+dx*hi,a+ds*hi);p.lineTo(r+dx*hi,a+ds*hi)
   p.lineTo(r+dx*lo,a+ds*lo);p.lineTo(r+dx*lo,b+ds*lo)
   p.lineTo(l+dx*lo,b+ds*lo);p.lineTo(l+dx*hi,b+ds*hi)
   p.closePath();p.fill()
 }
 // The drum and the flanking chapels cast across the cathedral square.
 project(15.7,84,17.4,17.4,0,13,99)
 project(8.66,75.5,5.9,5.9,0,5.6)
 for(const o of makeRoute()){
   const x=center(o.s,o.branch)
   if(o.kind==='crate')project(x,o.s,6.1,.88,0,.89)
   if(o.kind==='chimney')project(x+laneWidth*o.lane,o.s,1,1,0,2.1)
   if(o.kind==='linen')project(x,o.s,6.12,.1,1.2,3.2,115)
 }
 const map=new T.CanvasTexture(canvas)
 map.flipY=false
 map.generateMipmaps=true
 function receive(mat:T.MeshLambertMaterial){
   mat.onBeforeCompile=shader=>{
     shader.uniforms.streetShade={value:map}
     shader.vertexShader='varying vec2 streetUV;\n'+shader.vertexShader.replace('#include <project_vertex>',`
       #include <project_vertex>
       vec4 wp=modelMatrix*instanceMatrix*vec4(transformed,1.);
       streetUV=vec2((wp.x+12.)/24.,(16.-wp.z)/640.);
     `)
     shader.fragmentShader='varying vec2 streetUV; uniform sampler2D streetShade;\n'+shader.fragmentShader.replace('#include <lights_fragment_end>',`
       #include <lights_fragment_end>
       float shade=texture2D(streetShade,streetUV).r;
       reflectedLight.directDiffuse*=shade*shade;
     `)
   }
 }
 function finish(){
   // Copy through a small blur once. Mipmaps handle the distant penumbra.
   p.resetTransform()
   p.filter='blur(1.25px)'
   p.drawImage(canvas,0,0)
   map.needsUpdate=true
 }
 return {project,receive,finish}
}
