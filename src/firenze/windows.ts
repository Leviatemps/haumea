import {random} from './paint'
import {center,level,split} from './course'
import type {Cloth} from './silk'

// Rows run downwards from the eaves. Both the plaster atlas and the
// figures use this plan, so a head can never appear over a closed shutter.
const elevations=[
 ['OCA','COO','AOC','COC'],
 ['CAO','OAC','OCO','ACO'],
 ['OOC','ACO','COA','OCC'],
 ['ACO','OCC','OAO','COO']
]
export const windowState=(finish:number,row:number,col:number)=>elevations[finish][row][col]
// Reserve one open bay per row for actual hinged shutters. The plaster
// map must leave those jambs bare, even while the wooden leaves move.
export const hingedBay=(finish:number,row:number)=>elevations[finish][row].lastIndexOf('O')
export type WindowSeat={x:number,y:number,s:number,nx:number,id:number,width:number,height:number,hinged:boolean}
type House={x:number,y:number,s:number,w:number,h:number,d:number,finish:number,side:number,balcony:boolean}
type Box=(x:number,y:number,s:number,w:number,h:number,d:number,tint:number,tex?:number,rx?:number,ry?:number,rz?:number)=>void
const dyes=[0xfff7e5,0xfff3d9,0xccddd6,0xb5cbd6,0xda927a,0xe9c687,0xeddfc2]
const timber=0x663e2a,iron=0x392c25

// A few higher houses put windows at eye level along the rooftop route.
// Do not consume any random numbers from the city or obstacle generators.
export function residentialHeight(s:number,side:number,top:number){
 if(side===-1&&s===22)return 7.8
 if(side===1&&s===42)return 7.3
 if(side===-1&&s===52)return 4.65
 if(side===1&&s===122)return 6.1
 if((s===502||s===542)&&side===-1||s===512&&side===1)return 5.85
 return top
}

export function furnish(house:House,box:Box,clothes:Cloth[],seats:WindowSeat[]){
 const {x,y,s,w,h,d,finish,side,balcony}=house
 const edge=x-side*w*.5,road=level(s)
 const clearance=(u:number,at:number)=>side*(u-center(at))-5*split(at)
 if(h<10||y-road<2.75||clearance(edge,s)>17)return
 const seed=Math.imul(s*2+side,0x71e0416d)>>>0
 const r=random(seed)
 const first=s===22&&side===-1,second=s===42&&side===1
 // A gable is only dressed if the preceding building cannot cover it.
 const front=first||second||s===52&&side===-1||s===122&&side===1
 const nx=front?0:-side,nz=front?1:0
 const faceX=front?x:edge,faceS=front?s-d*.5:s
 const width=front?w:d,unit=width/512
 const xx=(along:number,out:number)=>faceX+nz*along+nx*out
 const station=(along:number,out:number)=>faceS+nx*along-nz*out
 function block(along:number,Y:number,out:number,length:number,height:number,depth:number,c:number,tilt=0){
   box(xx(along,out),Y,station(along,out),length,height,depth,c,0,0,nx*Math.PI/2,tilt)
 }
 const ad=clearance(edge,s)
 if(ad<4.64||[-4,4].some(dz=>clearance(edge,s+dz)<4.58))return
 // Along the Arno, raised shops and the coping on top of the
 // ground-floor masonry cover the lower part of some elevations.
 const quay=s>=1500&&s<2000&&side<0
 const market=s>=207&&s<390&&side<0
 const minHeight=quay?2.59:market?3.12:.12
 const rows=[0,1,2].filter(j=>{
   const high=y-h*(142+192*j)/768-road
   return high>minHeight&&high<7.7&&(!balcony||front||j!==0)
 })
 if(!rows.length)return
 const row=first||second?0:rows[Math.floor(rows.length*r())]
 const sill=(j:number)=>y-h*(142+192*j)/768
 const near=ad<10.5
 const actor=first||s===122||!second&&r()<(near?.44:.18)
 const line=second||!first&&r()<(near?.38:.22)
 let occupied=-1
 if(actor){
   const choices=[0,1,2].filter(i=>windowState(finish,row,i)==='O')
   const col=front?(side<0?choices[choices.length-1]:choices[0]):choices[Math.floor(r()*choices.length)]
   const at=(col-1)*156*unit,base=sill(row)
   const pos=station(at,0)
   if(!seats.some(o=>Math.abs(o.s-pos)<13)){
     // The front lip hides the bottom of the bust even on flat walls.
     block(at,base-.077,.095,94*unit,.18,.49,0x986c50)
     block(at,base+.008,.101,98*unit,.087,.54,0xffdfae)
     for(const k of [-1,1])block(at+k*30*unit,base-.194,.076,.114,.24,.31,0xb58965)
     seats.push({x:xx(at,0),y:base+.05,s:pos,nx,id:seed,hinged:col===hingedBay(finish,row),width:68*unit,height:108*h/768})
     occupied=row
   }
 }
 if(!line)return
 const other=rows.filter(j=>j!==occupied&&sill(j)-road>1.48)
 if(!other.length)return
 const j=other[Math.floor(r()*other.length)]
 const start=sill(j)+.32+r()*.56
 // The piers between the windows, not the glass, support both brackets.
 const left=-(r()<.32?.155:.416)*width
 const span=(left<-.3*width&&r()<.42?.155:.416)*width-left
 const pieces=2+Math.floor(r()*4),step=span/pieces
 const depth=.56+r()*.19
 const sag=.16+r()*.17
 const height=(t:number)=>start-4*t*(1-t)*sag
 for(const a of [left,left+span]){
   block(a,start,depth*.5,.087,.10,depth+.19,timber)
   block(a,start-.095,.062,.141,.46,.12,iron)
   block(a,start,depth,.113,.132,.093,iron)
 }
 // Each hem hangs from the same chord as its two pegs.
 for(let i=0;i<pieces;i++){
   const a=left+(i+.5)*step,Y0=height(i/pieces),Y1=height((i+1)/pieces)
   const mid=(Y0+Y1)*.5,slope=(Y1-Y0)/step
   block(a,mid,depth,Math.hypot(step,Y1-Y0)+.02,.03,.03,timber,Math.atan(slope))
   if(pieces>3&&i!==0&&r()<.21)continue
   const size=Math.min(step*.88,.58+r()*1.23),length=Math.min(.68+r()*1.1,mid-road-.33)
   const piece:Cloth={x:xx(a,depth),y:mid,s:station(a,depth),w:size,h:length,
     side:!!nx,pattern:8+Math.floor(r()*4),dye:dyes[Math.floor(r()*dyes.length)],
     slope:(nx||1)*slope*size/length}
   clothes.push(piece)
   for(const k of [-1,1]){
     const pin=k*size*.43
     block(a+pin,mid+pin*slope,depth,.049,.135,.063,0x9d673d)
   }
 }
}
