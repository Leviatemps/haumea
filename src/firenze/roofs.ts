import * as T from 'three'
import {ease,level,makeRoute,offset} from './course'
import {paint,random} from './paint'

// The tiles, courier and collectibles share the same ridge and fall.
export function roofWeight(s:number){
 return ease(s,0,8)-ease(s,146,154)+ease(s,452,460)-ease(s,576,584)
}
export function ridge(s:number){
 return roofWeight(s)*(.56*Math.sin(s*.154)+.22*Math.sin(s*.31))
}
export function fall(s:number,x:number){
 return roofWeight(s)*(.145+.047*Math.sin(s*.15))*Math.abs(x)
}
export function ground(s:number,x:number){
 return level(s)+ridge(s)-fall(s,x)
}

// A tapered clay pantile with a projecting lip, open channel and baked
// occlusion around the overlap. Its local +X axis points down the roof.
export function pantile(distant=false,chipped=false){
 const pos:number[]=[],uv:number[]=[],rgb:number[]=[],index:number[]=[]
 const n=distant?3:5
 const courses=distant?[[0,.006,.58],[.25,.012,1],[1,.035,.91]]:[[0,.006,.56],[.09,.009,.92],[.94,.035,1],[1,.033,.89],[1,-.002,.46]]
 courses.forEach(([u,h,c],i)=>{
   for(let j=0;j<=n;j++){
     const a=j/n,z=(a-.5)*(.328+u*.013)
     const y=Math.pow(Math.sin(Math.PI*a),.82)*.077
     const chip=chipped&&u>.93?(j===1?.169:j===2?.087:j===4?.054:0):0
     pos.push(.486*u-chip,y+h-chip*.26,z)
     uv.push(u,a)
     const ao=c*(.78+y*3)
     rgb.push(ao,ao,ao)
     const v=i*(n+1)+j
     if(i&&j)index.push(v-n-2,v-n-1,v,v,v-1,v-n-2)
   }
 })
 const g=new T.BufferGeometry()
 for(const [name,arr,k] of [['position',pos,3],['uv',uv,2],['color',rgb,3]] as const)
   g.setAttribute(name,new T.Float32BufferAttribute(arr,k))
 g.setIndex(index);g.computeVertexNormals()
 return g
}
// Damage occurs in small irregular patches on the slopes. Preserve the
// crown, the jump lips and a continuous timber bed under each missing cap.
const breaks=[
 [11.4,-1.62,1,.71],[19.1,2.52,.62,.94],[39.7,1.08,.76,.58],[55,-2.61,.64,1.16],
 [78.1,1.52,.94,.87],[104.2,-1.38,.67,.85],[119.3,2.53,.81,.82],[142,-2.12,.87,.91],
 [466.4,1.76,.7,.62],[484.2,-2.1,1.11,.88],[508.8,-1.16,.65,.79],[535.4,2.5,.75,1.01],[571,1.66,.84,.83]
]
export function brokenCourse(s:number,x:number){
 if(Math.abs(x)<.57)return false
 for(const [at,u,w,d] of breaks){
   if(Math.abs(s-at)>1.4)continue
   if(((x-u)/w)**2+((s-at)/d)**2<.89+.31*Math.sin(s*9+x*8))return true
 }
 return false
}
export function smokeStain(s:number,x:number,stacks:{s:number,x:number}[]){
 let darkest=0
 for(const f of stacks){
   const z=s-f.s
   if(Math.abs(z)>2.6)continue
   const u=x-f.x-.28*z
   darkest=Math.max(darkest,1-ease(.7*u*u+z*z*(z>0?.36:.74),.13,2.4))
 }
 return 1-.64*darkest
}
export function roofs(scene:T.Scene,receive:((mat:T.MeshLambertMaterial)=>void)|undefined,
 stacks:{s:number,x:number}[],expose:(s:number,x:number)=>void){
 const rng=random(371)
 const clay=paint(256,192,p=>{
   p.fillStyle='#ffecdb';p.fillRect(0,0,256,192)
   for(let i=0;i<620;i++){
     p.fillStyle=i%4?'#5c240e1a':'#fff4c29c'
     p.beginPath();p.ellipse(rng()*256,rng()*192,rng()*13,rng()*4,rng(),0,7);p.fill()
   }
   for(let i=0;i<120;i++){
     p.fillStyle=i%3?'#3c271932':'#b6995c66'
     p.fillRect(rng()*256,rng()*192,rng()*2,rng()*3)
   }
   const patina=p.createLinearGradient(0,0,256,0)
   patina.addColorStop(0,'#2a17197a');patina.addColorStop(.28,'#4825140e')
   patina.addColorStop(.92,'#ffdea715');patina.addColorStop(.96,'#ffeea27d');patina.addColorStop(1,'#4820148c')
   p.fillStyle=patina;p.fillRect(0,0,256,192)
 },39)
 const mat=new T.MeshLambertMaterial({map:clay,vertexColors:true,side:T.DoubleSide})
 const wear=random(173)
 const worn=paint(256,192,p=>{
   p.drawImage(clay.image,0,0)
   for(let j=0;j<2;j++){
     p.beginPath()
     p.moveTo(257,38+j*89)
     for(let i=1;i<=13;i++)p.lineTo(257-i*11,38+j*89+Math.sin(i*.68)*15+wear()*14)
     p.strokeStyle='#f9b88288';p.lineWidth=6;p.stroke()
     p.strokeStyle='#321912dc';p.lineWidth=3.5;p.stroke()
   }
   for(let i=0;i<620;i++){
     const x=wear()*256,y=wear()*192
     if(y>32+18*Math.sin(x*.064)&&y<144+24*Math.cos(x*.04)&&x>39)continue
     p.fillStyle=['#354024aa','#7881379a','#a7aa579e','#60451db0'][i%4]
     p.beginPath();p.arc(x,y,wear()*10,0,7);p.fill()
   }
 },15)
 const aged=new T.MeshLambertMaterial({map:worn,vertexColors:true,side:T.DoubleSide})
 receive?.(mat);receive?.(aged)
 const shape=pantile(),chip=pantile(false,true),far=pantile(true),temp=new T.Object3D()
 const shades=[0xc56443,0xc96a49,0xc98058,0xb05d47,0xdf875c,0xbd6042,0xdf966e,0xc96642]
 const gaps=makeRoute().filter(o=>o.kind==='gap')
 const groups:{at:number,mesh:T.InstancedMesh}[]=[]
 for(let a=-12;a<584;a+=8){
   if(a>=154&&a+8<=452)continue
   const clean=new T.InstancedMesh(shape,mat,24*21)
   const weathered=new T.InstancedMesh(chip,aged,24*21)
   clean.count=weathered.count=0
   const tile=(x:number,y:number,s:number,rx:number,ry:number,rz:number,sx:number,sz:number)=>{
     const mid=x+Math.sign(x)*.229
     if(brokenCourse(s,mid)){expose(s,mid);return}
     const edge=Math.abs(x)>2.7
     // Broken edges cluster below chimney stacks and around old repairs.
     const stain=Math.sin(s*.81+x*.8)+.68*Math.cos(x*3.1-s*.43)+.4*Math.cos(s*1.35)
     const repair=stain< -1.32
     const moss=!repair&&wear()<(edge?.15:.033)+.72*ease(stain,.62,1.52)
     const mesh=moss?weathered:clean
     const wobble=x===0?0:(wear()-.5)*(moss?.184:.049)
     const loose=moss&&x!==0&&wear()<.35
     temp.position.set(x,y+(loose?.022:0),-s+wobble*.49)
     temp.rotation.set(rx,ry+wobble,rz+(loose?.096:0),'XYZ')
     temp.scale.set(sx,.86+rng()*.23,sz);temp.updateMatrix()
     mesh.setMatrixAt(mesh.count,temp.matrix)
     mesh.setColorAt(mesh.count++,new T.Color(repair?(wear()<.55?0xdb9067:0xd68152):shades[Math.floor(rng()*shades.length)]).multiplyScalar(smokeStain(s,mid,stacks)*(moss?.66:1-.23*ease(stain,.34,1.51))))
   }
   for(let j=0;j<24;j++){
     const s=a+(j+.5)/3
     if(s<0||s>=584||s>154&&s<452||gaps.some(o=>Math.abs(o.s-s)<1))continue
     const pitch=Math.atan((ridge(s+.5)-ridge(s-.5)))
     for(const side of [-1,1]){
       const slope=Math.atan(fall(s,1))
       for(let row=0;row<10;row++){
         const x=side*(.04+row*.457+rng()*.01)
         const angle=Math.atan(ground(s+.5,x)-ground(s-.5,x))
         tile(x,ground(s,x)-.119+rng()*.016,s,angle,side===1?0:Math.PI,-slope,1,.998)
       }
     }
     tile(0,ridge(s)-.091,s+.17,pitch,-Math.PI/2,0,.736,1.14)
   }
   for(const mesh of [clean,weathered]){
     if(!mesh.count)continue
     mesh.receiveShadow=true;mesh.computeBoundingSphere()
     scene.add(mesh);groups.push({at:a+4,mesh})
   }
 }
 return (s:number)=>{
   for(const g of groups){
     const shift=offset(g.at,s)
     g.mesh.position.z=-shift
     g.mesh.visible=g.at+shift>=s-10&&g.at+shift<s+62
     // Retain every tile and its colour beyond the near field.
     if(g.mesh.visible)g.mesh.geometry=g.at+shift-s>18?far:g.mesh.material===aged?chip:shape
   }
 }
}
