// Alternate index lists for distant stonework. Keep the existing vertices,
// colours, materials and UVs resident once for both levels of detail.
import {readFileSync,writeFileSync} from 'node:fs'
import {MeshoptDecoder as decode,MeshoptSimplifier as simplify,MeshoptEncoder as encode} from 'meshoptimizer'
await Promise.all([decode.ready,simplify.ready,encode.ready])
const root=new URL('../../public/assets/models/',import.meta.url)
simplify.useExperimentalFeatures=true
const arrays=[]
// In forge.py each pinnacle has four separate stone courses and a brass
// finial. Pruning by material can leave the finial suspended in midair.
// Keep those small silhouettes intact while simplifying the rest as usual.
function pinnacle(name,x,y,z){
 if(name==='gate')return Math.abs(z)<1.1&&(y>11.2||Math.abs(x)>4.8&&y>8.85)
 if(name==='pillar')return y>6.64
 if(name==='temple')return y>27.76
 return false
}
for(const name of ['gate','pillar','idol','temple']){
 const src=readFileSync(new URL(name+'.glb',root))
 const n=src.readUInt32LE(12)
 const gl=JSON.parse(src.subarray(20,20+n))
 const get=(id,Type)=>{
   const a=gl.accessors[id],v=gl.bufferViews[a.bufferView].extensions.EXT_meshopt_compression
   const bytes=new Uint8Array(v.count*v.byteStride)
   decode.decodeGltfBuffer(bytes,v.count,v.byteStride,src.subarray(28+n+v.byteOffset,28+n+v.byteOffset+v.byteLength),v.mode,v.filter)
   return new Type(bytes.buffer)
 }
 for(const p of gl.meshes[0].primitives){
   const indices=Uint32Array.from(get(p.indices,Uint16Array)),pos=get(p.attributes.POSITION,Float32Array)
   const body=[],crown=[]
   const onTop=i=>pinnacle(name,pos[3*i],pos[3*i+1],pos[3*i+2])
   for(let i=0;i<indices.length;i+=3){
     const a=indices[i],b=indices[i+1],c=indices[i+2]
     const keep=onTop(a)||onTop(b)||onTop(c)
     const dst=keep?crown:body
     dst.push(a,b,c)
   }
   // The body now references a subset of the shared position buffer.
   const [reduced,error]=simplify.simplify(Uint32Array.from(body),pos,3,3*Math.floor(body.length*.11),.045,['Prune','Sparse'])
   const lod=new Uint16Array(reduced.length+crown.length)
   lod.set(reduced)
   lod.set(crown,reduced.length)
   console.log(name,indices.length/3,lod.length/3,error.toFixed(5))
   const data=encode.encodeGltfBuffer(new Uint8Array(lod.buffer),lod.length,2,'TRIANGLES')
   const header=Buffer.alloc(8)
   header.writeUInt32LE(lod.length)
   header.writeUInt32LE(data.length,4)
   arrays.push(header,data)
 }
}
writeFileSync(new URL('ruins-lod.bin',root),Buffer.concat(arrays))
