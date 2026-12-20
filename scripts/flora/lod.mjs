// Exécuter après grow.py. Dépend de meshoptimizer 0.22, fourni par @types/three.
// On conserve les UV et le même ordre de primitives pour partager les matériaux.
import { readFileSync, writeFileSync } from 'node:fs'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready])
const ext='EXT_meshopt_compression'
const models = new URL('../../public/assets/models/',import.meta.url)
const json = {
  asset:{version:'2.0',generator:'Echoes / Canopée LOD'},
  extensionsRequired:[ext], extensionsUsed:[ext], scene:0,
  scenes:[{nodes:[]}], nodes:[], meshes:[], accessors:[], bufferViews:[],
  buffers:[{byteLength:0},{byteLength:0,extensions:{[ext]:{fallback:true}}}]
}
const chunks=[]
const push=(value)=>{
  chunks.push(value)
  const pad=(-value.byteLength)&3
  if(pad) chunks.push(Buffer.alloc(pad))
  json.buffers[0].byteLength+=value.byteLength+pad
}
const scalar=(value)=>{ const b=Buffer.alloc(4);b.writeUInt32LE(value);return b }
const nComps={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}
function encode(data,meta,index=false) {
  const count=data.length/nComps[meta.type],stride=data.byteLength/count
  const mode=index?'TRIANGLES':'ATTRIBUTES'
  const compressed=MeshoptEncoder.encodeGltfBuffer(new Uint8Array(data.buffer),count,stride,mode)
  const b=json.buffers[1]
  const view={
    buffer:1,byteOffset:b.byteLength,byteLength:data.byteLength,target:index?34963:34962,
    extensions:{[ext]:{mode,count,buffer:0,byteOffset:json.buffers[0].byteLength,byteLength:compressed.byteLength,byteStride:stride}}
  }
  if(!index)view.byteStride=stride
  b.byteLength+=(data.byteLength+3)&~3
  push(compressed)
  const accessor={...meta,bufferView:json.bufferViews.length,count}
  json.bufferViews.push(view)
  if(meta.min) {
    accessor.min=[Infinity,Infinity,Infinity]; accessor.max=[-Infinity,-Infinity,-Infinity]
    data.forEach((v,i)=>{
      accessor.min[i%3]=Math.min(v,accessor.min[i%3])
      accessor.max[i%3]=Math.max(v,accessor.max[i%3])
    })
  }
  return json.accessors.push(accessor)-1
}
for (const [name,ratios] of Object.entries({tree:[.18,.285],palm:[.19,.25],plant:[.27],fern:[.185]})) {
  const src=readFileSync(new URL(name+'.glb',models))
  const length=src.readUInt32LE(12)
  const gl=JSON.parse(src.subarray(20,20+length).toString())
  const attr=(id)=>{
    const a=gl.accessors[id], b=gl.bufferViews[a.bufferView]
    const Type={5121:Uint8Array,5123:Uint16Array,5126:Float32Array}[a.componentType]
    return new Type(src.buffer,src.byteOffset+28+length+b.byteOffset,a.count*nComps[a.type])
  }
  const group={name,children:[]}
  json.scenes[0].nodes.push(json.nodes.push(group)-1)
  for(const [i,mesh] of gl.meshes.entries()) {
    const p=mesh.primitives[0], indices=Uint32Array.from(attr(p.indices))
    const [reduced,err]=MeshoptSimplifier.simplify(indices,attr(p.attributes.POSITION),3,3*Math.floor(indices.length/3*ratios[i]),.075)
    const [map,count]=MeshoptEncoder.reorderMesh(reduced,true,true)
    const attributes={}
    for(const [k,id] of Object.entries(p.attributes)){
      const a=gl.accessors[id], n=nComps[a.type], data=attr(id)
      const wide=k==='COLOR_0' && n===3, dest=wide?4:n
      const remapped=new data.constructor(count*dest)
      if(wide)remapped.fill(255)
      map.forEach((dst,j)=>{if(dst!==0xffffffff)remapped.set(data.subarray(j*n,j*n+n),dst*dest)})
      attributes[k]=encode(remapped,wide?{...a,type:'VEC4'}:a)
    }
    const primitive={attributes,indices:encode(Uint16Array.from(reduced),gl.accessors[p.indices],true)}
    const meshIx=json.meshes.push({name:name+'_'+i,primitives:[primitive]})-1
    group.children.push(json.nodes.push({name:name+'_'+i,mesh:meshIx})-1)
    console.log(name,i,indices.length/3,'→',reduced.length/3,'triangles, erreur',err.toFixed(5))
  }
}
let text=JSON.stringify(json)
text+=' '.repeat((-Buffer.byteLength(text))&3)
const meta=Buffer.from(text),body=Buffer.concat(chunks)
writeFileSync(new URL('flora_lod.glb',models), Buffer.concat([
  Buffer.from('glTF'),scalar(2),scalar(28+meta.length+body.length),
  scalar(meta.length),Buffer.from('JSON'),meta,scalar(body.length),Buffer.from('BIN\0'),body
]))
