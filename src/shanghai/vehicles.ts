import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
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
   slices.push([-2.322,.46,.34,.765],[-2.3,.73,.282,.801],[-2.19,.88,.244,.869],[-1.98,.941,.204,.91])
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
const mirror=new RoundedBoxGeometry(1,1,1,1,.34)
const lacquer=new T.MeshPhongMaterial({shininess:105,specular:0xaaaaa0})
export const glazing=new T.MeshPhongMaterial({shininess:128,specular:0x8795a7})
lacquer.userData.bodywork=glazing.userData.bodywork=true
let wheelMat:T.MeshBasicMaterial,sign:T.MeshBasicMaterial
const plates:T.MeshBasicMaterial[]=[]
export function reflections(street:T.Texture,sunset:{value:T.Vector2}){
 for(const mat of [lacquer,glazing]){
   const glass=mat===glazing
   mat.customProgramCacheKey=()=>glass?'sh-car-glass':'sh-car-body'
   mat.onBeforeCompile=shader=>{
     shader.uniforms.street={value:street}
     shader.uniforms.carNight=sunset
     shader.vertexShader='varying vec3 vPanel;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPanel=position;')
     shader.fragmentShader='varying vec3 vPanel; uniform sampler2D street; uniform vec2 carNight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
       vec2 st=vec2(atan(ray.x,ray.z)*.15915+.5,clamp(.32+ray.y*.91,.018,.98));
       // A broad clear-coat lobe over the paint, sharper on window glass.
       vec3 reflection=texture2D(street,st,${glass?'.12':'1.38'}).rgb;
       float horizon=smoothstep(-.26,.09,ray.y);
       reflection=mix(vec3(.135,.119,.1),reflection,horizon);
       vec3 sky=mix(vec3(.91,.83,.68),vec3(.19,.39,.64),smoothstep(.29,.93,ray.y));
       reflection=mix(reflection,sky,smoothstep(.35,.52,ray.y));
       if(carNight.y>0.){
         // Replace the daytime sky in the clear coat. The narrow highlights
         // move across the glass with the reflected direction of the lamps.
         float canopy=smoothstep(.15,.64,ray.y);
         float highlight=pow(max(0.,1.-abs(abs(ray.x)-.56)),32.);
         vec3 nocturne=reflection*vec3(.11,.14,.24);
         nocturne+=mix(vec3(.82,.34,.11),vec3(.24,.57,.84),step(.0,ray.x))*highlight*canopy;
         reflection=mix(reflection,nocturne,carNight.y);
       }
       float rim=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
       ${glass?`
         float shade=smoothstep(.9,1.48,vPanel.y);
         outgoingLight=mix(outgoingLight*.54,reflection,.19+.21*shade+.47*rim);
         // Heated rear window: attenuate the fine wires before they alias.
         if(vPanel.z>1.13 && vPanel.y>.967){
           float y=vPanel.y*18.;
           float wire=(1.-smoothstep(.02,.088,abs(fract(y)-.5)))*(1.-smoothstep(.15,.55,fwidth(y)));
           outgoingLight*=1.-.33*wire;
         }
       `:`
         float shoulder=smoothstep(.36,.86,vPanel.y);
         outgoingLight*=.69+.28*shoulder;
         float coat=.051+.087*shoulder+.46*rim;
         outgoingLight=mix(outgoingLight,reflection,coat);
         outgoingLight+=vec3(.096,.085,.068)*smoothstep(.69,.82,vPanel.y)*(1.-smoothstep(.82,.89,vPanel.y))*horizon;
       `}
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
     c.fillStyle='#3a4651';c.fillRect(-1,43,6,71)
     c.fillStyle='#cfced0';c.fillRect(6,43,4,71)
     c.fillStyle='#e7e6da';c.fillRect(-11,21,6,96)
   }
   for(const [radius,color] of [[121,'#ced4d8'],[115,'#73787c'],[29,'#474e53'],[21,'#c6ccd1']] as const){
     c.strokeStyle=color;c.lineWidth=7;c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.stroke()
   }
 })})
 function text(bg:string,fg:string,label:string){
   return new T.MeshBasicMaterial({map:paint(320,92,c=>{
     c.fillStyle=bg;c.fillRect(0,0,320,92)
     c.strokeStyle=fg;c.lineWidth=4;c.strokeRect(4,4,312,84)
     c.fillStyle=fg;c.font='bold 64px sans-serif';c.textAlign='center';c.fillText(label,160,70,297)
   })})
 }
 sign=text('#ffeeac','#12404b','出租 TAXI')
 plates.length=0
 for(const id of ['D29581','F10652','D73823','D86254','F83565','D38146','F93727'])plates.push(text('#87cd95','#172e39','沪 A·'+id))
}
// The rear lamps follow the curvature of the luggage compartment around the
// corners. Shared vertices keep the light strip continuous as the car turns.
function rearStrip(thickness:number,offset:number){
 const points=[
   [0,.713,2.329],[.46,.711,2.329],[.647,.713,2.318],[.735,.723,2.307],
   [.838,.741,2.239],[.887,.752,2.189],[.925,.761,2.075],[.941,.762,1.97]
 ]
 const pos:number[]=[],tri:number[]=[]
 const path=[...points.slice(1).reverse().map(([x,y,d])=>[-x,y,d]),...points]
 for(const [x,y,z] of path){
   const f=Math.min(1,Math.max(0,(Math.abs(x)-.66)/.25))
   const w=thickness*(.54+.46*f)
   const i=pos.length/3
   for(const k of [-1,1])pos.push(x+Math.sign(x)*offset*f,y+k*w,z+offset*(1-f))
   if(i)tri.push(i-2,i,i+1,i-2,i+1,i-1)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setIndex(tri);geo.computeVertexNormals()
 return geo
}
const surround=rearStrip(.077,.006),led=rearStrip(.024,.012)
type Signals={braking:boolean,indicator?:number,reverse?:boolean,steering?:number}
export function automobile(p:Parts,color:number,taxi:boolean,travel:number,signals?:Signals){
 const plate=plates[color%plates.length]
 const suv=!taxi&&(color===0x46525b||color===0xedece4)
 const roof=suv?1.62:1.463
 const body=(x:number,y:number,z:number,w:number,h:number,d:number,rx=0)=>p.put(cube,lacquer,color,x,y,z,w,h,d,rx)
 p.put(shells[0],lacquer,color,0,0,0,1,1,1)
 p.put(shells[suv?2:1],glazing,0x1b2b39,0,0,0,1,1,1)
 p.box(0x121820,0,.345,0,1.76,.32,3.8)
 p.put(mirror,lacquer,color,0,roof,-.32,1.36,.091,suv?1.6:1.024)
 const brake=signals?.braking?0xff3922:0xb8141a
 p.put(surround,glow,0x251820,0,0,0,1,1,1)
 p.put(led,glow,brake,0,0,0,1,1,1)
 p.box(0x171f29,0,.312,-2.28,1.44,.102,.109)
 p.box(0x88969d,0,.322,-2.341,1.15,.016,.009)
 p.box(0x272b2f,0,.502,-2.327,.554,.19,.015)
 p.box(0xbfc6c3,0,.653,-2.345,.087,.043,.018)
 if(suv){
   p.put(mirror,lacquer,color,0,1.593,-1.207,1.414,.064,.316)
   p.box(0x161b21,0,1.552,-1.273,1.334,.039,.159)
   p.put(cube,glow,brake,0,1.551,-1.357,.692,.026,.008)
   p.box(0x1d2123,.196,.99,-1.657,.627,.027,.039,0,0,.047)
 }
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
   p.box(dark,k*.917,.965,.787,.214,.045,.086,0,0,k*.32)
   p.put(mirror,lacquer,color,k*1.024,1.012,.788,.232,.124,.167)
   p.put(mirror,glazing,0x405465,k*1.024,1.007,.721,.202,.089,.053)
   p.put(cube,glow,signals?.indicator===k?0xffae22:0x9d9c95,k*1.117,1.011,.827,.015,.017,.089)
   p.put(cube,glow,signals?.reverse&&!signals.braking?0xfffce4:0x7d8388,k*.539,.612,-2.325,.124,.035,.01)
   p.put(cube,glow,signals?.indicator===k?0xffae22:0x7a191e,k*.774,.665,-2.285,.168,.034,.014,0,k*.54)
   p.put(cube,glow,0x96161a,k*.711,.4,-2.31,.119,.022,.021,0,k*.38)
   if(suv)body(k*.614,1.678,-.321,.037,.036,1.31)
   for(const j of [-1,1]){
     const x=k*.892,z=j*1.427,steer=j===1?signals?.steering??0:0
     p.put(wheel,glow,0x191b21,x,.347,z,1,1,1,0,k*Math.PI/2-steer)
     p.put(spokes,glow,0x22242a,x,.347,z,.61,.143,.61,0,-steer,Math.PI/2)
     p.put(hubs,wheelMat,0xffffff,x+k*.077*Math.cos(steer),.347,z-k*.077*Math.sin(steer),1,1,1,0,k*Math.PI/2-steer,-k*travel/.347)
     p.box(0xc8cbcc,k*.958,.792,j*.52-.39,.027,.039,.159)
   }
   p.box(dark,k*.696,.619,2.228,.427,.117,.05,0,-k*.485)
   p.put(cube,glow,signals?.indicator===k?0xffab29:0xeaffff,k*.704,.649,2.261,.394,.033,.019,0,-k*.485)
   if(taxi){
     p.box(0xfaf2d7,k*.949,.64,0,.026,.148,2.03)
     p.box(0x174544,k*.947,.548,0,.019,.022,2.03)
     for(let i=0;i<5;i++)p.box(0x136059,k*.966,.64,-.83+i*.123,.014,.078,.051,0,0,.12)
   }
 }
 if(taxi){
   p.box(0x186c65,0,1.585,-.25,.693,.198,.33)
   p.put(flat,sign,0xffffff,0,1.585,-.08,.64,.164,1,0,Math.PI)
   for(const k of [-1,1])p.put(flat,sign,0xffffff,.965*k,.64,.3,.49,.136,1,0,k*Math.PI/2)
 }
 for(const k of [-1,1])p.put(flat,plate,0xffffff,0,.491,k*2.339,.492,.151,1,0,k>0?Math.PI:0)
}
