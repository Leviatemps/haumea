import * as T from 'three'
import {castX,castZ} from './daylight'
import {random} from './paint'

// Cheap diffuse shading for the mobile profile, where the depth pass is
// normally disabled. Project real prop footprints onto two strips.
// The close roofs retain fine detail. A second band records broad
// shadows for the remaining districts using the same texture sample.
// One filtered sample covers all paved, tiled and timber running surfaces.
export function pavement(){
 const canvas=document.createElement('canvas')
 canvas.width=320;canvas.height=4096
 const p=canvas.getContext('2d')!
 p.fillStyle='white';p.fillRect(0,0,320,4096)

 function strip(s:number){
   p.save()
   p.beginPath()
   if(s>=600){
     p.rect(192,0,128,4096);p.clip()
     p.setTransform(2,0,0,.9,256,-495)
   }else{
     p.rect(0,0,192,4096);p.clip()
     p.setTransform(8,0,0,6.4,96,102.4)
   }
   p.globalCompositeOperation='darken'
 }
 function project(x:number,s:number,w:number,d:number,lo:number,hi:number,tone=88){
   strip(s)
   const dx=castX,ds=-castZ
   const l=x-w/2,r=x+w/2,a=s-d/2,b=s+d/2
   p.fillStyle='rgb('+tone+','+tone+','+tone+')'
   p.beginPath()
   p.moveTo(l+dx*hi,a+ds*hi);p.lineTo(r+dx*hi,a+ds*hi)
   p.lineTo(r+dx*lo,a+ds*lo);p.lineTo(r+dx*lo,b+ds*lo)
   p.lineTo(l+dx*lo,b+ds*lo);p.lineTo(l+dx*hi,b+ds*hi)
   p.closePath();p.fill();p.restore()
 }
 // The drum and the flanking chapels cast across the cathedral square.
 project(15.7,84,17.4,17.4,0,13,99)
 project(8.66,75.5,5.9,5.9,0,5.6)
 // Moving obstacles use their own contacts. Baking one fixed route would
 // leave a ghost shadow behind when the player starts another variant.
 function crown(x:number,s:number,base:number,height:number,pine:boolean){
   if(x< -3&&s<600||base+height<.1)return
   const rng=random(Math.floor(s*371+x*103))
   const radius=height*(pine?.102:.31)
   strip(s)
   for(let j=0;j<34;j++){
     const k=rng(),reach=radius*Math.sqrt(rng())*(pine?1-k*.63:1)
     const angle=6.283*rng()
     const h=base+height*(pine?.17+k*.77:.49+k*.39)
     if(h<0)continue
     const u=x+castX*h+reach*Math.sin(angle),v=s-castZ*h+reach*Math.cos(angle)
     const size=radius*(.21+.46*rng())
     p.fillStyle='rgba(78,78,78,'+(.18+.45*rng())+')'
     p.beginPath();p.ellipse(u,v,size*.72,size*1.21,.6,0,Math.PI*2);p.fill()
   }
   p.restore()
 }
 const map=new T.CanvasTexture(canvas)
 map.flipY=false
 map.generateMipmaps=true
 function receive(mat:T.MeshLambertMaterial){
   mat.onBeforeCompile=shader=>{
     shader.uniforms.streetShade={value:map}
     shader.vertexShader='varying vec2 streetUV;\n'+shader.vertexShader.replace('#include <project_vertex>',`
       #include <project_vertex>
       vec4 wp=instanceMatrix*vec4(transformed,1.);
       streetUV=vec2(wp.x,-wp.z);
     `)
     shader.fragmentShader='varying vec2 streetUV; uniform sampler2D streetShade;\n'+shader.fragmentShader.replace('#include <lights_fragment_end>',`
       #include <lights_fragment_end>
       vec2 tile=streetUV.y<600.
         ?vec2(clamp(96.+streetUV.x*8.,1.,191.)/320.,(16.+streetUV.y)/640.)
         :vec2(clamp(256.+streetUV.x*2.,193.,319.)/320.,(streetUV.y-550.)*.9/4096.);
       float shade=texture2D(streetShade,tile).r;
       reflectedLight.directDiffuse*=shade*shade;
       reflectedLight.indirectDiffuse*=mix(vec3(.87,.93,1.04),vec3(1.),shade);
     `)
   }
 }
 function finish(){
   // Copy through a small blur once. Mipmaps handle the distant penumbra.
   p.resetTransform()
   p.filter='blur(.77px)'
   p.drawImage(canvas,0,0)
   map.needsUpdate=true
 }
 return {project,crown,receive,finish}
}
