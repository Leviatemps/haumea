import * as T from 'three/webgpu'
import type {Assets} from './assets'
import type {Sim} from '../sim'
import {settings} from '../config'

/** One cambered lamina cut from the banana atlas. The midrib is offset
 * out of the plane so that both halves catch the sun at different angles. */
function leaf(assets:Assets){
  const base=(assets.gltf.plant.scene.children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>).material
  const p:number[]=[],u:number[]=[],i:number[]=[]
  for(let n=0;n<=9;n++)for(let v=0;v<=2;v++){
    const a=n/9
    p.push((v-1)*.063,.03*Math.sin(a*Math.PI)+.016*Math.abs(v-1),.29*(a-.5))
    u.push(.012+v*.238,1-a)
    const j=n*3+v
    if(n&&v)i.push(j-4,j-1,j,j-4,j,j-3)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(u,2))
  geo.setIndex(i);geo.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({map:base.map,alphaTest:.49,side:T.DoubleSide,color:0xffdd76})
  return new T.InstancedMesh(geo,mat,28)
}

// A pair of lobes on each side, with a dark rim and pale marginal spots.
// Each wing turns around the thorax in its own local frame.
function wing(){
  const p:number[]=[],rgb:number[]=[],indices:number[]=[]
  for(let half=0;half<2;half++){
    const offset=p.length/3,scale=half?.81:1,sign=half?1:-1
    for(let n=0;n<=14;n++){
      const a=n/14*Math.PI
      for(let j=0;j<6;j++){
        const s=[.008,.26,.59,.79,.9,1][j]
        const r=.105*scale*s*(.9+.105*Math.cos(1.7*a)+.02*Math.sin(13*a))
        const x=r*(.48*Math.sin(a)+.52)
        const z=sign*(.024*Math.sin(a)+.061*Math.cos(a)+.05)*s+sign*.007
        p.push(x,.009*Math.sin(a)*s-.012*s*s,z)
        const edge=n===0||n===14||j===5||j===0
        if(edge)rgb.push(.006,.011,.018)
        else if(j===4&&n%3===0)rgb.push(.9,.94,.69)
        else if(j===4)rgb.push(.009,.022,.03)
        else rgb.push(.014,n%2?.28:.65,n%2?.84:.99)
        const k=offset+n*6+j
        if(n&&j)indices.push(k-7,k-6,k,k-7,k,k-1)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x001623})
  return new T.InstancedMesh(geo,mat,14)
}

export class Canopy{
  private fronds
  private wings=wing()
  private body=new T.Object3D()
  private move=new T.Matrix4()
  constructor(assets:Assets,scene:T.Scene){
    this.fronds=leaf(assets)
    for(const obj of [this.fronds,this.wings]){
      obj.frustumCulled=false
      obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
      scene.add(obj)
    }
  }
  update(sim:Sim,time:number){
    const biome=sim.biome(sim.s)
    const clear=(b:string)=>!['divide','descent','cave','bridge','mine','crystal','volcano','eruption','rapids','torrent','vault'].includes(b)
    const phase=(sim.s%48+48)%48
    const fade=Math.min(clear(sim.biome(sim.s-phase-1))?1:T.MathUtils.smoothstep(phase,0,9),
      clear(sim.biome(sim.s-phase+48))?1:T.MathUtils.smoothstep(48-phase,0,9))
    const active=settings.fx&&settings.profile>0&&clear(biome)&&fade>0
    const {wings,fronds,body:m}=this
    wings.visible=fronds.visible=active
    if(!active)return
    // Recycle only behind the runner. Ease out small silhouettes before
    // wrapping them back to the far edge of the canopy.
    const visibility=(z:number)=>fade*(1-T.MathUtils.smoothstep(z,.5,4))*T.MathUtils.smoothstep(z,-32,-26)
    for(let i=0;i<28;i++){
      const angle=i*32.13+time*(.8+i%6*.09)
      const depth=(37+i*7.37-sim.s%36)%36
      const y=7.6-(i*11.16+time*(.76+(i%5)*.11))%8.3
      m.position.set((i%2?1:-1)*(2.1+(i*4.29)%4.4)+Math.sin(angle)*.83,
        y+.18*Math.cos(angle*2.35),4-depth+.39*Math.sin(angle))
      m.rotation.set(.21+Math.sin(angle*2)*.7,angle,Math.sin(angle*3.1)*.57)
      m.scale.setScalar(visibility(m.position.z)*(.45+i%5*.137)*T.MathUtils.smoothstep(y,-.3,.22))
      m.updateMatrix();fronds.setMatrixAt(i,m.matrix)
    }
    fronds.instanceMatrix.needsUpdate=true
    for(let i=0;i<7;i++){
      const a=i*9.84+time*(1.71+(i%4)*.23)
      const side=i%2?-1:1
      const z=4-(36+i*5.25+time*.41%35-sim.s%35)%35
      m.position.set(side*(3.28+.5*Math.sin(a)),1.38+.32*Math.sin(2*a)+.19*Math.sin(4*a),z+.23*Math.cos(a))
      m.rotation.set(.38*Math.sin(a),a*.8,.3*Math.cos(a*1.38),'YXZ')
      m.scale.setScalar(visibility(z)*(.78+i%3*.17));m.updateMatrix()
      for(const sign of [-1,1]){
        const flap=.22+.93*Math.sin(time*(36+i)+i*14)
        this.move.makeRotationZ(sign>0?flap:Math.PI-flap).premultiply(m.matrix)
        wings.setMatrixAt(i*2+(sign>0?0:1),this.move)
      }
    }
    wings.instanceMatrix.needsUpdate=true
  }
}
