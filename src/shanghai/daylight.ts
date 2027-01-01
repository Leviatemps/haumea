import * as T from 'three'
import {cube,drum,matte} from './geometry'
import {station,stationEnd} from './metroPath'
import {entry,height,along} from './course'
import {bund,river} from './transfer'

// Ratios of horizontal travel per metre above the receiving plane, in plan coordinates.
export const sunSlope={x:.56,z:.39}
export const receivers={
 street:{x:-91,z:278,y:0,scale:4,left:0,top:0,width:1024,depth:1800},
 roof:{x:-16,z:entry,y:height,scale:3.75,left:1024,top:0,width:208,depth:2000},
 bridge:{x:-16,z:along(bund)+river,y:height,scale:1.55,left:1232,top:0,width:120,depth:2048}
}
// The covered station has its own lights. Fold its empty surface interval
// out of the street atlas to preserve the original shadow texel density.
export const streetZ=(z:number)=>z-Math.min(stationEnd-station,Math.max(0,z-station))
type Receiver=keyof typeof receivers
type Point={x:number,z:number}
export function shadowOutline(m:T.Matrix4,y:number){
 // A box straddling a roof must stop at roof level, not project its basement
 // into the light. Clip its twelve edges before taking the convex silhouette.
 const e=m.elements,points:Point[]=[]
 const corners=[]
 for(let i=0;i<8;i++){
   const a=(i&1)-.5,b=((i>>1)&1)-.5,c=(i>>2)-.5
   const h=e[13]-y+a*e[1]+b*e[5]+c*e[9]
   const x=e[12]+a*e[0]+b*e[4]+c*e[8]-sunSlope.x*h
   const z=-e[14]-a*e[2]-b*e[6]-c*e[10]-sunSlope.z*h
   corners.push({x,z,h})
   if(h>=0)points.push({x,z})
   for(const bit of [1,2,4])if(i&bit){
     const q=corners[i-bit]
     if(h*q.h<0){
       const t=h/(h-q.h)
       points.push({x:x+t*(q.x-x),z:z+t*(q.z-z)})
     }
   }
 }
 points.sort((a,b)=>a.x-b.x||a.z-b.z)
 function chain(sorted:Point[]){
   const edge:Point[]=[]
   for(const p of sorted){
     while(edge.length>1){
       const a=edge[edge.length-2],b=edge[edge.length-1]
       if((b.x-a.x)*(p.z-a.z)>(b.z-a.z)*(p.x-a.x))break
       edge.pop()
     }
     edge.push(p)
   }
   edge.pop()
   return edge
 }
 return chain(points).concat(chain(points.reverse()))
}

export function sunlit<TMat extends T.Material>(material:TMat,receiver:Receiver){
 material.userData.receiver=receiver
 return material
}

// Bake once before adding moving actors. Only the walkable strips need texels.
// Packing the strips separately avoids projecting the river or the lift onto the street.
export function bakeDaylight(scene:T.Scene){
 const canvas=document.createElement('canvas')
 canvas.width=1360;canvas.height=2048
 const c=canvas.getContext('2d',{alpha:false})!
 const materials=new Set<T.Material>()
 const m=new T.Matrix4()
 scene.traverse(obj=>{
   if(!(obj instanceof T.InstancedMesh))return
   if(obj.material.userData.receiver)materials.add(obj.material)
   if(obj.material!==matte||obj.instanceMatrix.usage===T.DynamicDrawUsage||
      (obj.geometry!==cube&&obj.geometry!==drum))return
   for(let i=0;i<obj.count;i++){
     obj.getMatrixAt(i,m)
     const e=m.elements,x=e[12],z=-e[14]
     const area=z<entry+5&&e[13]<height/2?receivers.street:z<along(bund)+river?receivers.roof:receivers.bridge
     if(area===receivers.street)m.elements[14]=-streetZ(z)
     const top=e[13]+.5*(Math.abs(e[1])+Math.abs(e[5])+Math.abs(e[9]))-area.y
     const radius=.5*(Math.abs(e[0])+Math.abs(e[4])+Math.abs(e[8]))
     if(top<.12||x+radius<area.x||x-radius-top*sunSlope.x>area.x+area.width/area.scale||
        -m.elements[14]<area.z-10||-m.elements[14]-top*sunSlope.z>area.z+area.depth/area.scale+10)continue
     // Ignore distant skyline backdrops and tiny facade ornaments.
     if(top>48||top>8&&radius<.45)continue
     const outline=shadowOutline(m,area.y)
     if(outline.length<3)continue
     c.save()
     c.beginPath();c.rect(area.left,area.top,area.width,area.depth);c.clip()
     c.translate(area.left,area.top);c.scale(area.scale,area.scale)
     c.beginPath()
     for(const p of outline)c.lineTo(p.x-area.x,p.z-area.z)
     c.closePath()
     // Soft penumbra grows with the height of the occluder. Bake once.
     if(top>4&&radius>.65){
       c.shadowColor='rgba(255,255,255,.44)'
       c.shadowBlur=Math.min(8,top*.21)
     }
     c.fillStyle=top>28?'#939393':top>8?'#d2d2d2':'#e5e5e5'
     c.fill()
     c.restore()
   }
 })
 // One byte per texel on the GPU. Release the full-colour bake after upload.
 const pixels=c.getImageData(0,0,canvas.width,canvas.height).data
 const intensity=new Uint8Array(canvas.width*canvas.height)
 for(let i=0;i<intensity.length;i++)intensity[i]=pixels[4*i]
 const map=new T.DataTexture(intensity,canvas.width,canvas.height,T.RedFormat)
 map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter
 map.magFilter=T.LinearFilter
 map.needsUpdate=true
 for(const material of materials){
   const key=material.userData.receiver as Receiver
   const a=receivers[key]
   material.customProgramCacheKey=()=>'ground-'+key
   material.onBeforeCompile=shader=>{
     shader.uniforms.streetShade={value:map}
     shader.uniforms.shadeUV={value:new T.Vector4(a.scale/map.image.width,a.scale/map.image.height,
       (a.left-a.x*a.scale)/map.image.width,(a.top-a.z*a.scale)/map.image.height)}
     shader.vertexShader='varying vec2 vPlan;\n'+shader.vertexShader.replace('#include <project_vertex>',`
       vPlan=(instanceMatrix*vec4(transformed,1.)).xz*vec2(1.,-1.);
       ${key==='street'?'vPlan.y-=clamp(vPlan.y-'+station+'.0,0.,'+(stationEnd-station)+'.0);':''}
       #include <project_vertex>
     `)
     shader.fragmentShader='varying vec2 vPlan; uniform sampler2D streetShade; uniform vec4 shadeUV;\n'+
       shader.fragmentShader.replace('#include <lights_fragment_end>',`
         #include <lights_fragment_end>
         vec2 uvShade=vPlan*shadeUV.xy+shadeUV.zw;
         float mask=texture2D(streetShade,uvShade,0.82).r*.86;
         ${key==='street'?'mask*=step(0.,uvShade.x)*step(uvShade.x,'+(a.width/map.image.width).toFixed(8)+');':''}
         reflectedLight.directDiffuse*=1.-mask;
         reflectedLight.directSpecular*=1.-mask;
         ${key==='street'?'':'reflectedLight.indirectDiffuse*=1.-.27*smoothstep(3.2,4.8,abs(vPlan.x));'}
       `)
   }
 }
}
