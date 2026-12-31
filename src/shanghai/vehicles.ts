import * as T from 'three'
import {Parts,cube,flat,glow} from './geometry'
import {paint} from './materials'

// Cross sections are measured along the wheelbase. Rounded corners, wheel wells
// and the shoulder crease are part of the continuous outer shell.
function coachwork(suv:boolean,windows:boolean){
 const vertex:number[]=[],tri:number[]=[]
 const row=(x:number,y:number,z:number)=>vertex.push(x,y,-z)
 const slices:number[][]=[]
 if(windows){
   slices.push([-1.66,.86,.906,.935],[-1.42,.85,.904,suv?1.39:1.115],[-1.13,.834,.904,suv?1.55:1.316],
     [-.82,.821,.9,suv?1.62:1.426],[-.32,.82,.898,suv?1.64:1.481],[.29,.819,.894,suv?1.62:1.448],
     [.57,.828,.892,suv?1.48:1.338],[1.046,.858,.887,1.057],[1.22,.85,.89,.92])
 }else{
   slices.push([-2.322,.46,.39,.69],[-2.3,.73,.302,.77],[-2.19,.88,.244,.858],[-1.98,.941,.204,.91])
   for(const k of [-1,1]){
     for(let i=0;i<=12;i++){
       const a=Math.PI*i/12,z=1.427*k-.383*Math.cos(a)
       slices.push([z,.963,.348+.393*Math.sin(a),.966-.041*Math.abs(z)])
     }
     if(k<0)slices.push([-.997,.937,.198,.942],[0,.927,.195,.938],[.997,.937,.198,.923])
   }
   slices.push([1.98,.938,.203,.822],[2.17,.862,.231,.75],[2.27,.735,.269,.697],[2.31,.45,.28,.652])
 }
 for(const [z,w,b,h] of slices){
   const f=h-b
   for(const k of [-1,1]){
     const side=windows?[[1,b],[.974,b+f*.23],[.912,b+f*.76],[.84,b+f*.936],[.71,h],[.34,h+.012]]:
       [[.935,b],[.999,b+f*.23],[.976,b+f*.55],[1,b+f*.79],[.962,b+f*.94],[.873,h],[.28,h+.018]]
     for(const [u,y] of k<0?side:side.reverse())row(k*w*u,y,z)
   }
 }
 const n=vertex.length/(3*slices.length)
 for(let i=0;i<slices.length-1;i++)for(let j=0;j<n;j++){
   const a=i*n+j,b=i*n+(j+1)%n
   tri.push(a,b,a+n,b,b+n,a+n)
 }
 for(let i=1;i<n-1;i++){
   const end=(slices.length-1)*n
   tri.push(0,i+1,i,end,end+i,end+i+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertex,3));g.setIndex(tri)
 g.computeVertexNormals()
 return g
}
const shells=[coachwork(false,false),coachwork(false,true),coachwork(true,true)]
const spokes=new T.CylinderGeometry(.5,.5,1,24)
const wheel=new T.TorusGeometry(.275,.071,7,24)
const hubs=new T.CircleGeometry(.227,24)
const lacquer=new T.MeshPhongMaterial({shininess:86,specular:0x858585})
export const glazing=new T.MeshPhongMaterial({shininess:97,specular:0x99aabc})
let wheelMat:T.MeshBasicMaterial,sign:T.MeshBasicMaterial
const plates:T.MeshBasicMaterial[]=[]
export function reflections(street:T.Texture){
 for(const mat of [lacquer,glazing]){
   const glass=mat===glazing
   mat.customProgramCacheKey=()=>glass?'sh-car-glass':'sh-car-body'
   mat.onBeforeCompile=shader=>{
     shader.uniforms.street={value:street}
     shader.fragmentShader='uniform sampler2D street;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
       vec2 st=vec2(atan(ray.x,ray.z)*.15915+.5,clamp(.24+ray.y,.018,.98));
       vec3 reflection=texture2D(street,st,1.3).rgb;
       reflection=mix(reflection,vec3(.62,.79,.96),smoothstep(.42,.71,ray.y));
       float rim=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
       outgoingLight=outgoingLight*${glass?'.65':'.92'}+reflection*(${glass?'.19':'.058'}+.22*rim);
       #include <opaque_fragment>
     `)
   }
 }
 wheelMat=new T.MeshBasicMaterial({map:paint(256,256,c=>{
   c.translate(128,128)
   c.fillStyle='#19202a';c.fillRect(-128,-128,256,256)
   for(let i=0;i<10;i++){
     c.rotate(Math.PI/5)
     c.fillStyle='#84919f';c.fillRect(-13,15,23,105)
     c.fillStyle='#e7e6da';c.fillRect(-11,21,6,96)
   }
   for(const [radius,color] of [[121,'#ced4d8'],[115,'#73787c'],[29,'#474e53'],[21,'#c6ccd1']] as const){
     c.strokeStyle=color;c.lineWidth=7;c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.stroke()
   }
 })})
 function text(bg:string,fg:string,label:string){
   return new T.MeshBasicMaterial({map:paint(320,92,c=>{
     c.fillStyle=bg;c.fillRect(0,0,320,92);c.fillStyle=fg;c.font='bold 64px sans-serif';c.textAlign='center';c.fillText(label,160,70,297)
   })})
 }
 sign=text('#ffeeac','#12404b','出租 TAXI')
 plates.length=0
 for(const id of ['D2958','F1065','D7382','D8625','F8356','D3814','F9372'])plates.push(text('#87cd95','#172e39','沪 A·'+id))
}
export function automobile(p:Parts,color:number,taxi:boolean,travel:number){
 const plate=plates[color%plates.length]
 const suv=!taxi&&(color===0x46525b||color===0xedece4)
 const roof=suv?1.62:1.463
 const body=(x:number,y:number,z:number,w:number,h:number,d:number,rx=0)=>p.put(cube,lacquer,color,x,y,z,w,h,d,rx)
 p.put(shells[0],lacquer,color,0,0,0,1,1,1)
 p.put(shells[suv?2:1],glazing,0x1b2b39,0,0,0,1,1,1)
 p.box(0x121820,0,.345,0,1.76,.32,3.8)
 body(0,roof,-.32,1.26,.071,suv?1.6:1.024)
 p.box(0x1c242c,0,.416,2.273,1.23,.16,.083)
 for(let i=0;i<3;i++)p.box(0x798188,0,.36+.052*i,2.318,1.21,.012,.014)
 for(const k of [-1,1]){
   const dark=0x141820
   p.box(dark,k*.924,.237,0,.052,.09,2.04)
   p.box(0xa6b1b8,k*.865,.927,-.18,.03,.021,2.62)
   p.box(dark,k*.798,(roof+.91)*.5,-.129,.051,roof-.981,.078,0,0,k*.209)
   // Painted pillars meet the edge of the windshield and the rear quarter light.
   for(const front of [true,false]){
     const lower=front?1.19:-1.64,upper=front?(suv?.367:.249):(suv?-1.018:-.772)
     const rise=roof-.918,run=lower-upper
     // Increasing course z is negative world Z. Both pillars slope inward.
     p.put(cube,lacquer,color,k*.799,.904+rise*.5,(lower+upper)*.5,
       front?.064:.093,Math.hypot(run,rise)+.022,front?.071:.127,Math.atan2(run,rise),0,k*.114)
   }
   p.box(dark,k*.942,.56,-.119,.013,.59,.011)
   body(k*.993,.998,.813,.234,.109,.173)
   p.box(dark,k*.996,.971,.826,.24,.05,.17)
   for(const j of [-1,1]){
     const x=k*.892,z=j*1.427
     p.put(wheel,glow,0x191b21,x,.347,z,1,1,1,0,k*Math.PI/2)
     p.put(spokes,glow,0x22242a,x,.347,z,.61,.143,.61,0,0,Math.PI/2)
     p.put(hubs,wheelMat,0xffffff,k*.969,.347,z,1,1,1,0,k*Math.PI/2,-k*travel/.347)
     p.box(0xc8cbcc,k*.958,.792,j*.52-.39,.027,.039,.159)
   }
   p.box(dark,k*.696,.619,2.228,.427,.117,.05,0,-k*.485)
   p.put(cube,glow,0xeaffff,k*.704,.649,2.261,.394,.033,.019,0,-k*.485)
   p.put(cube,glow,0xe22320,k*.7,.678,-2.251,.412,.092,.057,0,k*.44)
   if(taxi)p.box(0xfff9eb,k*.949,.64,0,.026,.148,2.03)
 }
 if(taxi){
   p.box(0x186c65,0,1.585,-.25,.693,.198,.33)
   p.put(flat,sign,0xffffff,0,1.585,-.08,.64,.164,1,0,Math.PI)
   for(const k of [-1,1])p.put(flat,sign,0xffffff,.965*k,.64,.3,.49,.136,1,0,k*Math.PI/2)
 }
 for(const k of [-1,1])p.put(flat,plate,0xffffff,0,.491,k*2.332,.482,.149,1,0,k>0?Math.PI:0)
}
