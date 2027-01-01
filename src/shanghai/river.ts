import {sunlit} from './daylight'
import {at} from './avenue'
import {chord,ribbon} from './skywalk'
import {clearPlot,highrise,terrace} from './architecture'
import {patioAt} from './terraces'
import * as T from 'three'
import {Parts,cube,flat,glow} from './geometry'
import {paint,random} from './materials'
import {along,height,type Run} from './course'
import {bund,river} from './transfer'

export function riverside(scene:T.Scene,tower:T.Material,skyline:T.Texture,canopy:T.Material){
 const root=new T.Group(),p=new Parts(root),moving=new Parts(root,true)
 const z0=along(bund),landing=z0+river,r=random(3214)
 scene.add(root)
 const navy=0x203d50,teal=0x187883,ivory=0xf5ebd7,orange=0xff872a
 const mat=new T.MeshBasicMaterial({color:0x437681})
 // A single, prefiltered field supplies both short ripples and the
 // broader currents. Independent scales and drift keep the crests broken.
 const noise=random(9803)
 const field=new T.DataTexture(Uint8Array.from({length:256*256},()=>noise()*256),256,256,T.RedFormat)
 field.wrapS=field.wrapT=T.RepeatWrapping
 field.generateMipmaps=true
 field.minFilter=T.LinearMipmapLinearFilter;field.magFilter=T.LinearFilter
 field.needsUpdate=true
 const clock={value:0}
 mat.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 waterPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     waterPoint=(instanceMatrix*vec4(transformed,1.)).xyz;
     #include <project_vertex>
   `)
   shader.uniforms.seconds=clock
   shader.uniforms.panorama={value:skyline}
   shader.uniforms.currentMap={value:field}
   shader.fragmentShader='varying vec3 waterPoint;uniform float seconds;uniform sampler2D panorama,currentMap;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 p=waterPoint.xz;
     vec3 ray=normalize(waterPoint-cameraPosition);
     float t=seconds;
     vec2 flow=vec2(.91*p.x+.42*p.y,.91*p.y-.42*p.x);
     float swell=texture2D(currentMap,(flow+vec2(.97,-.51)*t)*vec2(.00067,.00141)).r-.5;
     float chop=texture2D(currentMap,(p+vec2(.35,.22)*t)*vec2(.0031,.0062)).r-.5;
     float fine=texture2D(currentMap,(flow-vec2(.3,.13)*t)*vec2(.0089,.0132)).r-.5;
     float rough=1.69*chop+2.75*fine;
     vec3 refl=reflect(ray,normalize(vec3(.076*swell+.069*rough,1.,.12*chop-.065*swell-.11*fine)));
     vec2 uv=vec2(.689+atan(refl.x,-refl.z)*.2193,.416+refl.y*.277);
     vec3 sky=texture2D(panorama,uv,1.8).rgb;
     float fresnel=pow(1.-abs(ray.y),2.);
     diffuseColor.rgb=mix(diffuseColor.rgb,sky,.18+.59*fresnel)*(.91+.102*swell+.15*rough);
     float glint=max(dot(refl,normalize(vec3(.78,.28,-.56))),0.);
     diffuseColor.rgb+=vec3(1.,.79,.49)*(.39*pow(glint,41.)+.79*pow(glint,297.));
   `)
 }
 p.put(new T.PlaneGeometry(1,1,66,34),mat,0xffffff,0,.02,z0+river/2,1200,river-96,1,-Math.PI/2)
 const pad=new T.MeshLambertMaterial({map:paint(768,768,c=>{
   c.fillStyle='#42676a';c.fillRect(0,0,768,768)
   c.strokeStyle='#e7e6d5';c.lineWidth=15;c.beginPath();c.arc(384,384,305,0,7);c.stroke()
   c.fillStyle='#ffd064';c.fillRect(260,244,51,280);c.fillRect(457,244,51,280);c.fillRect(292,355,190,52)
   c.strokeStyle='#f0bd64';c.lineWidth=6;c.strokeRect(16,16,736,736)
   c.font='bold 34px sans-serif';c.textAlign='center';c.fillText('上 海   /   SH  032',384,616)
   c.strokeStyle='#13222962';c.lineWidth=1.6
   for(let j=1;j<12;j++){
     c.beginPath();c.moveTo(64*j,0);c.lineTo(64*j,768);c.stroke()
     c.beginPath();c.moveTo(0,64*j);c.lineTo(768,64*j);c.stroke()
   }
   c.fillStyle='#192e352a'
   for(let j=0;j<6000;j++)c.fillRect(r()*768,r()*768,2,2)
 })})
 for(const k of [-1,1]){
   const z=k<0?z0+4:landing-4
   p.box(navy,1.63,height/2-.08,z,16.3,height-.16,16.3)
   p.box(0x9babb0,1.63,height-.124,z,16.76,.273,16.76)
   p.put(flat,pad,0xffffff,1.63,height+.024,z,16.5,16.5,1,-Math.PI/2)
   for(const j of [-1,1]){
     p.put(flat,tower,0xd1dde5,1.63+j*8.17,height/2,z,16.3,height-.6,1,0,j*Math.PI/2)
     p.put(flat,tower,0xd1dde5,1.63,height/2,z+j*8.17,16.3,height-.6,1,0,j>0?Math.PI:0)
     for(let i=-3;i<=3;i++)p.put(cube,glow,0x52ffce,1.63+j*7.91,height+.116,z+i*2.35,.17,.2,.17)
   }
   const bank=z0+river/2+k*(river/2-48)
   p.box(0x777e81,0,-.62,bank+161*k,1200,1.25,322)
   p.box(0xcbb398,0,.468,bank,1200,.96,8)
   p.box(0x515860,0,.042,bank+k*17,1200,.062,16)
   for(let j=-49;j<=49;j++){
     const x=j*9
     p.box(ivory,x,.089,bank+k*17,4.6,.024,.169)
     if(j%2===0){
       p.rod(0x374852,x,3.55,bank+k*9,.124,7.1,.124)
       p.box(ivory,x,7.1,bank+k*10,.3,.178,2.4)
     }
   }
   for(let row=0;row<3;row++)for(let j=-9;j<=9;j++){
     const x=j*37+7*Math.cos(j+row)
     if(Math.abs(x)<(k>0&&x>0?76:65))continue
     const z=bank+k*(83+39*row+4*Math.sin(j*78))
     if(k===1&&Math.abs(z-(landing+76))<34&&Math.abs(x-81)<36)continue
     const h=21+(k===1?92:39)*(.5+.5*Math.cos(j*11+row*18))
     highrise(p,tower,x,z,23,26,h,j%2?0xaac6d5:0xecd8bc,Math.abs(j)%4,false)
   }
   for(let j=-33;j<=33;j++){
     const x=j*14+Math.sin(j*23)*2.1
     p.rod(0x726041,x,2.1,bank+k*7,.43,4,.43)
     for(const l of [-1,0,1]){
       const h=5+1.4*Math.cos(l*22+j)
       p.ellipse(l===0?0x698553:j%3?0x477057:0x637746,x+2.2*l,h,bank+k*(7+1.31*Math.sin(j*l)),6,5.3,6.2)
     }
     p.box(j%3===0?ivory:j%3===1?navy:teal,x,.8,bank+k*15,4.7,1.6,2.2)
   }
   for(let j=-15;j<=15;j++){
     if(Math.abs(j)<2||k>0&&j===2)continue
     const x=j*27,h=14+r()*(k===1?108:45),w=17+r()*9,b=bank+k*(34+r()*24)
     if(k===1&&Math.abs(x-81)<28&&Math.abs(b-landing-76)<32)continue
     p.box(navy,x,h/2,b,w,h,22)
     for(const side of [-1,1]){
       p.put(flat,tower,k===1?0xb1d1df:0xeacdac,x+side*(w/2+.03),h/2,b,22,h,1,0,side*Math.PI/2)
       p.put(flat,tower,0xd7e3ed,x,h/2,b+side*11.03,w,h,1,0,side>0?Math.PI:0)
     }
     p.box(0x718496,x,h+1,b,w*.74,2.33,15)
   }
 }
 // The upper viewing deck and the three inclined supports of the Pearl Tower.
 const tx=81,tz=landing+76
 for(let j=0;j<3;j++){
   const a=j*2*Math.PI/3
   p.rod(ivory,tx+4*Math.sin(a),94,tz+4*Math.cos(a),3.1,188,3.1)
   p.rod(0xb7bdbe,tx+14*Math.sin(a),33,tz+14*Math.cos(a),5,69,5,-.326*Math.cos(a),0,.326*Math.sin(a))
 }
 const orb=new T.SphereGeometry(.5,28,18),metal=new T.MeshPhongMaterial({shininess:87})
 for(const [y,w] of [[63,39],[151,31],[193,12]]){
   p.put(orb,metal,0xc1475c,tx,y,tz,w,w,w)
   p.rod(navy,tx,y,tz,w*1.04,w*.113,w*1.04)
   for(const k of [-1,1])p.rod(ivory,tx,y+k*w*.071,tz,w*1.055,w*.033,w*1.055)
 }
 p.rod(ivory,tx,205,tz,1.42,46,1.42)
 for(let i=0;i<5;i++)p.rod(0xdd4239,tx,204+i*5,tz,1.51,2,1.51)
 const deck=sunlit(new T.MeshPhongMaterial({color:0x86b9c3,shininess:66,map:paint(256,256,c=>{
   c.fillStyle='#809594';c.fillRect(0,0,256,256)
   for(let i=0;i<256;i+=32){
     c.fillStyle='#192e3755';c.fillRect(i,0,1,256);c.fillRect(0,i,256,1)
     c.fillStyle='#d2ebf43d';c.fillRect(i+1,0,1,256);c.fillRect(0,i+1,256,1)
   }
 })}),'bridge')
 const glass=new T.MeshPhongMaterial({color:0x76bdce,transparent:true,opacity:.43,depthWrite:false})
 ribbon(p,landing,landing+320,5.11,deck)
 for(let i=0;i<40;i++){
   const station=landing+4+i*8,q=at(station),z=0
   for(let j=station-4;j<station+4;j+=2){
     const t=at(j+1)
     p.frame(t.x,t.z,t.a)
     p.box(navy,0,height-.41,0,10.18,.79,2.77)
     p.box(navy,0,height-1,0,8.1,1.2,2.65)
     for(const k of [-1,1]){
       const line=chord(p,j,j+2,k*3.67)
       p.box(ivory,0,.009,0,.093,.017,line-.06)
       const length=chord(p,j,j+2,k*4.87)
       p.box(teal,0,.23,0,.46,.46,length+.032)
       p.put(cube,glass,0xffffff,0,.93,0,.084,1.12,length+.005)
       p.box(0xc7d7de,0,1.49,0,.124,.091,length+.02)
       p.put(cube,glow,0x78edeb,-k*.26,.31,0,.028,.064,length+.04)
     }
   }
   p.frame(q.x,q.z,q.a)
   if(i%5===3)for(const k of [-1,1])for(let n=0;n<3;n++)
     p.box(0xbde4de,k*.417,height+.011,z+.816*n,.958,.015,.098,0,k*.46)
   if(i%3===0)p.rod(0x83989f,0,31,z,3.21,62,3.21)
   for(const k of [-1,1]){
     p.box(0xbacacf,k*4.87,height+.94,z,.108,1.1,.139)
     if(i%6<3&&i>1){
       p.box(ivory,k*4.43,height+3.06,z,.31,6.53,.39,0,0,k*.143)
       p.box(ivory,k*2.01,height+6.32,z,4.2,.26,.38)
       p.put(cube,glow,0xffd692,k*1.89,height+6.17,z,3.71,.045,.24)
     }
     if(i%3===0&&i>2){
       const patio=patioAt(station,k)
       const offset=21+r()*16,h=71+r()*88
       const x=k*(patio?patio.edge+6.21+8.5:offset)
       if(patio)terrace(p,{...patio,z:0},canopy)
       else if(!clearPlot(station,x))continue
       const style=(i+(k>0?1:0))%4
       highrise(p,tower,x,z,17,21,h,[0xbceeee,0xffe6c9,0xaccee2,0xdde8ee][style],style,true)
     }
   }
 }
 return (g:Run)=>{
   root.visible=g.distance>bund-193&&g.distance<2200
   if(!root.visible)return
   clock.value=g.time
   moving.reset()
   if(g.distance<=bund+20)for(let i=0;i<7;i++){
     const k=i%2?1:-1,z=z0+87+i*39,x=k*((g.time*4+i*171)%530-265)
     moving.frame(x,z,k*Math.PI/2)
     moving.box(navy,0,1,0,6,2,27)
     moving.box(ivory,0,2.045,.46,6.11,.16,27)
     for(const side of [-1,1])moving.box(navy,side*1.32,1,15.1,3.54,2.02,4,0,-side*.47)
     moving.box(ivory,0,2.88,-4,5.6,2.3,14)
     moving.box(teal,0,3.08,-4,5.7,1.05,14.18)
     moving.box(ivory,0,4.18,-4,6,.35,15)
     moving.box(orange,0,4.74,-8,2,.75,2.9)
     moving.box(0x9aafb4,0,4.89,1,.15,3,.14)
     for(const side of [-1,1]){
       for(let j=0;j<6;j++)moving.box(0xe4f0e9,side*2.84,3.06,-9+j*2,.056,.62,1.63)
       for(let j=0;j<9;j++){
         const size=1-j*.081,trail=.26*Math.sin(j*4.8+i*52)
         moving.box(j<3?0xc2dedc:0x88abae,side*(3.25+j*1.44),.081,-11-j*6.7+trail,
           size*.91,.042,6.88+trail,0,side*.206)
       }
     }
   }
   moving.flush()
 }
}
