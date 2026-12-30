import * as T from 'three'
import {silkAtlas} from './surfaces'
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

// The top right sample has no opening, so it can also wrap around a
// shoulder, a coif or a cap. Keep a safe inset for mobile mip levels.
export function drape(geo:T.BufferGeometry,atlas:T.Texture|undefined){
 if(!atlas)return geo
 geo.computeBoundingBox()
 const bounds=geo.boundingBox!,p=geo.attributes.position,c=geo.attributes.color
 const height=bounds.max.y-bounds.min.y
 const uv=new T.BufferAttribute(new Float32Array(p.count*2),2)
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),h=(p.getY(i)-bounds.min.y)/height
   uv.setXY(i,.75+.228*Math.atan2(x,Math.abs(z)+.0001)*2/Math.PI,.525+.451*h)
   c.setXYZ(i,c.getX(i)*2.65,c.getY(i)*2.58,c.getZ(i)*2.65)
 }
 geo.setAttribute('uv',uv)
 return geo
}

// Cut order corresponds to the panel types in streetLife. All the patterns
// share a shader. Only the fallback needs the old procedural thread map.
export function tailor(batches:T.InstancedMesh[],atlas?:T.Texture){
 const tex=atlas?null:brocade()
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 for(const [kind,batch] of batches.entries()){
   const geo=batch.geometry
   const position=geo.attributes.position
   if(!geo.hasAttribute('color'))geo.setAttribute('color',new T.BufferAttribute(new Float32Array(position.count*3).fill(1),3))
   const panel=new T.BufferAttribute(new Float32Array(position.count*2),2)
   const weave=new T.BufferAttribute(new Float32Array(position.count*4),4)
   for(let j=0;j<position.count;j++){
     const x=position.getX(j),z=position.getZ(j),y=position.getY(j)
     // Project across the warp on each side so the pattern meets without
     // a seam at the back. A flat apron and a bent lap have distinct origins.
     const a=Math.atan2(x,Math.abs(z-(kind===8?.35:0))+.00001)
     const u=kind===3?.5+2.42*x:.5+.944*a/Math.PI
     weave.setXYZW(j,u,y,z,kind)
     panel.setXY(j,geo.attributes.uv?geo.attributes.uv.getX(j):x*4.4+z*2.7,y*4.3)
   }
   geo.setAttribute('panel',panel)
   geo.setAttribute('weave',weave)
   geo.setAttribute('cut',new T.InstancedBufferAttribute(new Float32Array(batch.instanceMatrix.count*4),4).setUsage(T.DynamicDrawUsage))
   geo.setAttribute('strideZ',new T.InstancedBufferAttribute(new Float32Array(batch.instanceMatrix.count*2),2).setUsage(T.DynamicDrawUsage))
   batch.material=material
 }
 // The atelier renders V22 and V23 on the same WebGL context. A shared
 // program key would silently reuse V22's shader on the new panels.
 const silk=atlas&&silkAtlas
 material.customProgramCacheKey=()=>silk?'florentine-seta-v23':atlas?'florentine-drape':'florentine-weave'
 material.onBeforeCompile=shader=>{
   const shared='varying vec3 vThread; varying vec4 vWeave;\n'
   if(tex)shader.uniforms.swatch={value:tex}
   shader.vertexShader=shared+'attribute vec4 weave; attribute vec2 panel; attribute vec4 cut; attribute vec2 strideZ;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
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
     vWeave=weave;
   `)
   if(silk)shader.uniforms.silkMap={value:silk}
   if(atlas)shader.uniforms.drapeMap={value:atlas}
   shader.fragmentShader=shared+'uniform sampler2D silkMap; uniform sampler2D drapeMap; uniform sampler2D swatch;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     ${atlas?`
     float kind=vWeave.w;
     float y=vWeave.y;
     float u=vWeave.x;
     float v=clamp((y-.06)/.92,.025,.975);
     float design=vThread.z;
     bool ornate=design>.5&&design<2.5;
     bool cape=kind>6.5&&kind<7.5;
     bool top=kind<.5||(kind>3.5&&kind<4.5)||(kind>5.5&&kind<6.5);
     bool front=vWeave.z>.025;
     vec2 tile=vec2(1.,0.);
     if(cape||kind>4.5&&kind<5.5){
       v=cape?(y-1.14)*2.7:(y-.33)*.86;
     }else if(top&&y>1.003){
       v=(y-1.)*2.18;
       tile=vec2(front&&design<2.5?0.:1.,1.);
     }else if(kind>7.5){
       v=(y-.05)*1.62;
     }else if(kind>2.5&&kind<3.5){
       v=(y-.236)*1.32;
     }
     if(ornate){
       // Small gold threads against the dye. Keep the cloth scale
       // continuous from the fitted bodice into the skirt.
       tile=vec2(0.);
       v=cape?(y-1.14)*2.68:(y-.06)*.715;
       if(design>1.5)u=.82-.64*u;
     }
     vec2 uvCloth=.5*(tile+clamp(vec2(u,v),.028,.972));
     vec3 thread=texture2D(drapeMap,uvCloth).rgb;
     float shade=dot(thread,vec3(.31,.56,.13));
     float relief=clamp(.104+shade*2.56,.16,2.38);
     float gold=clamp((thread.r-thread.b)*2.84,0.,1.);
     float seam=1.-.28*exp(-abs(y-1.)*22.);
     if(ornate)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.51,.28,.086),gold*.76);
     else if(tile.x<.5)diffuseColor.rgb+=gold*vec3(.195,.109,.04);
     ${silk?`
     if(kind>8.5){
       bool dress=kind>9.5;
       // The embroidered opening is on the front panel only.
       float sv=dress?(y-.923)*2.12:(y-.506)*1.047;
       float su=mix(.106+.06*u,u,smoothstep(.0,.032,vWeave.z));
       vec2 sampleUV=.5*(clamp(vec2(su,sv),.019,.981)+(dress?vec2(0.):vec2(1.)));
       vec3 silk=texture2D(silkMap,sampleUV).rgb;
       diffuseColor.rgb=vColor.rgb*(silk*1.52+vec3(.005));
     }else`:''}
     diffuseColor.rgb*=seam*relief;
     `:`
     vec4 thread=texture2D(swatch,vThread.xy);
     float design=vThread.z;
     float stitch=design<.5?0.:(design<1.5?thread.g:design<2.5?thread.b:thread.a);
     diffuseColor.rgb*=thread.r+.065;
     diffuseColor.rgb+=stitch*(.33*diffuseColor.rgb+vec3(.118,.067,.017));
     `}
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
