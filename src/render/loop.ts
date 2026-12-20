import {loopSqueeze} from '../sim/narrow'
import * as T from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// An open helix separates the entry and exit decks. The climb follows the
// existing staircase's 10% grade and eases to a horizontal tangent at each end.
export const loopLength=72
const tau=2*Math.PI,radius=loopLength/tau
export function loopFrame(d:number){
  const u=Math.max(0,Math.min(1,d/loopLength))
  const a=u*tau,s=Math.sin(a),c=Math.cos(a),ease=u*u*(3-2*u)
  const angle=Math.atan2(s+.6*u*(1-u),c)
  const pitch=angle<0?angle+tau:angle
  return {x:12*ease,y:radius*(1-c)+7.2*ease,z:-radius*s,pitch}
}

// Bake the road, twin inlays and raised guard rails into a single draw.
function width(d:number){return 1-.615*loopSqueeze(d)}
export function solarLoop(){
  const parts:T.BufferGeometry[]=[]
  function band(left:number,right:number,bottom:number,top:number,color:number){
    const points:number[]=[],colors:number[]=[],indices:number[]=[]
    const tint=new T.Color(color)
    for(let i=0;i<=144;i++){
      const f=loopFrame(i*.5)
      for(const [x,h] of [[left,top],[right,top],[right,bottom],[left,bottom]]){
        points.push(f.x+x*width(i*.5),f.y+h*Math.cos(f.pitch),f.z+h*Math.sin(f.pitch))
        colors.push(tint.r,tint.g,tint.b)
      }
      if(i)for(let k=0;k<4;k++){
        const a=i*4+k,b=i*4+(k+1)%4
        indices.push(a-4,b-4,a,a,b-4,b)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setIndex(indices)
    const flat=g.toNonIndexed()
    flat.computeVertexNormals()
    parts.push(flat)
  }
  band(-3.24,3.24,-.48,0,0x96603b)
  for(const sign of [-1,1]){
    for(const x of [1,2.77])band(sign*x-.045,sign*x+.045,0,.022,0xffcf61)
    band(sign*3.1-.14,sign*3.1+.14,-.6,.27,0x125552)
    band(sign*3.1-.15,sign*3.1+.15,.27,.34,0xffbc43)
    band(sign*3.1-.16,sign*3.1+.16,-.54,-.42,0x4fe7ce)
  }
  // Bright sleepers make the direction of travel readable while inverted.
  for(let i=0;i<36;i++){
    const f=loopFrame(i*2+1)
    const g=new T.BoxGeometry(5.83*width(i*2+1),.028,.095).toNonIndexed()
    g.rotateX(f.pitch).translate(f.x,f.y,f.z)
    const tint=new T.Color(i%3?0x593929:0xffbc43)
    const colors=[]
    for(let n=0;n<g.attributes.position.count;n++)colors.push(tint.r,tint.g,tint.b)
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.deleteAttribute('uv')
    parts.push(g)
  }
  return new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,roughness:.58,metalness:.15
  }))
}
