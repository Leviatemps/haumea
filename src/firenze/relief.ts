import * as T from 'three'
import {random} from './paint'
import {sunward} from './daylight'

// Smooth out the grain before taking the slope. The mortar is recessed
// while colour differences inside each stone only affect it slightly.
export function slopes(pixels:Uint8ClampedArray,w:number,h:number){
 const height=new Uint8Array(w*h),out=new Uint8Array(w*h*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=y*w+x,left=x?k-1:k+w-1,right=x+1<w?k+1:k-w+1
   const up=y?k-w:k+w*(h-1),down=y+1<h?k+w:x
   height[k]=(4*pixels[4*k+1]+pixels[4*left+1]+pixels[4*right+1]+pixels[4*up+1]+pixels[4*down+1])>>3
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=y*w+x,dx=height[x?k-1:k+w-1]-height[x+1<w?k+1:k-w+1]
   const dy=height[y+1<h?k+w:x]-height[y?k-w:k+w*(h-1)]
   const unit=127/Math.sqrt(10000+dx*dx+dy*dy)
   out[4*k]=128+dx*unit;out[4*k+1]=128+dy*unit
   out[4*k+2]=128+100*unit;out[4*k+3]=255
 }
 return out
}
export function relief(mat:T.MeshLambertMaterial,strength:number){
 const source=mat.map!,canvas=source.image as HTMLCanvasElement
 const w=canvas.width,h=canvas.height
 const tex=new T.DataTexture(slopes(canvas.getContext('2d')!.getImageData(0,0,w,h).data,w,h),w,h)
 tex.flipY=true;tex.generateMipmaps=true
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.repeat.copy(source.repeat);tex.needsUpdate=true
 mat.normalMap=tex;mat.normalScale.setScalar(strength)
}

// Periodic value noise. One filtered sample controls both tonal drift and
// more localised moisture. Independent scales avoid repeating a painted spot.
export function mineralField(){
 const r=random(2791),n=256
 const octaves=[4,8,16,32,64,128].map(size=>({size,grid:Float32Array.from({length:size*size},r)}))
 const data=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   let broad=0,fine=0
   for(const {size,grid} of octaves){
     const u=x*size/n,v=y*size/n,i=Math.floor(u),j=Math.floor(v)
     const a=u-i,b=v-j,tx=a*a*(3-2*a),ty=b*b*(3-2*b)
     const k=(i+1)%size,l=(j+1)%size
     const f=(grid[j*size+i]*(1-tx)+grid[j*size+k]*tx)*(1-ty)+(grid[l*size+i]*(1-tx)+grid[l*size+k]*tx)*ty
     if(size<=16)broad+=f*(size===4?.49:size===8?.32:.19)
     else fine+=f*(size===32?.48:size===64?.33:.19)
   }
   const index=4*(y*n+x)
   data[index]=255*broad;data[index+1]=255*fine;data[index+3]=255
 }
 const tex=new T.DataTexture(data,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
 tex.needsUpdate=true
 return tex
}

type Finish='street'|'timber'|'terracotta'|'wall'|'ramp'
export function weather(mat:T.MeshLambertMaterial,field:T.Texture,kind:Finish){
 const before=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 const floor=kind==='street'||kind==='timber'||kind==='ramp'
 mat.customProgramCacheKey=()=>key+'-firenze27-'+kind
 mat.onBeforeCompile=(shader,renderer)=>{
   before.call(mat,shader,renderer)
   shader.uniforms.minerals={value:field}
   shader.uniforms.goldenSun={value:sunward}
   shader.vertexShader='varying vec3 site;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     site=(instanceMatrix*vec4(transformed,1.)).xyz;
     ${floor?`if(normal.y>.8){
       vMapUv=site.xz*vec2(${kind==='street'?'.125,-.25':kind==='ramp'?'.162,-.20':'.135,-.25'});
       #ifdef USE_NORMALMAP
         vNormalMapUv=vMapUv;
       #endif
     }`:''}
   `)
   shader.fragmentShader='varying vec3 site; uniform sampler2D minerals; uniform vec3 goldenSun;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     vec2 field=texture2D(minerals,(site.xz+site.y*vec2(.31,.78))*vec2(.058,.05)).rg;
     float stain=dot(field-vec2(.5),vec2(.85,.58));
     diffuseColor.rgb*=clamp(vec3(1.)+stain*vec3(.69,.61,.48),vec3(.68),vec3(1.24));
     ${kind==='street'?`
       float at=-site.z;
       float dock=smoothstep(1485.,1525.,at)*(1.-smoothstep(1930.,1960.,at));
       float garden=smoothstep(1995.,2030.,at)*(1.-smoothstep(2360.,2390.,at));
       float market=smoothstep(965.,990.,at)*(1.-smoothstep(1450.,1480.,at));
       float damp=max(dock,max(garden*.57,market*.76));
       float low=.54*field.x+.46*field.y+.065*sin(site.z*.51+site.x*.38);
       float wet=damp*(1.-smoothstep(.21,.435,low));
       diffuseColor.rgb*=mix(vec3(1.),vec3(.51,.59,.65),wet);
     `:''}
   `)
   if(floor||kind==='terracotta'){
     shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 eye=normalize(vViewPosition);
       vec3 sun=mat3(viewMatrix)*goldenSun;
       float spec=max(dot(normal,normalize(eye+sun)),0.);
       float grazing=1.-clamp(dot(eye,normal),0.,1.);
       float lit=smoothstep(.03,.28,dot(reflectedLight.directDiffuse,vec3(.5,1.,.3)));
       float lustre=${kind==='street'?'.068':kind==='timber'?'.046':'.033'};
       outgoingLight+=lit*vec3(1.,.69,.36)*pow(spec,14.)*lustre*(.46+field.y);
       ${kind==='street'?`
         outgoingLight+=wet*(vec3(.155,.202,.24)*grazing*grazing+lit*vec3(.56,.39,.2)*pow(spec,59.));
       `:''}
       #include <opaque_fragment>
     `)
   }
 }
}
