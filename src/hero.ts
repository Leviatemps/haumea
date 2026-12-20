import * as THREE from "three/webgpu"
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'

const clamp = THREE.MathUtils.clamp
const smooth = THREE.MathUtils.smoothstep

/** The locomotion root belongs to the track. Only the child tilts into a stride. */
export class Hero {
  readonly root = new THREE.Group()
  private readonly body: THREE.Group
  private readonly mixer: THREE.AnimationMixer
  private readonly clips = new Map<string, THREE.AnimationAction>()
  private readonly active = new Set<THREE.AnimationAction>()
  private current?: THREE.AnimationAction
  private previous = ''
  private readonly scarf: Array<{ bone: THREE.Object3D, rest: THREE.Quaternion }> = []
  private readonly wave = new THREE.Quaternion()
  private readonly angles = new THREE.Euler()
  private flutter = 0
  private wind = 0
  private air = 0
  private lean = 0
  private landing = 0
  private readonly origin=new THREE.Vector3()
  private readonly axis=new THREE.Vector3()
  private readonly target=new THREE.Vector3()
  private readonly q=new THREE.Quaternion()
  private readonly world=new THREE.Quaternion()
  private readonly spine:THREE.Object3D
  private readonly spinePose=new THREE.Quaternion()
  private tucked=false
  private readonly arms:THREE.Object3D[][]=[]
  private blending = 0
  private transition = 0
  private readonly from = new Map<THREE.AnimationAction, number>()

  constructor(gltf: GLTF) {
    this.body = gltf.scene
    this.spine=this.body.getObjectByName('spine_01')!
    this.root.add(this.body)
    this.mixer = new THREE.AnimationMixer(this.body)
    this.body.traverse(node => {
      if (node instanceof THREE.Mesh || (node as THREE.Mesh).isMesh) {
        node.castShadow = node.receiveShadow = true
        // Skinning and the changing footprint invalidate rest-pose bounds.
        node.frustumCulled = false
      }
    })
    for (const clip of gltf.animations) {
      const action = this.mixer.clipAction(clip)
      if (!clip.name.endsWith('Loop')) {
        action.setLoop(THREE.LoopOnce, 1)
        action.clampWhenFinished = true
      }
      this.clips.set(clip.name, action)
    }
    for(const side of ['l','r']){
      this.arms.push(['upperarm','lowerarm','hand','middle_01'].map(n=>this.body.getObjectByName(n+'_'+side)!))
    }
    for (let k = 0; k < 4; ++k) {
      const bone = this.body.getObjectByName('tail' + k)
      if (bone) this.scarf.push({ bone, rest: bone.quaternion.clone() })
    }
    this.update(0, 'idle', 0, 0, 0)
  }

  /** Interruptible cross-fades. Preserve the current mixture when a second
   * input arrives before the preceding transition finishes. */
  private play(name: string, duration: number, offset = 0) {
    const next = this.clips.get(name)!
    if (this.current === next) return next
    this.from.clear()
    this.active.forEach(action => this.from.set(action, action.getEffectiveWeight()))
    this.transition = this.current ? duration : 0
    this.blending = 0
    if (!this.active.has(next)) {
      next.reset().setEffectiveWeight(0).play()
      next.time = offset
      this.active.add(next)
    }
    this.current = next
    return next
  }

  // Static tracks in the idle clip can skip the next mixer write. Restore
  // the sampled pose before updating, to keep the bend frame-independent.
  tuck(weight:number){
    const spine=this.spine
    this.spinePose.copy(spine.quaternion)
    this.tucked=true
    spine.parent!.getWorldQuaternion(this.world)
    this.q.setFromAxisAngle(this.axis.set(1,0,0),-weight*.98)
    spine.quaternion.premultiply(this.world).premultiply(this.q).premultiply(this.world.invert())
  }

  grip(weight=1){
    this.arms.forEach((chain,i)=>{
      const sign=i===0?-1:1
      for(let j=0;j<3;j++){
        const bone=chain[j]
        bone.getWorldPosition(this.origin)
        chain[j+1].getWorldPosition(this.axis).sub(this.origin).normalize()
        this.target.set(sign*(j===0?.285:.236),[1.69,1.91,1.97][j],j===0?.04:0)
        this.root.localToWorld(this.target).sub(this.origin).normalize()
        bone.parent!.getWorldQuaternion(this.world)
        this.target.lerp(this.axis,1-weight).normalize()
        this.q.setFromUnitVectors(this.axis,this.target)
        bone.quaternion.premultiply(this.world).premultiply(this.q).premultiply(this.world.invert())
      }
    })
  }

  /** dt and elapsed are seconds. Positive lean points towards the right lane. */
  update(dt: number, pose: string, speed: number, lean: number, elapsed: number) {
    if (pose !== this.previous) {
      this.landing = pose === 'run' && (this.previous === 'jump' || this.previous === 'fall') ? .085 : 0
      this.previous = pose
    }
    this.landing = Math.max(0, this.landing - dt)
    switch (pose) {
      case 'idle': this.play('Idle_Loop', .16); break
      case 'walk': this.play('Walk_Loop', .14); break
      case 'jump':
        if (elapsed < .39) this.play('NinjaJump_Idle_Loop', .14)
        else this.play('Jump_Loop', .21)
        break
      case 'zip': case 'vine': case 'fall': this.play('Jump_Loop', .13); break
      case 'slide':
        if (elapsed < .18) this.play('Slide_Start', .069, .11).timeScale = 2.58
        else if (elapsed < .79) this.play('Slide_Loop', .076)
        else this.play('Slide_Exit', .055).timeScale = 2.54
        break
      case 'roll': this.play('Roll', .07, .08).timeScale = 1.98; break
      case 'hit': this.play('Hit_Chest', .056).timeScale = 1.45; break
      case 'death': this.play('Death01', .085).timeScale = 1.6; break
      case 'victory': this.play('Yes', .15); break
      default:
        if (this.landing > 0) this.play('Jump_Land', .084).timeScale = 1.61
        else if (speed < 6.5) this.play('Jog_Fwd_Loop', .12).timeScale = 1.37
        else {
          // Two footfalls per clip. Pitch tracks the running percussion.
          const sprint = this.play('Sprint_Loop', .105)
          sprint.timeScale = clamp(3.2 + (speed - 9) * .12, 3.1, 4.75) * sprint.getClip().duration / 2
        }
    }

    this.blending += dt
    const w = this.transition ? smooth(this.blending, 0, this.transition) : 1
    this.active.forEach(action => {
      const weight = (this.from.get(action) ?? 0) * (1 - w) + (action === this.current ? w : 0)
      action.setEffectiveWeight(weight)
      if (w === 1 && action !== this.current) {
        action.stop()
        this.active.delete(action)
      }
    })
    if(this.tucked){this.spine.quaternion.copy(this.spinePose);this.tucked=false}
    this.mixer.update(dt)
    this.lean = THREE.MathUtils.damp(this.lean, clamp(lean, -1, 1), 16, dt)
    this.body.rotation.set(0,Math.PI-.29*this.lean,-.17*this.lean,'ZXY')
    // Keep the stride animation, then add a small forward load through the spine.
    if(pose==='run')this.tuck(.038+.068*Math.abs(this.lean)+.038*clamp((speed-9)/12,0,1))
    this.wind = THREE.MathUtils.damp(this.wind, pose === 'idle' || pose === 'death' ? 0 : 1, 10, dt)
    this.air = THREE.MathUtils.damp(this.air, pose === 'jump' || pose === 'fall' ? 1 : 0, 10, dt)
    this.flutter += dt * (2.9 + this.wind * (7.4 + speed * .42))
    // Lag the wave as it travels from the knot down the bias-cut end.
    for (let i = 0; i < this.scarf.length; ++i) {
      const { bone, rest } = this.scarf[i]
      const phase = this.flutter - i * 1.38
      const angle = i === 0 ? -.05 - this.wind * .24 : i === 1 ? -.78 + .31 * this.wind : i === 2 ? -.52 + .45 * this.wind : -.04
      const flutter = Math.sin(phase) * (.034 + .093 * this.wind)
      this.angles.set(angle + flutter + this.air * .12, Math.cos(phase) * .19, Math.sin(phase * .76) * .085 + this.lean * .056)
      this.wave.setFromEuler(this.angles)
      bone.quaternion.copy(rest).multiply(this.wave)
    }
  }
}
