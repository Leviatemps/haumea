import * as T from 'three'
import {wardrobe} from './encounters'

// Pack four thread patterns into one repeatable, mipmapped swatch. Values
// are linear masks, tinted after instancing so all dyers share the cloth.
export function brocade(){
 const size=128,data=new Uint8Array(size*size*4)
 for(let row=0;row<size;row++)for(let col=0;col<size;col++){
   const x=col/size-.5,y=row/size-.5
   const warp=.86+.06*Math.sin((row*3+col)*Math.PI*.5)+.055*Math.cos(col*Math.PI)
   const leaf=(cx:number,cy:number,rx:number,ry:number)=>{
     const r=Math.hypot((Math.abs(x)-cx)/rx,(y-cy)/ry)
     return Math.max(0,1-Math.abs(r-.68)*2.8)
   }
   const vine=Math.abs(x)-(.308+.108*Math.cos(2*Math.PI*y))
   const petals=Math.max(leaf(.12,.03,.085,.174),leaf(.056,-.12,.071,.11),leaf(0,.162,.085,.18))
   const diamond=Math.abs(Math.abs(x)+Math.abs(y)-.5)
   const line=(d:number,w:number)=>Math.max(0,1-Math.abs(d)/w)
   const i=(row*size+col)*4
   data[i]=255*warp
   data[i+1]=255*Math.max(line(vine,.024),petals,line(Math.abs(y)-.427,.024)*line(x,.101))
   data[i+2]=255*Math.max(line(diamond,.033),.48*line(diamond-.07,.023),line(Math.hypot(x,y)-.111,.036))
   data[i+3]=255*Math.max(line(x,.053),line(Math.abs(x)-.098,.013),.7*line(Math.abs(x)-.38,.026))
 }
 const tex=new T.DataTexture(data,size,size)
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.needsUpdate=true
 return tex
}

export function dressFor(i:number,nearby:number[],companionOf?:ReturnType<typeof wardrobe>){
 const style=wardrobe(i)
 // Avoid lines of identical colours at neighbouring counters. The original
 // identity still determines sleeve, headwear, accessories and proportions.
 while(nearby.includes(style.tone))style.tone=(style.tone+5)%13
 nearby.push(style.tone)
 if(nearby.length>5)nearby.shift()
 if(companionOf){
   // A walking pair is seen as one silhouette, often before any individual
   // pattern is visible. Separate matching cap and outer garment families.
   if((style.hat>>1)===(companionOf.hat>>1))style.hat=(style.hat+3)%8
   if((style.coat>>1)===(companionOf.coat>>1))style.coat=(style.coat+4)%8
   if(style.sleeve===companionOf.sleeve)style.sleeve=(style.sleeve+3)%8
 }
 const h=Math.imul(i^0x738a,0x3371b283)>>>0
 return {...style,grain:(h>>>5)%4,cutLength:((h>>>11)%13-6)*.014,
   hatTilt:((h>>>17)%13-6)*.028,detail:(h>>>22)%8,locks:(h>>>26)%6}
}

// The knee displacements, hem depth and billow change per person.
// All of the cuts share a material and a single program on mobile.
export function tailor(batches:T.InstancedMesh[]){
 const tex=brocade()
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 for(const batch of batches){
   const geo=batch.geometry
   const position=geo.attributes.position
   if(!geo.hasAttribute('color'))geo.setAttribute('color',new T.BufferAttribute(new Float32Array(position.count*3).fill(1),3))
   const panel=new T.BufferAttribute(new Float32Array(position.count*2),2)
   for(let j=0;j<position.count;j++){
     const x=position.getX(j),z=position.getZ(j),y=position.getY(j)
     panel.setXY(j,geo.attributes.uv?geo.attributes.uv.getX(j):x*4.4+z*2.7,y*4.3)
   }
   geo.setAttribute('panel',panel)
   geo.setAttribute('cut',new T.InstancedBufferAttribute(new Float32Array(batch.instanceMatrix.count*4),4).setUsage(T.DynamicDrawUsage))
   geo.setAttribute('strideZ',new T.InstancedBufferAttribute(new Float32Array(batch.instanceMatrix.count*2),2).setUsage(T.DynamicDrawUsage))
   batch.material=material
 }
 material.onBeforeCompile=shader=>{
   const shared='varying vec3 vThread;\n'
   shader.uniforms.swatch={value:tex}
   shader.vertexShader=shared+'attribute vec2 panel; attribute vec4 cut; attribute vec2 strideZ;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float hem=1.-smoothstep(.20,1.0,position.y);
     float leading=mix(strideZ.x,strideZ.y,smoothstep(-.075,.075,position.x));
     float forward=smoothstep(-.01,.12,position.z);
     float knee=mix(min(leading,0.),max(leading,0.),forward);
     transformed.z+=knee*clamp((.975-position.y)*2.65,0.,1.)*smoothstep(.0,.086,abs(position.z));
     transformed.y+=cut.y*clamp((1.-position.y)*2.8,0.,1.);
     transformed.x+=cut.z*hem;
     transformed.z-=cut.w*hem*hem;
     vThread=vec3(panel,cut.x);
   `)
   shader.fragmentShader=shared+'uniform sampler2D swatch;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec4 thread=texture2D(swatch,vThread.xy);
     float design=vThread.z;
     float stitch=design<.5?0.:(design<1.5?thread.g:design<2.5?thread.b:thread.a);
     diffuseColor.rgb*=thread.r+.065;
     diffuseColor.rgb+=stitch*(.33*diffuseColor.rgb+vec3(.118,.067,.017));
   `)
 }
 return {
   fit(b:T.InstancedMesh,motif:number,hem:number,sway:number,billow:number,left=0,right=0){
     b.geometry.attributes.cut.setXYZW(b.count,motif,hem,sway,billow)
     b.geometry.attributes.strideZ.setXY(b.count,left,right)
   },
   update(){
     for(const b of batches)if(b.count){
       b.geometry.attributes.cut.needsUpdate=true
       b.geometry.attributes.strideZ.needsUpdate=true
     }
   }
 }
}
