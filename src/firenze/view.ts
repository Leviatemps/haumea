import * as T from 'three'
import {settings,touch,quality} from '../config'
import {city} from './city'
import {courier} from './courier'
import {paint,sky} from './paint'
import {center,level,laneWidth,type Dispatch} from './course'

function treasure(scene:T.Scene,seal:boolean){
 const map=paint(128,128,p=>{
   const g=p.createRadialGradient(64,64,2,64,64,63)
   g.addColorStop(0,seal?'#db3930':'#ffce55');g.addColorStop(.79,seal?'#970b24':'#e88808')
   g.addColorStop(.83,'#fffaaf');g.addColorStop(.95,'#ffd651');g.addColorStop(1,'#a04d0b')
   p.fillStyle=g;p.beginPath();p.arc(64,64,63,0,Math.PI*2);p.fill()
   p.fillStyle=seal?'#ffeb96':'#fff8c4';p.font='88px serif';p.textAlign='center';p.fillText('⚜',64,95)
 })
 const tokens=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,alphaTest:.5,side:T.DoubleSide}),48)
 tokens.frustumCulled=false;scene.add(tokens)
 const m=new T.Object3D()
 return (g:Dispatch,time:number)=>{
   let count=0
   for(const o of g.items){
     if(o.s>g.s+74)break
     if(o.done||o.s<g.s-.84||o.kind!==(seal?'seal':'florin'))continue
     m.position.set(center(o.s,o.branch)+o.lane*laneWidth,level(o.s,o.branch)+(seal?1.32:.98)+.07*Math.sin(time*4+o.s),-o.s)
     m.scale.setScalar(seal?.95:.48)
     m.rotation.y=.72*Math.sin(time*3+o.s*.38)
     m.updateMatrix();tokens.setMatrixAt(count++,m.matrix)
   }
   tokens.count=count;tokens.instanceMatrix.needsUpdate=true
 }
}

export async function view(canvas:HTMLCanvasElement){
 const player=courier()
 const renderer=new T.WebGLRenderer({canvas,antialias:!touch,powerPreference:'high-performance'})
 const camera=new T.PerspectiveCamera(56,1,.09,350)
 const scene=new T.Scene()
 scene.fog=new T.Fog(0xecc89d,32,158)
 const dome=sky(scene)
 const sun=new T.DirectionalLight(0xffe1b5,2.14)
 scene.add(sun,sun.target,new T.HemisphereLight(0xe0e7ff,0xffc7aa,1.66))
 renderer.shadowMap.enabled=settings.shadows
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-33,right:33,top:33,bottom:-33,near:.1,far:132})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.mapSize.setScalar(touch?1024:2048)
 sun.shadow.bias=-.00032;sun.shadow.normalBias=.035
 const scenery=city(scene),florins=treasure(scene,false),seals=treasure(scene,true)
 const shade=new T.Mesh(new T.PlaneGeometry(1.59,1.32),new T.MeshBasicMaterial({
   transparent:true,depthWrite:false,map:paint(128,128,p=>{
     const g=p.createRadialGradient(64,64,0,64,64,64)
     g.addColorStop(0,'#1a0e22cc');g.addColorStop(1,'#270f0a00')
     p.fillStyle=g;p.fillRect(0,0,128,128)
   })
 }))
 const {hero,flutter}=await player
 scene.add(hero.root,shade)
 const resize=(scale=1)=>{
   camera.aspect=innerWidth/innerHeight
   camera.fov=T.MathUtils.clamp(55+(1.28-camera.aspect)*19,56,75)
   camera.updateProjectionMatrix()
   const ratio=Math.min(devicePixelRatio,quality[settings.profile]?.dpr??1.3,Math.sqrt(2950000/(innerWidth*innerHeight)))
   renderer.setPixelRatio(ratio*settings.res/100*scale)
   renderer.setSize(innerWidth,innerHeight,false)
 }
 resize()
 let anchor=-100
 function draw(g:Dispatch,dt:number,t:number,menu:boolean){
   const b=g.branch,s=g.s,x=center(s,b),y=level(s,b)
   const pose=menu?'idle':!g.hearts?'death':g.ended?'victory':g.invulnerable>.91?'hit':g.slide?'slide':g.jumpTime?'jump':'run'
   hero.update(dt,pose,g.speed,g.lane-g.x/laneWidth,g.slide?.86-g.slide:g.jumpTime,g.yaw,0,g.slide)
   hero.root.position.set(x+g.x,y+g.y,-s)
   hero.root.rotation.y=g.yaw
   flutter(t,menu?.14:1)
   shade.position.set(x+g.x,y+.035,-s)
   shade.rotation.x=-Math.PI*.5+Math.atan((level(s+1,b)-level(s-1,b))*.5)
   shade.material.opacity=1/(1+g.y)
   shade.visible=!g.items.some(o=>o.kind==='gap'&&Math.abs(o.s-s)<1&&(!o.branch||o.branch===b))
   scenery(s,t);florins(g,t);seals(g,t)
   // Cache city shadows while the runner stays inside the same stretch.
   if(Math.abs(anchor-s)>10){
     anchor=s
     sun.position.set(-46,y+37,-s-2);sun.target.position.set(0,y,-s-16)
     renderer.shadowMap.needsUpdate=true
   }
   const portrait=camera.aspect<.87
   const z=portrait?4.36:5.35
   const rise=(level(s+4,b)-level(s-4,b))/8
   camera.position.set(center(s-z,b)+g.x*.52,y+2.62+g.y*.29-rise*z,-s+z)
   camera.lookAt(center(s+7,b)+g.x*.25,level(s+7,b)+.66+g.y*.17,-s-7)
   if(menu){
     camera.position.set(portrait?-.65:-1.64,1.72,portrait?3.4:4.08)
     camera.lookAt(portrait?1.24:-.92,portrait?2.54:1.75,-10)
   }
   dome.position.copy(camera.position)
   renderer.render(scene,camera)
 }
 return {draw,resize}
}
