import {radius,grade,length} from '../sim/spiral'
import {RULES} from '../sim/course'
import {ledge} from './terrain'
import type {Batch} from './track'
import type {Assets} from './assets'

export const tile=(a:number,b:number,lane:number)=>'coil_'+a+'_'+b+'_'+lane

export function installAncients(batch:Batch,assets:Assets){
  // Bend the paving, gold inlay and underside around exactly the same
  // centre as pickups. Both ends of every taper share a radial seam.
  for(const [a,b] of [[0,0],[0,.5],[.5,1],[1,1],[1,.5],[.5,0],[0,1],[1,0]]){
    for(const lane of a||b?[-1,0,1]:[0]){
      const mesh=ledge(assets,a,b),g=mesh.geometry,p=g.attributes.position
      for(let i=0;i<p.count;i++){
        const d=-p.getZ(i),theta=d/radius
        const x=p.getX(i)+lane*RULES.lane*(a+(b-a)*(.5+d/3))
        p.setXYZ(i,radius-(radius-x)*Math.cos(theta),p.getY(i)-grade*d,-(radius-x)*Math.sin(theta))
      }
      g.computeVertexNormals()
      batch.add(tile(a,b,lane),mesh,a||b?10:56,false)
    }
  }
}

type Draw=Pick<Batch,'put'|'slope'>
export function tower(b:Draw,start:number,low:boolean){
  b.put('pillar',start,radius,-39,0,6.1,7.6,6.1)
  b.put('idol',start,radius,15,0,2.1)
  // Keep the outer landscape fixed for both laps and clear of the two tangents.
  for(const u of [4,20,31,42,53,64,80]){
    const at=start+u,base=u*grade-46,top=46+Math.cos(u)*9
    b.put('bank',at,-20,base,0,9,top,12)
    b.put('bank',at,-14,base,0,6,top*.62,10)
    b.put('palmLOD',at,-13,base+top*.62-1.6,u,1.35)
    if(u===31||u===53){
      b.put('temple',at,-19,base+top-3,1.3,.53)
    }else{
      b.put('fall',at,-10.8,base+top*.5,1.45,9,top,1)
      b.put('mist',at,-10,base+14,1.45,15,12,1)
    }
  }
  for(let n=0;n<12;n++){
    const at=start+n*7
    b.put('pillar',at,6.86,-37+n*7*grade,0,.87,6.6,.87)
    for(const y of [6,-6.6,-19.2]){
      b.put('vine',at,5.98,y+n*7*grade,0,1.35)
      if(!low)b.put('plantLOD',at,6.24,y+n*7*grade-.6,n,1.45)
    }
  }
}
export function wonder(b:Draw,s:number,index:number,d:number,low:boolean){
  if(index===1){
    const u=d-36
    if(u>=0&&u<length){
      b.put(u<84?'sunPennant':'tidePennant',s,-3.35)
      b.put('pier',s,-3.35,-.06,0,.17,.13,.34)
    }else{
      b.put('pier',s,-5.7,-.05,0,.57,.34,1.53)
      b.put('palmLOD',s,-5.55,-.63,d,1.24)
      b.put('plantLOD',s,-4.16,-.58,d,1.35)
      if(d===18||d===222)b.put('gate',s)
    }
    return
  }
  if(index===0){
    // Separate terraces and open views between the aerial walkways.
    const side=d%48<24?1:-1
    for(const sign of [-1,1]){
      if(sign!==side&&d%24!==6)continue
      const x=sign*7.9
      b.put('pier',s,x,-.06,0,.91,.32,1.86)
      b.put('bank',s,x,-3.68,0,4.27,3.54,4.09)
      b.put('fernLOD',s-1,sign*4.25,-.28,d,1.3)
      b.put('bloom',s-1.6,sign*4.08,-.24,d,1.19)
      b.put('palmLOD',s,x,-.65,sign*d,1.15)
      b.put('plantLOD',s,sign*4.83,-.59,d,1.35)
      b.put('vine',s,sign*3.13,-.45,0,1.33)
      if(!low)b.put('flowers',s,sign*4.3,-.56,d,1.55)
      if(d%48===6)b.put('fall',s,sign*5.8,-12,-sign*1.16,5.4,24,1)
      if(d%48===30)b.put('idol',s,x,-.6,-sign*.94,1.14)
    }
    return
  }
  if(index===2){
    for(const sign of [-1,1]){
      b.put('bank',s,sign*9,-6,0,5.9,6.1,13)
      b.put('pier',s,sign*5,-.05,0,.33,.32,1.1)
      b.put('vine',s,sign*3.86,-.52,0,1.1)
      b.put('pillar',s,sign*5,-.51,0,1.15,1.5,1.15)
      b.put('palmLOD',s,sign*8,-.4,d,1.23)
      if(d===78||d===174){
        b.put('fall',s,sign*6.9,3,0,7.2,21,1)
        b.put('mist',s,sign*4.5,.9,0,8,4,1)
        b.put('idol',s+8,sign*6.9,-1,-sign*.6,1.32)
      }
    }
    if(d===90||d===186)b.put('gate',s)
  }
}
