import {MathUtils} from 'three/webgpu'
import type {Item,Sim} from '../sim'
import type {Batch} from './track'
import type {Transfer} from '../sim/transfer'

// Compute the mesh and its halo together in track coordinates. Distance, not
// frame count, keeps the flight synchronized with boosts, banking and jumps.
export function drawPrize(
  b:Pick<Batch,'put'>,sim:Pick<Sim,'s'|'x'|'y'|'pose'>,o:Item,time:number,
  fx:boolean,vehicle:Transfer=null,x=o.x,y=o.y
){
  const k=o.kind,coin=k==='coin'
  let s=o.s
  y+=.063*Math.sin(3.7*time-o.s*.66)
  if(o.pullFrom!==undefined){
    const f=1-MathUtils.smoothstep(o.s-sim.s,0,o.pullFrom)
    const feet=(vehicle?.flight?Math.max(sim.y,vehicle.jump):sim.y)+(vehicle?.seat??0)
    const reach=sim.pose==='slide'||sim.pose==='roll'?.52:.95
    x=MathUtils.lerp(x,sim.x,f)
    y=MathUtils.lerp(y,feet+reach,f)
    s=MathUtils.lerp(s,sim.s,.55*f)
  }
  b.put('item_'+k,s,x,y,(coin?.91:.58)*Math.sin(time*2.7-o.s*.46),1,1,1,0,.07*Math.sin(time*3+o.s))
  if(fx)b.put('glow_'+k,s+.15,x,y,0,coin?1.43:2.1)
}
