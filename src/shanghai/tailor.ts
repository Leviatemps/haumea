import * as T from 'three'
import {random} from './materials'

// Three seamlessly repeating threads in one small texture. Mipmaps filter
// the weave at street distances instead of flickering on a moving sleeve.
let sampler:T.DataTexture|undefined
export function threadMap(){
 if(sampler)return sampler
 const n=256,rgba=new Uint8Array(n*n*4),r=random(937)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=i*Math.PI/128,y=j*Math.PI/128
   const slub=14*(r()+r()-1)+7*Math.cos(x*7+y*13)
   const cotton=132+slub+29*Math.cos(x*65)*Math.sin(y*73)+14*Math.sin(y*31)
   const knit=129+slub+33*Math.cos(x*32+Math.sin(y*24))+21*Math.sin(y*64+2*Math.cos(x*32))
   const shell=135+slub*.6+13*Math.cos(y*89)-38*(Math.sin(x*16)>.95?1:0)
   rgba.set([cotton,knit,shell,255],(j*n+i)*4)
 }
 sampler=new T.DataTexture(rgba,n,n)
 sampler.wrapS=sampler.wrapT=T.RepeatWrapping
 sampler.generateMipmaps=true
 sampler.minFilter=T.LinearMipmapLinearFilter;sampler.magFilter=T.LinearFilter
 sampler.needsUpdate=true
 return sampler
}

// Continuous straps in the same rest frame as the coat, over both shoulders
// and back under the arms. The shell, outer pocket and binding use one draw.
function pack(){
 const xyz:number[]=[],tri:number[]=[],tint:number[]=[]
 const n=12
 function section(rows:number[][]){
   for(const [j,[x,y,z,w,h,d,value]] of rows.entries()){
     const start=xyz.length/3
     for(let i=0;i<n;i++){
       const t=i*2*Math.PI/n,c=Math.cos(t),s=Math.sin(t)
       xyz.push(x+w*c,y+h*s,-z-d*s)
       tint.push(value,value,value)
       if(j){
         const a=start+i,b=start+(i+1)%n
         tri.push(a-n,b-n,a,b-n,b,a)
       }
     }
   }
 }
 for(const k of [-1,1]){
   section([
     [.178*k,1.016,.103,.023,0,.012,.51],[.156*k,1.103,.146,.023,0,.011,.64],
     [.131*k,1.222,.163,.024,0,.011,.93],[.124*k,1.337,.141,.025,0,.012,.92],
     [.126*k,1.413,.083,.025,.009,.006,1.09],[.132*k,1.437,.009,.024,.011,0,1.07],
     [.131*k,1.411,-.091,.025,.009,-.008,.96],[.137*k,1.292,-.193,.027,0,-.013,.84]
   ])
 }
 for(const pocket of [false,true]){
   const z=pocket?-.292:-.207,w=pocket?.131:.176,h=pocket?.18:.39,d=pocket?.044:.099
   section([[0,.988,z,.04,0,.019,.43],[0,1.011,z,w*.94,0,d*.79,.69],
     [0,1.038,z,w,0,d,.94],[0,.975+h,z,w,0,d,.82],[0,.986+h,z,w,0,d,.51],
     [0,.996+h,z,w,0,d,1.11],[0,1.029+h,z,w*.77,0,d*.82,.93],[0,1.046+h,z,.006,0,.005,.78]])
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
 g.setAttribute('cut',new T.BufferAttribute(new Float32Array(xyz.length/3).fill(-1),1))
 g.setIndex(tri);g.computeVertexNormals()
 return g
}
export const travelPack=pack()
