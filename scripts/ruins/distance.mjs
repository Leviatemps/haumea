// Alternate index lists for distant stonework. Keep the existing vertices,
// colours, materials and UVs resident once for both levels of detail.
import {readFileSync,writeFileSync} from 'node:fs'
import {MeshoptDecoder as decode,MeshoptSimplifier as simplify,MeshoptEncoder as encode} from 'meshoptimizer'
await Promise.all([decode.ready,simplify.ready,encode.ready])
const root=new URL('../../public/assets/models/',import.meta.url)
simplify.useExperimentalFeatures=true
const arrays=[]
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
   const [lod,error]=simplify.simplify(indices,pos,3,3*Math.floor(indices.length*.11),.045,['Prune'])
   console.log(name,indices.length/3,lod.length/3,error.toFixed(5))
   const data=encode.encodeGltfBuffer(new Uint8Array(Uint16Array.from(lod).buffer),lod.length,2,'TRIANGLES')
   const header=Buffer.alloc(8)
   header.writeUInt32LE(lod.length)
   header.writeUInt32LE(data.length,4)
   arrays.push(header,data)
 }
}
writeFileSync(new URL('ruins-lod.bin',root),Buffer.concat(arrays))
