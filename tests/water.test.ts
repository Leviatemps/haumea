import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {Wake,water,lagoon,whitewater,gorgeRiver,valleyPool,lagoonFloor,tidalPool,tideSurface} from '../src/render/water'
import type {Assets} from '../src/render/assets'
import {Sim} from '../src/sim'
import {Batch,Track} from '../src/render/track'
import {populate} from '../src/render/layout'
import {quality} from '../src/config'
import {escarpment} from '../src/render/terrain'

test('wake follows distance travelled and clears on restart',()=>{
  const trail=new Wake()
  const state={s:24,section:24,x:0,speed:14,gliding:true} as Sim
  trail.update(state,null,false)
  state.s+=1.5;state.x=1.95
  const path=trail.update(state,null,false)
  assert.equal(path.x,1.95)
  assert.equal(path.y,0)
  const before=path.clone()
  assert.ok(trail.update(state,null,false).equals(before))
  state.s=0;state.x=-1
  assert.deepEqual(trail.update(state,null,false).toArray(),[-1,-1,-1,-1])
})

for(const forceWebGL of [true,false])test('instanced water shaders '+(forceWebGL?'GLSL':'WGSL'),()=>{
  Object.assign(globalThis,{ImageBitmap:class {}})
  const assets={waves:new T.Texture(),surface:{slate:{map:new T.Texture()}}} as unknown as Assets
  const renderer=new T.WebGPURenderer({canvas:{} as HTMLCanvasElement,forceWebGL})
  renderer.hasFeature=()=>false
  for(const mesh of [water(assets,false),water(assets,true),lagoon(assets,false),lagoon(assets,true),whitewater(assets),gorgeRiver(assets),gorgeRiver(assets,true),valleyPool(assets),lagoonFloor(assets),tidalPool(assets),tideSurface(assets)]){
    const object=new T.InstancedMesh(mesh.geometry,mesh.material,4)
    const backend=renderer.backend as unknown as {createNodeBuilder(o:T.Object3D,r:T.WebGPURenderer):T.NodeBuilder}
    const builder=backend.createNodeBuilder(object,renderer)
    Object.assign(builder,{scene:new T.Scene(),camera:new T.PerspectiveCamera()})
    builder.build()
    assert.ok(builder.fragmentShader?.includes('texture'))
  }
})

function surfaces(sim:Sim,anchor:number,profile:number){
  const sheets:{id:string,s:number,start:number,end:number,y0:number,y1:number,w:number}[]=[]
  populate(anchor,sim,new Track(sim),{begin(){},end(){},slope(){},
    put(id,s,x,y=0,yaw,w=1,h=w,d,pitch=0,roll,depth=0){
      if(!['lake','chute','river','tidalPool','lagoonFloor','fastWater','whitewater','mist'].includes(id))return
      const length=-Math.sin(pitch)*h,dy=Math.cos(pitch)*h/2,level=sim.height(s)+y
      sheets.push({id,s,start:s-depth-length/2,end:s-depth+length/2,y0:level-dy,y1:level+dy,w})
    }},profile,[])
  return sheets
}
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-5,a+' != '+b)

test('ridge, spillway and lake meet across all starting modes',()=>{
  for(const game of [new Sim(1370),new Sim(1,true),new Sim(2,false,'rapids'),new Sim(3,false,'mine'),new Sim(4,false,'volcano')]){
    const ridge=game.divideStart+528,lake=ridge+96
    const level=game.height(lake+48)+.001
    for(const profile of quality.keys()){
      for(let anchor=ridge;anchor<lake+96;anchor+=12){
        const tiles=surfaces(game,anchor,profile)
        const panel=tiles.find(t=>t.id==='lake'&&t.s===anchor+6)!
        near(panel.start,anchor);near(panel.end,anchor+12)
        near(panel.y0,level);near(panel.y1,level)
        assert.equal(panel.w,82)
        if(anchor>=lake&&anchor<lake+48){
          for(const j of [anchor,anchor+6]){
            const slope=tiles.find(t=>t.id==='chute'&&t.s===j+3)!
            near(slope.start,j);near(slope.end,j+6)
            near(slope.y0,game.height(j)+.001);near(slope.y1,game.height(j+6)+.001)
          }
        }
      }
    }
  }
})

test('rivers stay level below rolling roads and waterfall spray follows the surface',()=>{
  const seen=new Set<string>()
  for(let seed=0;seed<32;seed++){
    const game=new Sim(seed)
    for(let start=960;start<game.spiralStart-324;start+=48){
      const kind=game.biome(start)
      if(!['cliff','bridge','falls'].includes(kind)||game.biome(start-1)===kind)continue
      seen.add(kind)
      const tiles=surfaces(game,start,3).filter(t=>t.s>=start&&t.s<start+96)
      const river=tiles.filter(t=>t.id==='river'&&t.w===68)
      assert.equal(river.length,8)
      const level=river[0].y0
      for(const [i,t] of river.entries()){
        near(t.start,start+i*12);near(t.end,start+(i+1)*12)
        near(t.y0,level);near(t.y1,level)
        assert.ok(level<game.height(t.s)-2)
      }
      for(const t of tiles.filter(t=>t.id==='whitewater'))near(t.y0,level+.05)
    }
  }
  assert.deepEqual(seen,new Set(['falls','bridge','cliff']))
})

test('the tidal seabed and surface cover both approaches and share every seam',()=>{
  const game=new Sim(1370),start=game.tideStart
  for(const profile of quality.keys())for(let d=0;d<480;d+=12){
    const tiles=surfaces(game,start+d,profile)
    for(const id of ['lagoonFloor','tidalPool']){
      const t=tiles.find(t=>t.id===id&&t.s===start+d+6)!
      near(t.start,start+d)
      near(t.end,start+d+12)
      near(t.y0,game.height(start)-(id==='tidalPool'?1.6:3.5))
      near(t.y1,t.y0)
    }
  }
})

test('sea draws before wave and spray even when an instance buffer grows',()=>{
  const root=new T.Group(),batch=new Batch(root,new Track(new Sim(1370)))
  const assets={waves:new T.Texture(),surface:{slate:{map:new T.Texture()}}} as unknown as Assets
  batch.add('floor',lagoonFloor(assets),1,false)
  batch.add('sea',tidalPool(assets),1,false)
  batch.add('wave',tideSurface(assets),1,false)
  batch.add('foam',whitewater(assets),1,false)
  for(const id of ['floor','sea','wave','foam'])for(const s of [0,12])batch.put(id,s)
  const order=(id:string)=>root.getObjectByName(id)!.renderOrder
  assert.ok(order('floor')<order('sea'))
  assert.ok(order('sea')<order('wave')&&order('wave')<order('foam'))
})

test('both lagoon extensions meet the water and clear the steepest banked turns',()=>{
  const game=new Sim(1370)
  for(const sign of [-1,1])for(const dir of [-1,1] as const){
    const edge=game.tideStart+(sign===1?0:480)
    const turn=edge-24*sign
    game.turns.splice(0,game.turns.length,{s:turn,dir,degrees:70,accepted:false})
    const track=new Track(game),root=new T.Group(),batch=new Batch(root,track)
    batch.add('tidalPool',new T.Mesh(new T.PlaneGeometry()),1,false)
    const inverse=new T.Matrix4()
    for(const anchor of [turn-21,turn,turn+21]){
      populate(anchor,game,track,{begin(){batch.begin()},end(){},slope(){},
        put(id,s,...args){if(id==='tidalPool'&&s===edge)batch.put(id,s,...args)}
      },0,[])
      const pool=root.getObjectByName('tidalPool') as T.InstancedMesh
      assert.equal(pool.count,1)
      pool.getMatrixAt(0,inverse)
      inverse.invert()
      const join=track.at(edge,0,-1.6).applyMatrix4(inverse)
      near(join.z,0);near(join.y,sign*.5)
      for(let d=-21;d<=21;d+=.5){
        const inside=track.at(turn+d,dir*3.26,-.86).applyMatrix4(inverse)
        assert.ok(Math.abs(inside.x)<.5&&Math.abs(inside.y)<.5&&inside.z>.05)
      }
    }
  }
})

test('the four rapid drops join both reaches and a single basin spans the exit turn',()=>{
  const game=new Sim(3,false,'rapids')
  for(const profile of quality.keys()){
    for(let edge=33;edge<192;edge+=48){
      const water=surfaces(game,edge,profile).filter(t=>t.id==='fastWater')
      const face=water.find(t=>t.s===edge)!
      const up=water.find(t=>t.s===edge-1.5)!,down=water.find(t=>t.s===edge+1.5)!
      near(up.end,edge);near(down.start,edge)
      near(up.y1-down.y0,2.4)
      assert.ok(face.y1>=up.y1&&face.y0<=down.y0)
    }
    for(let anchor=192;anchor<240;anchor+=3){
      const pools=surfaces(game,anchor,profile).filter(t=>t.id==='river')
      assert.equal(pools.length,1)
      assert.equal(pools[0].s,216)
    }
  }
})

test('the opening pool ends in solid rock before the exposed bend, even without the secret hall',()=>{
  const assets={waves:new T.Texture(),surface:{soil:new T.MeshBasicMaterial()}} as unknown as Assets
  const mesh=valleyPool(assets)
  const {position,uv}=mesh.geometry.attributes
  const rim:T.Vector3[]=[]
  for(let i=0;i<position.count;i++){
    if(uv.getY(i)===1)rim.push(new T.Vector3().fromBufferAttribute(position,i))
  }
  assert.ok(rim.length>2)
  for(const seed of [2,10])for(const detail of [18,32]){
    const game=new Sim(seed),track=new Track(game),root=new T.Group(),batch=new Batch(root,track)
    batch.add('valleyPool',mesh,1,false)
    batch.add('ruinBank',escarpment(assets,437,detail,12),3,false)
    batch.add('gorgeRiver',new T.Mesh(new T.PlaneGeometry()),1,false)
    const matrix=(id:string)=>{
      const object=root.getObjectByName(id) as T.InstancedMesh
      assert.equal(object.count,1)
      const m=new T.Matrix4()
      object.getMatrixAt(0,m)
      return m
    }
    for(const vault of [-100,144])for(const anchor of [144,165,174,189]){
      game.vault=vault
      populate(anchor,game,track,{begin(){batch.begin()},end(){batch.end()},slope(){},
        put(id,...args){if(root.getObjectByName(id))batch.put(id,...args)}
      },detail===18?0:3,[])
      const surface=matrix('valleyPool'),below=matrix('gorgeRiver').invert()
      const bank=root.getObjectByName('ruinBank')!
      const ray=new T.Raycaster()
      for(const point of rim){
        const edge=point.clone().applyMatrix4(surface)
        near(edge.z,anchor-144)
        ray.set(new T.Vector3(edge.x,5,edge.z),new T.Vector3(0,-1,0))
        const rock=ray.intersectObject(bank)[0]
        assert.ok(rock&&rock.point.y>edge.y+.05,'unsupported rim at '+edge.x)
        const bed=edge.applyMatrix4(below)
        assert.ok(Math.abs(bed.x)<.5&&Math.abs(bed.y)<.5)
      }
      for(let d=144;d<=192;d+=3){
        const p=track.at(d).applyMatrix4(below)
        assert.ok(Math.abs(p.x)<.5&&Math.abs(p.y)<.5)
      }
    }
  }
})
