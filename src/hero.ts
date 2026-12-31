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
  private footing=0
  private landing = 0
  private recovery=.25
  private readonly armPose:THREE.Quaternion[][]=[]
  private adjustedArms=false
  readonly feet:THREE.Object3D[]=[]
  private readonly charm=new THREE.Group()
  private swing=0
  private swingSpeed=0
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

  constructor(gltf: GLTF, showCharm=true) {
    this.charm.visible=showCharm
    this.body = gltf.scene
    this.spine=this.body.getObjectByName('spine_01')!
    this.root.add(this.body)
    // Place a pendulum at the brass stud in bind space, then parent it to the pack.
    const mount=new THREE.Group()
    mount.position.set(.095,1.284,-.35)
    this.body.add(mount)
    this.body.getObjectByName('spine_03')!.attach(mount)
    mount.add(this.charm)
    const brass=new THREE.MeshStandardMaterial({color:0xffbd51,metalness:.55,roughness:.36})
    const link=new THREE.Mesh(new THREE.TorusGeometry(.046,.006,5,16),brass)
    link.scale.x=.33
    link.position.y=-.042
    const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.034),new THREE.MeshStandardMaterial({color:0x29e4bd,emissive:0x064938,roughness:.23}))
    gem.position.y=-.104
    gem.scale.y=1.48
    this.charm.add(link,gem)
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
      this.feet.push(this.body.getObjectByName('foot_'+side)!)
      this.armPose.push([new THREE.Quaternion(),new THREE.Quaternion(),new THREE.Quaternion()])
      this.arms.push(['upperarm','lowerarm','hand','middle_01'].map(n=>this.body.getObjectByName(n+'_'+side)!))
    }
    for (let k = 0; k < 4; ++k) {
      const bone = this.body.getObjectByName('tail' + k)
      if (bone) this.scarf.push({ bone, rest: bone.quaternion.clone() })
    }
    this.update(0, 'idle', 0, 0, 0)
  }

  get sprintPhase() {
    const action = this.current
    // The jog and sprint clips plant their boots at 1/32 and 17/32.
    return action && (action.getClip().name === 'Sprint_Loop' || action.getClip().name === 'Jog_Fwd_Loop') ? action.time / action.getClip().duration : -1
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
    if(!this.tucked)this.spinePose.copy(spine.quaternion)
    this.tucked=true
    spine.parent!.getWorldQuaternion(this.world)
    this.q.setFromAxisAngle(this.axis.set(1,0,0),-weight*.98)
    spine.quaternion.premultiply(this.world).premultiply(this.q).premultiply(this.world.invert())
  }

  private saveArms(){
    if(this.adjustedArms)return
    this.arms.forEach((arm,i)=>this.armPose[i].forEach((q,j)=>q.copy(arm[j].quaternion)))
    this.adjustedArms=true
  }

  // Pull the elbows in, then open the arms for balance before touchdown.
  private poseArms(amount:number,dir:number,raft=false,spread=false){
    this.saveArms()
    this.arms.forEach((arm,i)=>{
      const side=i===0?-1:1
      for(let j=0;j<2;j++){
        const bone=arm[j]
        bone.getWorldPosition(this.origin)
        arm[j+1].getWorldPosition(this.axis).sub(this.origin).normalize()
        if(spread)this.target.set(side,j===0?-.31+side*dir*.32:.12,-.17)
        else if(raft)this.target.set(side*(j===0?.85:.57),j===0?-.44:.22,-.48)
        else this.target.set(j===0?side*.48:-side*.8,j===0?-.75:.34+dir*side*.17,j===0?.34:-.66)
        this.target.applyQuaternion(this.root.quaternion).normalize().lerp(this.axis,1-amount).normalize()
        bone.parent!.getWorldQuaternion(this.world)
        this.q.setFromUnitVectors(this.axis,this.target)
        bone.quaternion.premultiply(this.world).premultiply(this.q).premultiply(this.world.invert())
      }
    })
  }

  grip(weight=1){
    this.saveArms()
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
  update(dt: number, pose: string, speed: number, lean: number, elapsed: number, spin=0, board=0, slideLeft=.93-elapsed, raft=false, doubleLanding=false,ledge=0,transferArc=0) {
    if (pose !== this.previous) {
      this.recovery=doubleLanding&&pose==='run'?.34:.25
      this.landing = (pose === 'run' || pose === 'idle') && (this.previous === 'jump' || this.previous === 'fall') ? this.recovery : 0
      this.previous = pose
    }
    this.landing = Math.max(0, this.landing - dt)
    switch (pose) {
      case 'idle': this.play('Idle_Loop', board ? .21 : .16); break
      case 'walk': this.play('Walk_Loop', .14); break
      case 'jump':
        if (elapsed < .39) this.play('NinjaJump_Idle_Loop', .14)
        else this.play('Jump_Loop', .21)
        break
      case 'zip': case 'vine': case 'fall': this.play('Jump_Loop', .13); break
      case 'slide':
        if (elapsed < .18) this.play('Slide_Start', .069, .11).timeScale = 2.58
        else if (slideLeft > .14) this.play('Slide_Loop', .076)
        else this.play('Slide_Exit', .055).timeScale = 2.54
        break
      case 'roll': this.play('Roll', .07, .08).timeScale = 1.98; break
      case 'hit': this.play('Hit_Chest', .056).timeScale = 1.45; break
      case 'death': this.play('Death01', .085).timeScale = 1.6; break
      case 'victory': this.play('Yes', .15); break
      default:
        if (this.landing > .09) this.play('Jump_Land', .071).timeScale = this.recovery>.25?1.13:1.52
        else if (speed < 6.5) this.play('Jog_Fwd_Loop', .12).timeScale = 1.37
        else {
          // Two footfalls per clip. Follow the length of the diagonal stride during lane changes.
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
    if(this.adjustedArms){
      this.arms.forEach((arm,i)=>this.armPose[i].forEach((q,j)=>arm[j].quaternion.copy(q)))
      this.adjustedArms=false
    }
    this.mixer.update(dt)
    this.lean = THREE.MathUtils.damp(this.lean, clamp(lean, -1, 1), 16, dt)
    this.footing=THREE.MathUtils.damp(this.footing,ledge,13,dt)
    const balance=pose==='run'?this.footing:0
    const counter=balance*Math.sin(this.flutter*.39)
    this.body.rotation.set(0,Math.PI-.29*this.lean,-.19*this.lean+.046*counter,'ZXY')
    const phase=1-this.landing/this.recovery
    const load=smooth(phase,0,.29)*(1-smooth(phase,.29,1))*(this.recovery>.25?1.45:1)
    const turn=Math.sin(Math.abs(spin)*.5)
    const twist=turn*Math.sign(spin)
    if(turn>.001){
      this.poseArms(.89*turn,Math.sign(spin))
      this.tuck(.19*turn)
    }
    else if(balance>.01)this.poseArms(.77*balance,counter-this.lean,false,true)
    else if(board>0||transferArc>0){
      const grip=board*(raft?.53+.27*Math.abs(this.lean):.68)
      this.poseArms(grip,this.lean,raft)
      if(transferArc>0)this.poseArms(transferArc*.84,this.lean,raft,!raft)
    }
    // Keep a low stance on board and absorb the first step after a landing.
    if(board>0)this.tuck(board*(.115+.08*Math.abs(this.lean))+.16*load)
    const sway=.15*counter+.34*this.lean-.56*twist+.13*Math.sin(this.flutter)*this.wind
    // Integrate in short steps to keep the pendant stable on slow devices.
    for(let left=dt;left>0;left-=1/120){
      const step=Math.min(left,1/120)
      this.swingSpeed+=((sway-this.swing)*125-this.swingSpeed*11)*step
      this.swing+=this.swingSpeed*step
    }
    if(pose==='run')this.tuck(.038+.21*load+.068*Math.abs(this.lean)+.038*clamp((speed-9)/12,0,1))
    this.wind = THREE.MathUtils.damp(this.wind, pose === 'death' ? 0 : pose === 'idle' ? board : 1, 10, dt)
    this.charm.rotation.set(.17+.26*load+.09*this.wind,0,this.swing)
    this.air = THREE.MathUtils.damp(this.air, pose === 'jump' || pose === 'fall' ? 1 : 0, 10, dt)
    this.flutter += dt * (2.9 + this.wind * (7.4 + speed * .42))
    // Lag the wave as it travels from the knot down the bias-cut end.
    for (let i = 0; i < this.scarf.length; ++i) {
      const { bone, rest } = this.scarf[i]
      const phase = this.flutter - i * 1.38
      const angle = i === 0 ? -.05 - this.wind * .24 : i === 1 ? -.78 + .31 * this.wind : i === 2 ? -.52 + .45 * this.wind : -.04
      const flutter = Math.sin(phase) * (.034 + .093 * this.wind)
      this.angles.set(angle + flutter + this.air * .12 - load*.14, Math.cos(phase) * .19 + counter*.071 - this.lean*i*.042 + twist*(.12+i*.055), Math.sin(phase * .76) * .085 + this.lean * .056 - twist*.13)
      this.wave.setFromEuler(this.angles)
      bone.quaternion.copy(rest).multiply(this.wave)
    }
  }
}
