import {nightDistrict} from './nightDistrict'
import {dark,dusk,nightSlope} from './evening'
import {station} from './metroPath'
import {metro} from './metro'
import {settings} from '../config'
import {weathering} from './weathering'
import {bakeDaylight,sunlit} from './daylight'
import {highrise,terrace} from './architecture'
import {patioAt} from './terraces'
import {pudong} from './pudong'
import {skywalk} from './skywalk'
import {rooftops} from './roofs'
import {riverside} from './river'
import {bund,river,aircraft,passenger} from './transfer'
import {reflections} from './vehicles'
import {elevator} from './lift'
import * as T from 'three'
import {anchorRise,along,entry,exit,smooth,floor,height,garden,gaps,ramps,spans,type Run} from './course'
import {curtainWall} from './facades'
import {roofSlabs,random} from './materials'
import {Parts,cube,flat,glow,shadowMaterial} from './geometry'

import {bankAt,at,corners,crossings,cellSize,visibleBlock} from './avenue'
import {cityBlocks} from './blocks'

const iron=0x304355,warm=0xffdb8b,gold=0xff9c18
export async function district(scene:T.Scene,leaves:T.Material,liveShadows:boolean){
 const loader=new T.TextureLoader()
 const [skyline,fronts,tree,heritage]=await Promise.all(['pudong','facades','plane','heritage'].map(async name=>{
   const t=await loader.loadAsync('./assets/shanghai/'+name+'.webp')
   t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 }))
 const sunset={value:new T.Vector2()}
 reflections(fronts,sunset)
 // Cylindrical horizon follows the camera. Mid-distance towers are real
 // volumes so that near roofs and streets exhibit full parallax.
 const horizon=new T.CylinderGeometry(478,478,534,96,1,true)
 const uv=horizon.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setX(i,1.378+(uv.getX(i)-.5)*3)
 skyline.wrapS=T.MirroredRepeatWrapping
 // Fade the distant panorama into the same air as the end of each street.
 // Above the lift the river and the lower skyline become visible again.
 const mist={value:1},riverMist={value:0}
 const panorama=new T.MeshBasicMaterial({map:skyline,side:T.BackSide,fog:false})
 panorama.onBeforeCompile=shader=>{
   shader.uniforms.sunset=sunset
   shader.uniforms.streetMist=mist
   shader.uniforms.riverMist=riverMist
   shader.fragmentShader='uniform vec2 sunset; uniform float streetMist,riverMist;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     float skyHaze=1.-smoothstep(.41,.568,vMapUv.y);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.855,.694),skyHaze*streetMist);
     float waterHaze=(1.-smoothstep(.206,.316,vMapUv.y))*riverMist;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.485,.61,.68),waterHaze);
     float up=smoothstep(.43,.88,vMapUv.y);
     float lowerSky=1.-smoothstep(.375,.54,vMapUv.y);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.53,.61,.695),lowerSky*smoothstep(.0,.17,sunset.x));
     vec3 evening=mix(vec3(1.,.31,.119),vec3(.085,.04,.22),up);
     vec3 deep=mix(vec3(.107,.036,.152),vec3(.002,.003,.022),up);
     diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*evening+evening*.19,sunset.x);
     diffuseColor.rgb=mix(diffuseColor.rgb,deep*(.52+.48*diffuseColor.b),sunset.y);
   `)
 }
 const sky=new T.Mesh(horizon,panorama)
 scene.add(sky)
 const tower=curtainWall(skyline)
 const shade=shadowMaterial()
 const blocks=new Map<number,{root:T.Group,parts:Parts}>()
 function block(z:number){
   const id=Math.floor(z/cellSize)
   let b=blocks.get(id)
   if(!b){
     const root=new T.Group()
     scene.add(root);b={root,parts:new Parts(root)};blocks.set(id,b)
   }
   return b.parts.frame()
 }
 const wear=weathering(scene,fronts)
 const breeze={value:0}
 cityBlocks(block,fronts,tree,tower,heritage,wear,breeze)
 const r=random(7701)
 for(const {start,end,side} of ramps){
   const y=start<entry?0:height,s=along((start+end)/2),q=at(s),p=block(s).frame(q.x,q.z,q.a),z=0
   p.box(iron,side*2.83,y+1.86,z,.36,3.72,end-start)
   for(const h of [.3,1.66,3.58])p.box(gold,side*2.63,y+h,z,.06,.12,end-start)
   for(let j=-10;j<=10;j+=3)for(const d of [-1,1])
     p.box(gold,side*2.606,y+.99+d*.18,z+j,.06,.13,.61,-d*.61)
   for(let j=-10;j<=10;j+=3)p.box(0xa6cdd6,side*2.63,y+2.55,z+j,.06,1.35,2.8)
 }
 const canopy=new T.MeshBasicMaterial({map:tree,alphaTest:.47,side:T.DoubleSide})
 function skyscraper(x:number,z:number,w:number,d:number,h:number,s=z){
   const b=block(s),side=Math.sign(x)
   if(x>0&&z>entry+310&&z<entry+402)x=Math.max(x,39+w/2)
   const near=z>=entry+22&&Math.abs(x)<40
   const patio=near?patioAt(z,side):undefined
   if(patio){
     x=side*(patio.edge+6.21+w/2)
     h=Math.max(78,h);d=Math.max(17,d)
     terrace(b,patio,canopy)
   }
   const style=Math.floor(r()*4)
   highrise(b,tower,x,z,w,d,h,[0xcbe5f6,0xffe6c6,0xbce9e7,0xaecae1][style],style,near)
 }
 for(const k of [-1,1])for(let z=entry+22;z<along(bund)+9;z+=22){
   if(Math.abs(z-entry)<18)continue
   const open=z>entry&&((z>entry+52&&z<entry+174&&k<0)||(z>entry+220&&z<entry+366&&k>0)||z>entry+434)
   skyscraper(k*(21+r()*16),z,12+r()*13,15+r()*6,z<entry?20+31*r():open?28+31*r():29+90*r())
   if(z>entry)skyscraper(k*(57+r()*18),z+8,19+r()*11,25,open?28+r()*43:32+r()*104)
 }
 // Infill behind the shopping streets. Leave all crossing sightlines open.
 for(let s=0;s<station;s+=21){
   for(const k of [-1,1]){
     const b=at(s,k*(31+r()*6))
     if(corners.some(c=>Math.abs(b.z-c.z)<11||Math.abs(b.x-c.x)<11)||
        crossings.some(c=>Math.abs(c.kind==='bike'?b.x-at(c.s).x:b.z-at(c.s).z)<16))continue
     skyscraper(b.x,b.z,14+r()*7,16+r()*4,34+r()*37,s)
   }
 }
 for(let z=entry+24;z<along(bund)+32;z+=36){
   const p=block(z)
   p.box(0x454954,0,-.27,z,190,.25,36.2)
   for(let k=-10;k<=10;k++)p.box(0xffeed3,k*8,-.13,z,.16,.05,12)
   for(let i=0;i<22;i++)p.box([0xe5e4d7,iron,0xcc453f][i%3],(r()-.5)*140,.45,z-17+r()*34,3,1.1,1.6)
 }
 // Paved roof segments end exactly at each jump lip.
 const roof=roofSlabs()
 const tiles=sunlit(new T.MeshPhongMaterial({map:roof,specular:0x677483,shininess:35,bumpMap:roof,bumpScale:.076}),'roof')
 const roofs=rooftops(tree,shadowMaterial(),leaves)
 sunlit(roofs.wood,'roof')
 const panels=new Map<number,T.PlaneGeometry>()
 function roofPanel(length:number){
   let g=panels.get(length)
   if(!g){
     g=new T.PlaneGeometry(1,1,6,Math.ceil(length/1.6))
     const uv=g.attributes.uv
     for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*length/8)
     panels.set(length,g)
   }
   return g
 }
 const roofGaps=gaps.filter(a=>a.start<bund)
 const start=[exit+3,...roofGaps.map(g=>g.end)]
 for(const [i,s] of start.entries()){
   const end=roofGaps[i]?.start??bund-3.85
   if(i===3)skywalk(block(along((s+end)/2)),along(s),along(end),tiles)
   else for(let j=s;j<end;j+=8){
     const l=Math.min(end-j,8),z=along(j)+l/2,p=block(z)
     p.box(0x455b70,0,height*.5-.15,z,10.4,height-.3,l)
     p.box(0x546674,0,height-.16,z,10.5,.28,l)
     p.put(roofPanel(l),garden(j)?roofs.wood:tiles,0xffffff,0,height,z,10.5,l,1,-Math.PI/2)
     for(const k of [-1,1]){
       p.box(0x475465,k*4.92,height+.14,z,.51,.55,l)
       p.box(garden(j)?0x477061:0xffac29,k*4.92,height+.94,z,.092,.086,l)
       for(let a=-l/2;a<l/2;a+=2.9)p.box(0x6a6e71,k*4.92,height+.57,z+a,.08,.95,.08)
       p.box(garden(j)?0xffe6c1:0xfaac28,k*3.54,height+.005,z,.076,.01,l)
       if(l===8)roofs.side(p,j+4,z,k)
     }
     if(j===s){
       for(const edge of [-1,1]){
         p.box(iron,edge*5.09,height*.5,z-l/2-.14,.29,height,.28)
         p.put(cube,glow,warm,edge*4.86,height-1.55,z-l/2-.19,.092,2.7,.1)
       }
       p.put(flat,tower,0xfffee9,0,height/2-.15,z-l/2-.011,10.41,height-.3,1)
       p.box(0xfeb930,0,height-.15,z-l/2-.03,10.55,.3,.06)
     }
   }
   if(i===roofGaps.length)continue
   const z=along(end),p=block(z)
   for(let j=-6;j<=6;j++)p.box(j%2?iron:gold,j*.69,height+.009,z-.51,.72,.016,.84,0,.28)
 }
 for(const span of spans){
   const stationZ=along(span.start+.51*(span.end-span.start)),q=at(stationZ)
   const z=0,p=block(stationZ).frame(q.x,q.z,q.a),k=span.side
   const lift=anchorRise(span)-30
   // Trussed crane, a real anchor at the centre of its crossbeam.
   for(const a of [-1,1])for(const j of [-1,1])p.box(gold,k*8+a*1.25,48+lift/2,z+j*1.25,.25,96+lift,.25)
   for(let i=0;i<96+lift;i+=3){
     p.box(0xe38a18,k*8,i,z,2.84,.24,2.84)
     p.box(gold,k*8,i+1.5,z-1.23,.19,4,.18,0,0,i%2?.69:-.69)
   }
   p.frame(q.x,q.z,q.a,lift)
   for(const dy of [0,1.6])p.box(gold,k*5,height+32+dy,z,20,.25,1.03)
   for(let i=-5;i<15;i++)p.box(0xe98e20,k*i,height+32.8,z-.45,.22,1.92,.17,0,0,i%2?.59:-.59)
   p.box(iron,0,height+31.85,z,1.42,.84,1.13)
   p.put(cube,glow,warm,0,height+31.48,z-.6,.85,.19,.09)
   p.box(iron,k*7.9,height+30.2,z-2.1,3.1,3.4,2.21)
 }
 pudong(block,tower,canopy,leaves,roof)
 const waterfront=riverside(scene,tower,skyline,canopy)
 if(!liveShadows)bakeDaylight(scene)
 const night=nightDistrict(scene,block,heritage,fronts,canopy,tower)
 const subway=metro(scene)
 const lift=elevator(scene)
 const shadow=new T.Mesh(flat,shade)
 shadow.rotation.x=-Math.PI/2;scene.add(shadow)
 function update(g:Run,camera:T.Camera){
   const s=g.distance,z=g.trackZ+(g.airborne?aircraft(g.transfer).progress*river:0)
   breeze.value=settings.motion&&settings.fx?g.time*.84:0
   sunset.value.set(dusk(s),dark(s))
   night(s,g.time,settings.motion)
   wear.update(s,g.time)
   waterfront(g)
   riverMist.value=T.MathUtils.smoothstep(z,along(bund)-112,along(bund)-28)*(1-T.MathUtils.smoothstep(z,along(bund)+river,along(bund)+river+84))
   for(const [i,b] of blocks){
     b.root.visible=visibleBlock(i,z)&&(s<3150||i*cellSize-z<125)
   }
   subway(s,g.onQuay)
   lift(g)
   mist.value=1-T.MathUtils.smoothstep(Math.max(0,s-entry),2,52)
   sky.position.copy(camera.position)
   sky.position.y+=1.517*(57-Math.min(s-entry>0?(s-entry)*.24:0,16))
   const q=at(z,g.pathX(s,g.x))
   const slope=s<entry?floor(s+.5)-floor(s-.5):nightSlope(s)
   shadow.position.set(q.x,.03+floor(s)+bankAt(z)*g.pathX(s,g.x),-q.z)
   shadow.rotation.set(-Math.PI/2+Math.atan(slope),-q.a,Math.atan(bankAt(z)),'YZX')
   const rise=smooth(g.y,0,1.7)
   shade.opacity=.64-.44*rise
   shadow.scale.set(1.07+.45*rise,1.49+.51*rise,1)
   shadow.visible=!g.airborne&&!gaps.some(a=>s>=a.start&&s<a.end)
   if(g.airborne){
     const v=passenger(g.transfer)
     shadow.visible=!v.hidden&&v.step<.39
     shadow.position.set(v.x,height+.046,-along(bund)-v.z)
     shade.opacity=.72*(1-smooth(v.step,0,.39))
   }
 }
 return {update,skyline}
}
