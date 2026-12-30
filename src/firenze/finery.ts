import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Small relief details are combined once in bone space. Rings are described
// in metres from the eye plane, or in the local frame of the collar.
type Point=[number,number,number]
type Row=[number,number,number,number,number?,number?]
export type Model='courier'|'merchant'|'florentine'
const tau=2*Math.PI
function metalwork(){
 const parts:T.BufferGeometry[]=[]
 const tint=new T.Color()
 function add(g:T.BufferGeometry,dye:number,grain=0){
   const p=g.attributes.position
   const c=new T.BufferAttribute(new Float32Array(p.count*3),3)
   tint.setHex(dye)
   for(let j=0;j<p.count;j++){
     const a=1+grain*Math.sin(315*p.getX(j)+59*p.getY(j)+208*p.getZ(j))
     c.setXYZ(j,tint.r*a,tint.g*a,tint.b*a)
   }
   g.deleteAttribute('uv');g.setAttribute('color',c);parts.push(g)
 }
 function cord(points:Point[],width:number,dye:number,sides=5){
   const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
   add(new T.TubeGeometry(path,points.length+3,width,sides),dye,.16)
 }
 function jewel(x:number,y:number,z:number,r:number,dye:number,elongate=1){
   add(new T.SphereGeometry(r,8,6).scale(1,elongate,1).translate(x,y,z),dye)
 }
 function shell(rows:Row[],n=48){
   const pos:number[]=[],tri:number[]=[],color:number[]=[]
   rows.forEach(([y,w,d,dye,shift=0,fold=0],j)=>{
     for(let i=0;i<n;i++){
       const a=tau*i/n
       const pleat=Math.sin(13*a+11*y+.31*Math.cos(5*a))
       const r=1+pleat*fold
       const x=Math.sin(a)*w*r
       pos.push(x+shift,y-.087*x+.003*Math.cos(3*a),d*r*Math.cos(a))
       tint.setHex(dye).multiplyScalar(1+fold*pleat*4)
       color.push(tint.r,tint.g,tint.b)
       if(j){
         const k=(j-1)*n+i,l=(j-1)*n+(i+1)%n
         tri.push(k,l,k+n,l,l+n,k+n)
       }
     }
   })
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('color',new T.Float32BufferAttribute(color,3))
   g.setIndex(tri);g.computeVertexNormals();parts.push(g)
 }
 return {cord,jewel,shell,bake:()=>mergeGeometries(parts)}
}
const gold=0xc58a42,pearl=0xffe6c6
export function headdress(role:Model){
 const {cord,jewel,shell,bake}=metalwork()
 const lady=role==='florentine',boy=role==='courier'
 // Tapered layered waves, with several thinner strands catching the light.
 for(let i=-9;i<=9;i++){
   const a=i*.182
   const h=lady?.105:boy?.116:.131
   const fall=h*(1-.39*(Math.abs(i)/9)**4)+.011*Math.cos(i*13.8)
   const points:Point[]=[]
   for(let j=0;j<=9;j++){
     const t=j/9,r=.093+.015*Math.sin(t*3)-.009*t*t
     const f=a+.06*Math.sin(t*6+i*.5)
     points.push([r*Math.sin(f),.076-fall*t,-.012-r*Math.cos(f)])
   }
   const shade=boy?[0x2d1a17,0x462419,0x39211b]:lady?[0x673622,0x502719,0x512c1b]:[0x372520,0x453531,0x544438]
   cord(points,.0135,shade[(i+9)%3],6)
   cord(points.map(([x,y,z])=>[x*1.115,y,z*1.103]),.0024,shade[(i+10)%3])
 }
 if(lady){
   // Two ribbons cross at the nape, around a coiled plait.
   for(let k=0;k<3;k++){
     const braid:Point[]=[]
     for(let j=0;j<=54;j++){
       const a=j*tau/54,b=a*9+k*tau/3,r=.052+.008*Math.cos(b)
       braid.push([r*Math.sin(a),.037+r*Math.cos(a),-.13+.011*Math.sin(b)])
     }
     cord(braid,.013,k===2?0x84472c:0x502518,6)
   }
   const circlet:Point[]=[]
   for(let j=-22;j<=22;j++){
     const a=j*Math.PI/22
     const x=.116*Math.sin(a),y=.084+.022*Math.cos(a)-.009*Math.cos(2*a),z=.122*Math.cos(a)-.007
     circlet.push([x,y,z])
     jewel(x,y+.005,z,.005,j%3===0?gold:pearl)
   }
   cord(circlet,.005,gold)
   for(const k of [-1,1]){
     jewel(k*.098,-.034,.009,.006,gold)
     jewel(k*.098,-.047,.009,.006,pearl,1.52)
   }
 }else{
   const dye=boy?0x233666:0x552130,edge=boy?0x111f38:0x29121a
   shell([[.052,.085,.091,edge],[.056,.114,.12,edge],[.06,.116,.123,gold],
    [.064,.116,.122,edge],[.074,.12,.124,dye],[.079,.121,.125,gold],
    [.082,.121,.125,edge],[.09,.135,.134,dye,.004,.014],
    [.112,.151,.142,dye,boy?.019:-.012,.037],
    [.145,.144,.139,dye,boy?.026:-.023,.043],
    [.17,.097,.109,dye,boy?.024:-.017,.032],[.174,.033,.036,dye,.011,.029],[.17,0,0,dye]])
   const x=boy?-.093:.094
   jewel(x,.086,.093,.017,gold)
   jewel(x,.086,.101,.012,boy?0xa1211b:0x09655f)
   for(let j=0;j<10;j++)jewel(x+.014*Math.sin(j*tau/10),.086+.014*Math.cos(j*tau/10),.102,.003,pearl)
 }
 return bake()
}
export function shoulderCape(){
 const {shell,bake}=metalwork()
 shell([[-.103,.246,.199,0x151d3e,0,.022],[-.094,.254,.201,gold,0,.021],
   [-.088,.255,.202,0x233870,0,.02],[-.061,.252,.198,0x1b2f63,0,.032],
   [-.011,.209,.183,0x2d4777,0,.038],[.016,.156,.148,0x15244a,0,.03],
   [.028,.128,.116,gold,0,.019],[.035,.119,.113,0x212e51],[.029,.073,.077,0x14203d]],64)
 return bake()
}
export function ornamentMaterial(){
 return new T.MeshStandardMaterial({roughness:.65,vertexColors:true,side:T.DoubleSide})
}
