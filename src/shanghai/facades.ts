import * as T from 'three'
import {paint,random} from './materials'

// A shared set of office interiors. One cell shows a complete bay with
// furnishings; the shader projects it behind the glass, in metres.
function offices(){
 const r=random(3701)
 const atlas=paint(1024,512,c=>{
   for(let i=0;i<16;i++){
     c.save()
     c.translate((i%4)*256,(i>>2)*128)
     c.beginPath();c.rect(0,0,256,128);c.clip()
     const warm=i%4===0||i===7,lit=i%3!==2
     const wall=c.createLinearGradient(0,0,0,128)
     wall.addColorStop(0,lit?(warm?'#ffebc4':'#cbd4ce'):'#526570')
     wall.addColorStop(.65,lit?(warm?'#cc9963':'#80939d'):'#364250')
     wall.addColorStop(1,'#243444')
     const rect=(color:string,x:number,y:number,w:number,h:number)=>{
       c.fillStyle=color;c.fillRect(x,y,w,h)
     }
     c.fillStyle=wall;c.fillRect(0,0,256,128)
     const ink='#182937',trim='#4c575c'
     for(let j=0;j<4;j++)rect('#33445642',j*68,0,2,100)
     if(lit)for(const x of [25,150])rect('#fff4d8',x,9,78,4)
     if(i%3===0){
       rect(ink,8,19,57,90)
       for(let j=0;j<3;j++){
         rect('#637177',9,44+j*26,55,2)
         for(let a=0;a<6;a++)rect(['#884d35','#a49984','#566973'][Math.floor(r()*3)],12+a*7,24+j*26,5,20)
       }
     }else{
       rect(trim,19,22,82,39);rect('#92a9ad',22,25,76,33)
       rect('#d9dacf',24,28,47,3)
     }
     if(i%4===1){
       rect('#4e382a',31,75,195,7)
       for(const x of [48,184])rect(ink,x,81,5,40)
       for(const x of [57,110,164]){
         rect(ink,x,66,33,27);rect(ink,x+14,93,4,23)
       }
     }else{
       for(let j=0;j<2;j++){
         const x=19+j*118+r()*12
         rect('#493f35',x,84,89,6);rect(ink,x+6,90,4,34);rect(ink,x+82,90,4,34)
         rect(ink,x+14,55,37,23);rect(ink,x+31,78,3,7)
         if(lit)rect(j?'#719da9':'#88bbc9',x+16,57,33,18)
         if(r()<.59){
           rect(ink,x+53,67,23,35)
           c.fillStyle=ink;c.beginPath();c.arc(x+63,59,9,0,7);c.fill()
         }
       }
     }
     if(i%2===0){
       rect('#86644d',218,85,21,24)
       for(let j=0;j<10;j++){
         c.fillStyle=j%2?'#344630':'#566644'
         c.beginPath();c.ellipse(229,68,4,25,(r()-.5)*1.6,0,7);c.fill()
       }
     }
     c.restore()
   }
 })
 atlas.anisotropy=1
 return atlas
}

// All four elevations use the same material. Each plane's instance matrix
// supplies the local horizontal and normal, including on curved streets.
export function curtainWall(panorama:T.Texture){
 const material=new T.MeshBasicMaterial()
 const atlas=offices()
 material.onBeforeCompile=shader=>{
   shader.uniforms.citySky={value:panorama}
   shader.uniforms.officeAtlas={value:atlas}
   const inputs=`
     varying vec3 eyeRay,glassNormal;
     varying vec2 bay,roomSize;
     varying float building;
   `
   shader.vertexShader=inputs+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vec2 size=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
     vec2 count=max(vec2(1.),floor(size/vec2(6.2,3.8)+.5));
     roomSize=size/count;
     bay=uv*count;
     eyeRay=(instanceMatrix*vec4(position,1.)).xyz-cameraPosition;
     glassNormal=normalize(instanceMatrix[2].xyz);
     building=fract(dot(instanceMatrix[3].xz,vec2(.03143,.0287)));
   `)
   shader.fragmentShader=inputs+`
     uniform sampler2D citySky,officeAtlas;
     float sampleHash(vec2 q){
       vec3 f=fract(vec3(q.xyx)*vec3(.1031,.103,.0973));
       f+=dot(f,f.yzx+33.33);
       return fract((f.x+f.y)*f.z);
     }
   `+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 ray=normalize(eyeRay);
     float cosine=max(.025,-dot(ray,glassNormal));
     vec3 right=vec3(glassNormal.z,0.,-glassNormal.x);
     vec2 id=floor(bay);
     vec2 pane=fract(bay);
     vec2 aa=clamp(fwidth(bay)*.65,.001,.23);
     float blockSeed=floor(building*127.+.5);
     float randomBay=sampleHash(id+blockSeed);
     float randomPane=sampleHash(floor(bay*vec2(3.,1.))+blockSeed);
     vec3 outward=reflect(ray,glassNormal);
     // Keep the skyline at the horizon. Tiny pane offsets soften junctions.
     vec2 st=vec2(.689+atan(outward.x,-outward.z)*.2193,.378+outward.y*.58);
     st+=vec2(.003,.005)*(randomPane-.5);
     vec3 sky=textureLod(citySky,vec2(st.x,clamp(st.y,.155,.96)),clamp(log2(aa.y*165.),.8,4.2)).rgb;
     vec3 tint=diffuseColor.rgb;
     vec3 reflection=sky*tint*(.61+.23*randomPane)+vec3(.022,.048,.075);
     float facing=dot(glassNormal,vec3(.779,0.,.627));
     float sun=pow(max(0.,dot(outward,normalize(vec3(.78,.28,-.56)))),36.);
     reflection+=vec3(1.,.72,.39)*sun*.66;
     float detail=(1.-smoothstep(.052,.15,max(aa.x,aa.y)))*(1.-smoothstep(62.,135.,length(eyeRay)));
     vec3 room=vec3(.054,.078,.099)*(.68+.75*randomBay);
     if(detail>.01){
       // Intersect a view ray with each bay's walls and its back plane.
       vec2 slope=vec2(dot(ray,right),ray.y)/cosine/roomSize;
       vec2 side=mix(pane,1.-pane,step(vec2(0.),slope))/max(abs(slope),vec2(.00001));
       float depth=min(2.24,min(side.x,side.y));
       vec2 at=pane+depth*slope;
       vec2 tile=vec2(mod(floor(randomBay*16.),4.),floor(randomBay*4.));
       vec2 sampleUv=(tile+clamp(at,vec2(.018),vec2(.982)))*.25;
       vec3 interior=textureLod(officeAtlas,sampleUv,clamp(log2(aa.y*176.),0.,3.5)).rgb;
       if(depth<2.24){
         interior=side.x<side.y?vec3(.14,.166,.18):ray.y>0.?vec3(.325,.348,.347):vec3(.07,.083,.086);
         if(side.y<side.x && ray.y>0. && abs(depth-1.42)<.105 && abs(at.x-.5)<.31 && randomBay<.78)
           interior=vec3(1.05,.936,.713);
         interior*=.57+.38*depth;
       }
       if(randomBay>.68&&pane.y>(randomBay-.65)*2.65){
         interior=vec3(.37,.399,.397)*(.83+.12*cos(pane.y*118.)*(1.-smoothstep(.009,.028,aa.y)));
       }
       room=mix(room,interior,detail);
     }
     float shine=.415+.415*pow(max(0.,1.-cosine),2.)+.11*building;
     vec3 glass=mix(room,reflection,shine)*(.85+.15*facing);
     vec2 edge=min(pane,1.-pane);
     float rail=1.-smoothstep(.085-aa.y,.085+aa.y,edge.y);
     float rib=abs(fract(bay.x*3.+.5)-.5)/3.;
     float line=1.-smoothstep(.007-aa.x,.007+aa.x,rib);
     float post=1.-smoothstep(.019-aa.x,.019+aa.x,edge.x);
     vec3 metal=mix(vec3(.057,.097,.129),vec3(.41,.37,.295),building*.83);
     glass=mix(glass,metal*.56,rail*.92);
     glass=mix(glass,vec3(.021,.039,.049),line*detail);
     glass=mix(glass,metal*(1.15+.62*facing),post*detail);
     float lip=1.-smoothstep(.009-aa.y,.009+aa.y,abs(pane.y-.083));
     glass+=lip*detail*vec3(.21,.21,.18);
     diffuseColor.rgb=glass;
   `)
 }
 return material
}
