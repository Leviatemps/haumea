import {PlaneGeometry} from 'three'
import {at} from './avenue'

export function ribbon(mid:number,depth:number){
 const q=at(mid)
 const n=Math.ceil(depth/.68),geo=new PlaneGeometry(19,depth,12,n)
 const pos=geo.attributes.position,uv=geo.attributes.uv
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),s=mid+depth*(.5-Math.floor(i/13)/n)
   const a=at(s,x),dx=a.x-q.x,dz=a.z-q.z
   pos.setXY(i,dx*Math.cos(q.a)-dz*Math.sin(q.a),dz*Math.cos(q.a)+dx*Math.sin(q.a))
   uv.setXY(i,x/8,s/8)
 }
 return {n,geo}
}
