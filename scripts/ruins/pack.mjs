/** Encode the non-interleaved Blender exports in EXT_meshopt_compression.
 * Keep image URLs relative and quantize only positions, normals and UVs.
 * Profiles are per vertex to preserve the original shape to within ~0.3 mm.
 */
import fs from 'node:fs/promises'
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer'
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready])

const ext='EXT_meshopt_compression'
const integer=n=>{const b=Buffer.alloc(4);b.writeUInt32LE(n);return b}
const pad=(b,n=0)=>Buffer.concat([b,Buffer.alloc((4-b.length%4)%4,n)])
async function pack(name){
  const file=new URL('../../public/assets/models/'+name+'.glb',import.meta.url)
  const original=await fs.readFile(file)
  const mid=20+original.readUInt32LE(12)
  const gltf=JSON.parse(original.subarray(20,mid))
  if(gltf.extensionsRequired?.includes(ext))return
  const blob=original.subarray(mid+8)
  const bins=[]
  let total=0
  for(const [index,view] of gltf.bufferViews.entries()){
    if(view.byteStride || view.buffer!==0)throw Error('Use fresh, non-interleaved Blender geometry')
    const accessor=gltf.accessors.find(a=>a.bufferView===index)
    const {count,componentType}=accessor
    const stride=view.byteLength/count
    const mode=view.target===34963?'TRIANGLES':'ATTRIBUTES'
    let data=blob.subarray(view.byteOffset,view.byteOffset+view.byteLength)
    const config={buffer:0,byteOffset:total,count,byteStride:stride,mode}
    if(componentType===5126){
      const f32=new Float32Array(data.buffer,data.byteOffset,data.byteLength/4)
      data=MeshoptEncoder.encodeFilterExp(f32,count,stride,18,'SharedVector')
      config.filter='EXPONENTIAL'
    }
    const encoded=MeshoptEncoder.encodeGltfBuffer(data,count,stride,mode)
    config.byteLength=encoded.length
    const check=Buffer.alloc(view.byteLength)
    MeshoptDecoder.decodeGltfBuffer(check,count,stride,encoded,mode,config.filter)
    if(componentType===5126){
      const f32=new Float32Array(check.buffer,check.byteOffset,check.byteLength/4)
      if(accessor.min) {
        accessor.min.fill(Infinity)
        accessor.max.fill(-Infinity)
      }
      for(let j=0;j<f32.length;j++) {
        if(!(Math.abs(f32[j]-blob.readFloatLE(view.byteOffset+j*4))<.00031))throw Error('Precision')
        const k=j%(stride/4)
        if(accessor.min){
          accessor.min[k]=Math.min(accessor.min[k],f32[j])
          accessor.max[k]=Math.max(accessor.max[k],f32[j])
        }
      }
    }
    const padded=pad(encoded)
    bins.push(padded); total+=padded.length
    view.buffer=1;view.extensions={[ext]:config}
  }
  gltf.buffers[0].extensions={[ext]:{fallback:true}}
  gltf.buffers.unshift({byteLength:total})
  gltf.extensionsUsed=[...(gltf.extensionsUsed||[]),ext]
  gltf.extensionsRequired=[...(gltf.extensionsRequired||[]),ext]
  const json=pad(Buffer.from(JSON.stringify(gltf)),32)
  const result=Buffer.concat([original.subarray(0,8),integer(28+total+json.length),integer(json.length),Buffer.from('JSON'),json,integer(total),Buffer.from('BIN\0'),...bins])
  console.log(name,original.length,'→',result.length)
  await fs.writeFile(file,result)
}
for(const name of ['gate','idol','pillar','temple'])await pack(name)
