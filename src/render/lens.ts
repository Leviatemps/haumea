import * as T from 'three/webgpu'
import {pass,uniform,uv,vec2} from 'three/tsl'
import {bloom} from 'three/addons/tsl/display/BloomNode.js'
import {settings} from '../config'

/** The central part of the track stays sharp. Five samples follow the
 * apparent motion of the frame edges relative to the vanishing point. */
export class Lens{
 private velocity=uniform(0)
 private scenePass
 private post
 private glow
 private motion
 private style=-1
 constructor(renderer:T.WebGPURenderer,scene:T.Scene,camera:T.Camera){
   this.post=new T.PostProcessing(renderer)
   this.scenePass=pass(scene,camera)
   const frame=this.scenePass.getTextureNode()
   this.glow=bloom(frame,.19,.49,1.15)
   const ray=uv().sub(vec2(.5,.32))
   const shift=ray.mul(ray.dot(ray)).mul(this.velocity)
   this.motion=frame.mul(.4)
     .add(frame.sample(uv().add(shift)).mul(.2))
     .add(frame.sample(uv().sub(shift)).mul(.2))
     .add(frame.sample(uv().add(shift.mul(2))).mul(.1))
     .add(frame.sample(uv().sub(shift.mul(2))).mul(.1))
 }
 draw(speed:number){
   const bright=settings.profile===3&&settings.fx
   const blur=settings.blur&&speed>0
   if(!bright&&!blur)return false
   const style=Number(bright)+Number(blur)*2
   this.velocity.value=speed*.00155
   if(this.style!==style){
     const layer=blur?this.motion:this.scenePass.getTextureNode()
     this.post.outputNode=bright?layer.add(this.glow):layer
     this.post.needsUpdate=true;this.style=style
   }
   this.post.render()
   return true
 }
 dispose(){
   this.post.dispose()
   this.scenePass.dispose()
   this.glow.dispose()
 }
}
