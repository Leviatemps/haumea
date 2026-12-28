/** One fixed-tempo soundtrack, two independent soundscapes and a mono effects reel.
 * The Web Audio clock drives the score and transients, even at a low render rate.
 * Asset sources, processing and cue boundaries are in scripts/audio.
 */
const tracks = ['monume', 'canopee', 'chutes'] as const
type Track = (typeof tracks)[number]
type Loop = { source: AudioBufferSourceNode, level: GainNode }

// Offset in the reel, duration in seconds, peak gain before the effects bus.
const cues: Record<string, readonly [number, number, number]> = {
  click: [3, .26, .26],
  coin: [3.3, .55, .035],
  shield: [3.9, .92, .4],
  bonus: [4.9, 1.48, .42],
  start: [6.5, 1.74, .53],
  death: [8.3, 2.26, .51],
  roar: [10.6, 2.88, .43],
  jump: [13.6, .55, .46],
  slide: [14.2, .75, .44],
  roll: [14.2, .75, .41],
  turn: [15, .66, .35],
  land: [15.7, .53, .43],
  crack: [16.3, .64, .22],
  crash: [16.3, 1.45, .59],
  lane: [17.8, .26, .29]
}
const clamp = (x: number) => Math.min(1, Math.max(0, x))

type Graph = {
  ctx: AudioContext
  music: GainNode
  fx: GainNode
  out: GainNode
  echo: GainNode
}

function graph(ctx: AudioContext): Graph {
  const out = ctx.createGain()
  const safety = ctx.createDynamicsCompressor()
  safety.threshold.value = -7
  safety.knee.value = 6
  safety.ratio.value = 9
  safety.attack.value = .002
  safety.release.value = .14
  out.connect(safety).connect(ctx.destination)
  const music = ctx.createGain()
  const fx = ctx.createGain()
  music.connect(out)
  fx.connect(out)
  // Two dark reflections in an enclosed shrine. No feedback loop.
  const echo = ctx.createGain()
  const wall = ctx.createBiquadFilter()
  wall.frequency.value = 3200
  echo.connect(wall)
  for (const [time, gain, pan] of [[.092, .25, -.4], [.162, .14, .6]]) {
    const delay = ctx.createDelay(.2)
    const amount = ctx.createGain()
    const position = ctx.createStereoPanner()
    delay.delayTime.value = time
    amount.gain.value = gain
    position.pan.value = pan
    wall.connect(delay).connect(amount).connect(position).connect(fx)
  }
  return { ctx, music, fx, out, echo }
}

export class Sound {
  private env?: Graph
  private loops = new Map<Track, Loop>()
  private reel?: AudioBuffer
  private music = .56
  private sfx = .75
  private muted = false
  private mode = 'menu'
  private area = 'jungle'
  private intensity = 0
  private tension=0
  private nextPulse=0
  private step = 0
  private nextStep = 0
  private lastCoin = -5
  private coinIndex = 0
  private pendingStart = -5

  /** Must be called directly from a pointer or keyboard event. */
  unlock(): void {
    if (this.muted || !window.AudioContext) return
    if (!this.env) {
      let ctx: AudioContext
      try {
        ctx = new AudioContext({ latencyHint: 'interactive', sampleRate: 32000 })
      } catch {
        try { ctx = new AudioContext() } catch { return }
      }
      this.env = graph(ctx)
      this.set(this.music, this.sfx, this.muted)
      document.addEventListener('visibilitychange', this.visibility)
      void this.load(ctx)
    }
    const { ctx } = this.env
    if (ctx.state !== 'running') void ctx.resume().catch(() => undefined)
  }

  private visibility = () => {
    const ctx = this.env?.ctx
    if (ctx) void (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => undefined)
  }

  private prepared=new Map<string,Promise<AudioBuffer|undefined>>()

  private decode(ctx:BaseAudioContext,file:string){
    const cached=this.prepared.get(file)
    if(cached)return cached
    const job=fetch('./assets/audio/'+file)
      .then(response=>{
        if(!response.ok)throw new Error(String(response.status))
        return response.arrayBuffer()
      })
      .then(bytes=>ctx.decodeAudioData(bytes))
      .catch(error=>{
        this.prepared.delete(file)
        console.warn('Lecture audio impossible',file,error)
        return undefined
      })
    this.prepared.set(file,job)
    return job
  }

  // Decode before the first gesture without opening an output device.
  async prepare(){
    if(this.muted||!window.OfflineAudioContext)return
    let ctx:OfflineAudioContext
    try{ctx=new OfflineAudioContext(2,1,32000)}catch{return}
    for(const file of ['echos.wav','foret.mp3','chutes.mp3','monume.mp3']){
      if(this.env)return
      await this.decode(ctx,file)
    }
  }

  private async load(ctx: AudioContext) {
    const decode=(file:string)=>this.decode(ctx,file)
    const loop = (track: Track, buffer: AudioBuffer | undefined, at: number) => {
      if (!buffer || !this.env || ctx.state === 'closed') return
      const source = ctx.createBufferSource()
      const level = ctx.createGain()
      source.buffer = buffer
      source.loop = true
      level.gain.value = 0
      source.connect(level).connect(track === 'monume' ? this.env.music : this.env.fx)
      source.start(at)
      this.loops.set(track, { source, level })
    }
    const fx = decode('echos.wav').then(buffer => {
      this.reel = buffer
      if (this.mode === 'running' && ctx.currentTime - this.pendingStart < 1.5) this.play('start')
    })
    const landscape = (['canopee', 'chutes'] as const).map(async track => {
      const buffer = await decode(track === 'canopee' ? 'foret.mp3' : track + '.mp3')
      loop(track, buffer, ctx.currentTime)
      this.mix()
    })
    const theme = await decode('monume.mp3')
    loop('monume', theme, ctx.currentTime)
    this.mix()
    await Promise.all([fx, ...landscape])
  }

  set(music: number, sfx: number, muted: boolean): void {
    this.music = clamp(music)
    this.sfx = clamp(sfx)
    this.muted = muted
    if (!this.env) return
    const env = this.env
    const now = env.ctx.currentTime
    env.out.gain.setTargetAtTime(muted ? 0 : .95, now, .016)
    env.music.gain.setTargetAtTime(this.music, now, .022)
    env.fx.gain.setTargetAtTime(this.sfx, now, .022)
  }

  private mix() {
    if (!this.env) return
    const now = this.env.ctx.currentTime
    const running = this.mode === 'running'
    const paused = this.mode === 'pause'
    const enclosed = ['mine','crystal','vault'].includes(this.area) || this.area === 'cave' || this.area === 'temple'
    const wet = this.area==='rapids'||this.area==='torrent'?.72:this.area === 'fork'||this.area === 'swing' ? .35 : this.area === 'lake' ? .61 : this.area === 'falls' || this.area === 'reef' || this.area==='descent' ? .49 : this.area === 'bridge' ? .23 : .027
    const levels = {
      monume: paused ? .14 : this.mode === 'dead' ? .24 : running ? .52 : .38,
      canopee: paused ? .14 : enclosed ? .12 : running ? .24 : .37,
      chutes: paused ? .06 : wet
    }
    this.env.echo.gain.setTargetAtTime(enclosed ? .86 : .14, now, .25)
    this.loops.forEach(({level}, key) => {
      level.gain.setTargetAtTime(levels[key], now, paused ? .072 : .28)
    })
  }

  update(mode: string, speed: number, biome: string, grounded: boolean, rails=false, danger=0): void {
    const tension=Math.round(12*danger)/12
    const intensity = Math.round(clamp((speed - 9) / 10) * 32) / 32
    if (this.tension!==tension || this.mode !== mode || this.area !== biome || intensity !== this.intensity) {
      this.tension=tension
      this.mode = mode
      this.area = biome
      this.intensity = intensity
      this.mix()
    }
    if (!this.env || mode !== 'running' || this.muted || !this.reel) return
    const now = this.env.ctx.currentTime
    // A soft double beat under the percussion, routed through the music bus.
    if(tension>.08&&now>=this.nextPulse&&this.music>0){
      const ctx=this.env.ctx
      for(const dt of [0,.148]){
        const at=now+dt,osc=ctx.createOscillator(),gain=ctx.createGain()
        osc.frequency.setValueAtTime(dt?128:151,at)
        osc.frequency.exponentialRampToValueAtTime(54,at+.124)
        gain.gain.setValueAtTime(.0001,at)
        gain.gain.exponentialRampToValueAtTime((dt?.092:.15)*tension,at+.011)
        gain.gain.exponentialRampToValueAtTime(.0001,at+.15)
        osc.connect(gain).connect(this.env.music)
        osc.onended=()=>{osc.disconnect();gain.disconnect()}
        osc.start(at);osc.stop(at+.16)
      }
      this.nextPulse=now+.74-.23*tension
    }
    if (rails) {
      // Two wheelsets crossing a joint every three metres.
      if(now+.02>=this.nextStep){
        const beat=Math.max(now,this.nextStep)
        this.fire(.6,.135,.124,-.18,1.52,beat)
        this.fire(.9,.13,.094,.18,1.71,beat+1.08/speed)
        this.nextStep=beat+3/speed
      }
      return
    }
    if (!grounded) {
      this.nextStep = now + .093
      return
    }
    if (now + .026 < this.nextStep) return
    if (this.nextStep < now - .075) this.nextStep = now
    const surface = biome === 'bridge' ? 1 : biome === 'jungle' || biome === 'grove' || biome === 'hill' ? 2 : 0
    const left = this.step % 2 === 0
    const offset = (3 * surface + this.step % 3) * .3
    this.fire(offset, .28, .172 + Math.random() * .047, left ? -.13 : .13,
      .93 + .14 * Math.random(), Math.max(this.nextStep, now))
    this.step++
    // Match Hero's two foot contacts per sprint cycle, including speed bonuses.
    this.nextStep += 1 / Math.min(4.75, Math.max(3.1, 3.2 + (speed - 9) * .12))
  }

  play(name: string, pan = 0): void {
    if (!this.env || this.muted || !Object.hasOwn(cues, name)) return
    const now = this.env.ctx.currentTime
    if (name === 'click' && !this.reel) {
      // The first user gesture may precede the download of the sound reel.
      const tone = this.env.ctx.createOscillator()
      const envelope = this.env.ctx.createGain()
      tone.frequency.setValueAtTime(1174.66, now)
      tone.frequency.exponentialRampToValueAtTime(587.33, now + .034)
      envelope.gain.setValueAtTime(.043, now)
      envelope.gain.exponentialRampToValueAtTime(.0001, now + .092)
      tone.connect(envelope).connect(this.env.fx)
      tone.onended = () => { tone.disconnect(); envelope.disconnect() }
      tone.start(now)
      tone.stop(now + .1)
      return
    }
    const musicalRate = this.mode === 'running' ? 1 + .095*this.intensity + .04*this.tension : 1
    let rate = name === 'bonus' || name === 'shield' ? musicalRate : 1
    if (name === 'coin') {
      this.coinIndex = now - this.lastCoin > .69 ? 0 : (this.coinIndex + 1) % 6
      this.lastCoin = now
      rate = musicalRate * 2 ** ([0, 3, 5, 7, 10, 12][this.coinIndex] / 12)
    } else if (name === 'start') {
      this.pendingStart = now
      this.nextStep = now + .06
      this.lastCoin = -5
    } else if (name === 'roll') {
      rate = 1.38
      this.fire(...cues.land, pan, 1.22, now + .28)
    } else if (name === 'roar' || name === 'land' || name === 'lane') {
      rate = .91 + .14 * Math.random()
      if (name === 'land') this.nextStep = now + .19
    }
    this.fire(...cues[name], pan, rate, now)
  }

  private fire(offset: number, duration: number, gain: number, pan: number, rate: number, when: number) {
    if (!this.env || !this.reel || !this.sfx) return
    const { ctx, fx, echo } = this.env
    const voice = ctx.createBufferSource()
    const level = ctx.createGain()
    const position = ctx.createStereoPanner()
    voice.buffer = this.reel
    voice.playbackRate.value = rate
    level.gain.value = gain
    position.pan.value = Math.max(-1, Math.min(1, pan))
    voice.connect(level).connect(position)
    position.connect(fx)
    position.connect(echo)
    voice.onended = () => {
      voice.disconnect()
      level.disconnect()
      position.disconnect()
    }
    voice.start(when, offset, duration)
  }

  dispose(): void {
    document.removeEventListener('visibilitychange', this.visibility)
    this.loops.forEach(({ source }) => source.stop())
    this.loops.clear()
    void this.env?.ctx.close().catch(() => undefined)
    this.env = undefined
    this.reel = undefined
  }
}
