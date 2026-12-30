import * as T from 'three'
import {paint,random} from './paint'

// Four small cutouts shared by the entire city. Draw the shaded side of each
// leaf first, then its sunlit fold. Coarse mip levels keep a continuous crown.
export function leafAtlas(){
 const r=random(9715)
 const map=paint(512,512,p=>{
   for(let tile=0;tile<4;tile++){
     const pine=tile===3,olive=tile===2
     p.save()
     p.translate(tile%2*256,Math.floor(tile/2)*256)
     p.beginPath();p.rect(4,4,248,248);p.clip()
     const tone=(v:number)=>{
       const n=Math.min(255,Math.round(v))
       return 'rgb('+n+','+n+','+Math.round(n*(olive?1:.87))+')'
     }
     function twig(x:number,y:number,u:number,v:number,t:number,w:number){
       p.strokeStyle=pine?'#95927c':'#796346'
       p.lineWidth=w
       p.beginPath();p.moveTo(x,y);p.lineTo(u,v);p.stroke()
       const base=Math.atan2(v-y,u-x)
       for(let j=0;j<t;j++){
         const k=(j+.6)/t,side=j%2?1:-1
         const len=(pine?15:olive?28:31)*(.65+.52*r())*(1.16-.33*k)
         const a=base+side*((pine?.26:.48)+.62*r())*(1.4-.74*k)
         const h=len*(pine?.17:olive?.141:.282),light=153+78*r()+29*k
         p.save()
         p.translate(x+(u-x)*k,y+(v-y)*k);p.rotate(a)
         p.fillStyle=tone(light*.81)
         p.beginPath();p.moveTo(0,0)
         p.bezierCurveTo(.36*len,-1.47*h,.72*len,-1.17*h,len,-h*.23)
         p.bezierCurveTo(.6*len,1.3*h,.37*len,1.16*h,0,0);p.fill()
         p.fillStyle=tone(light)
         p.beginPath();p.moveTo(0,0)
         p.bezierCurveTo(.36*len,-1.47*h,.72*len,-1.17*h,len,-h*.23)
         p.lineTo(.5*len,-h*.13);p.fill();p.restore()
       }
     }
     const tip=122+r()*24
     twig(128,251,tip,39,22,4)
     const forks=pine?21:olive?15:12
     for(let i=0;i<forks;i++){
       const k=i/forks,sign=i%2?1:-1
       const x=128+(tip-128)*k*.8,y=228-159*k
       const u=x+sign*(68+31*r())*(1-.69*k*k),v=y-(25+48*r())*(1-.45*k)
       if(pine||olive){
         for(let j=1;j<=4;j++){
           const a=x+(u-x)*j/5,b=y+(v-y)*j/5
           twig(a,b,a+sign*(r()*31-8),b-21-19*r(),pine?10:5,1.7)
         }
       }
       twig(x,y,u,v,pine?20:14,2)
     }
     p.restore()
   }
 })
 map.anisotropy=1
 return map
}

// Each cluster is made of sprigs growing out from the branch. Surface
// normals follow the crown instead of the flat faces of the cutouts.
export function sprays(kind:'broad'|'olive'|'cypress',mobile:boolean,far=false){
 const r=random(795)
 const pos:number[]=[],colors:number[]=[],indices:number[]=[],uv:number[]=[],normals:number[]=[]
 const pine=kind==='cypress',olive=kind==='olive'
 const count=pine?(far?38:mobile?74:112):(far?8:mobile?15:23)
 for(let i=0;i<count;i++){
   const k=pine?(i+r())/count:(i*.75487766+.22)%1,a=i*2.39996+r()*.65
   const c=Math.cos(a),s=Math.sin(a)
   const light=(.82+.55*k)*(.86+.31*r())
   const axis=new T.Vector3(c,0,s),across=new T.Vector3(-s,0,c)
   const up=new T.Vector3(0,1,0)
   let root:T.Vector3,tip:T.Vector3,width:number
   if(pine){
     const taper=Math.pow(1-k,.43)*(.98+.13*Math.sin(k*4))
     root=new T.Vector3(.08*k*k,k*.87-.025,.045*Math.sin(k*6))
     tip=root.clone().addScaledVector(axis,taper*(.35+.125*r()))
     tip.y=Math.min(1.02,root.y+(.2+.126*r())*(1-.43*k))
     width=taper*(far?.47:.29)*(.76+.47*r())
     across.addScaledVector(axis,(r()-.5)*1.25).normalize()
   }else{
     const elevation=(k-.39)*2.65
     const dir=axis.clone().multiplyScalar(Math.cos(elevation)).addScaledVector(up,Math.sin(elevation))
     root=dir.clone().multiplyScalar(-.09)
     tip=dir.clone().multiplyScalar(.45+.16*r())
     tip.y-=olive?.09:.04
     across.applyAxisAngle(dir,(r()-.5)*2.8)
     width=(far?.38:.283)*(.73+.36*r())
   }
   const tile=pine?3:olive?2:i%2
   for(let j=0;j<4;j++){
     const end=j>=2,side=j%3?1:-1
     const v=(end?tip:root).clone().addScaledVector(across,width*side*(end?.84:1))
     const n=axis.clone().addScaledVector(up,pine?.42:end?.64+tip.y:.13).addScaledVector(across,.31*side).normalize()
     const shade=light*(end?1.39:.6)
     pos.push(v.x,v.y,v.z);normals.push(n.x,n.y,n.z)
     colors.push(shade,shade,shade*(end?.96:1.16))
     uv.push((tile%2+(side>0?.99:.01))*.5,(1-Math.floor(tile/2)+(end?.99:.01))*.5)
   }
   const b=i*4
   indices.push(b,b+1,b+2,b,b+2,b+3)
 }
 const geo=new T.BufferGeometry()
 for(const [name,data] of Object.entries({position:pos,normal:normals,color:colors,uv}))
   geo.setAttribute(name,new T.Float32BufferAttribute(data,name==='uv'?2:3))
 geo.setIndex(indices)
 return geo
}

// Taper the top, flare the foot and twist the grain along the limb.
export function limb(){
 const geo=new T.CylinderGeometry(.5,.5,1,7,4,true)
 const {position:p,uv}=geo.attributes
 for(let i=0;i<p.count;i++){
   const y=p.getY(i)+.5,a=Math.atan2(p.getX(i),p.getZ(i))
   // Rounded collars nest inside the parent limb, hiding both cut ends.
   const ring=Math.round(y*4)
   const scale=[0,1.04,.84,.71,0][ring]*(1+.1*Math.sin(5*a+2*y)+.089*Math.cos(3*a-y))
   p.setY(i,[-.5,-.443,0,.409,.5][ring])
   p.setX(i,p.getX(i)*scale+.093*Math.sin(y*Math.PI))
   p.setZ(i,p.getZ(i)*scale)
   uv.setXY(i,y,uv.getX(i)+.11*y)
 }
 geo.computeVertexNormals()
 return geo
}
