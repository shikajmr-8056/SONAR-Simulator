import { faultDepth, sirenHz, distance, type Point } from './acoustics'
import { Lab, machines } from './simulation'

type Voice = {
  gain: GainNode
  pan: StereoPannerNode
  osc: OscillatorNode
  noise: AudioBufferSourceNode
  filter: BiquadFilterNode
  buzz: GainNode
  volume: GainNode
}
// All loops and timbres are generated inside the browser. Nothing is recorded.
export class Mixer {
  context?: AudioContext
  out?: GainNode
  buffer?: AudioBuffer
  voices: Voice[] = []
  enabled = false
  master = 0.53
  ambient = 0.66
  effects = 0.68
  observer = false
  create(ctx: AudioContext) {
    const gain = ctx.createGain(),
      pan = ctx.createStereoPanner()
    gain.gain.value = 0
    gain.connect(pan).connect(this.out!)
    const osc = ctx.createOscillator(),
      noise = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter()
    noise.buffer = this.buffer!
    noise.loop = true
    const buzz = ctx.createGain(),
      volume = ctx.createGain()
    osc.connect(volume).connect(gain)
    noise.connect(filter).connect(buzz).connect(gain)
    filter.type = 'bandpass'
    osc.start()
    noise.start(0, Math.random() * 2)
    return { gain, pan, osc, noise, filter, buzz, volume }
  }
  async toggle() {
    if (!this.context) {
      const ctx = (this.context = new AudioContext())
      this.out = ctx.createGain()
      this.out.gain.value = 0
      const limiter = ctx.createDynamicsCompressor()
      limiter.threshold.value = -14
      limiter.ratio.value = 12
      this.out.connect(limiter).connect(ctx.destination)
      this.buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
      const a = this.buffer.getChannelData(0)
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
      this.voices = Array.from({ length: 10 }, () => this.create(ctx))
    }
    await this.context.resume()
    this.enabled = !this.enabled
    if (!this.enabled) this.out!.gain.setTargetAtTime(0, this.context.currentTime, 0.03)
  }
  update(l: Lab, cam: { x: number; z: number; yaw: number }) {
    if (!this.enabled || !this.context) return
    const ctx = this.context,
      t = l.time
    const set = (a: AudioParam, v: number, dt = 0.04) => a.setTargetAtTime(v, ctx.currentTime, dt)
    set(this.out!.gain, l.paused ? 0 : this.master)
    const ear = this.observer ? cam : l.sensor,
      yaw = this.observer ? cam.yaw : 0
    const voice = (
      i: number,
      p: Point,
      hz: number,
      amp: number,
      tone: OscillatorType,
      buzz: number,
      band: number,
      vol: number,
    ) => {
      const a = this.voices[i],
        d = distance(p, ear)
      const side = (p.x - ear.x) * Math.cos(yaw) - (p.z - ear.z) * Math.sin(yaw)
      if (a.osc.type !== tone) a.osc.type = tone
      set(a.pan.pan, (0.87 * side) / (d + 1.2))
      set(a.gain.gain, amp / (1 + d / 15))
      set(a.osc.frequency, hz, 0.021)
      set(a.buzz.gain, buzz)
      set(a.volume.gain, vol)
      set(a.filter.frequency, band)
    }
    if (l.industrial) {
      machines.forEach((m, i) => {
        const fan = m.kind === 'Fan'
        voice(
          i,
          m,
          (fan ? 76 : 114) + i * 3 + Math.sin(t * 4 + i) * 1.5,
          l.isolated && l.fault === i ? 0 : this.ambient * 0.127,
          fan ? 'triangle' : 'sine',
          fan ? 1.5 : 0.83,
          fan ? 522 : 343,
          0.53,
        )
      })
    } else {
      const cars = l.cars.filter((c) => !c.ev).sort((a, b) => distance(a, ear) - distance(b, ear))
      for (let i = 0; i < 8; i++) {
        const c = cars[i]
        if (!c) {
          set(this.voices[i].gain.gain, 0)
          continue
        }
        voice(
          i,
          c,
          55 + c.speed * 10 + (c.id % 19),
          this.ambient * 0.075,
          'triangle',
          1.32,
          230 + c.speed * 78,
          0.47,
        )
      }
    }
    const s = l.source
    if (s && l.industrial) {
      const depth = faultDepth(s.kind, t, s.type)
      voice(
        8,
        s,
        [214, 102, 380][s.type] + depth * 24,
        this.effects * 0.46 * s.power * depth,
        'sawtooth',
        s.type === 2 ? 1.7 : 0.42,
        1040 + depth * 320,
        0.5,
      )
      voice(
        9,
        s,
        630 + depth * 95,
        this.effects * 0.25 * s.power * depth ** 3,
        'triangle',
        2.11,
        2100,
        0.32,
      )
    } else if (s) {
      const hz = sirenHz(s.kind, t)
      voice(8, s, hz, this.effects * 0.48, 'sine', 0, 1000, 1)
      voice(
        9,
        s,
        hz * 1.997,
        this.effects * (s.kind === 'Ambulance' ? 0.115 : 0.19),
        'triangle',
        0,
        1200,
        1,
      )
    } else for (const v of this.voices.slice(8)) set(v.gain.gain, 0)
  }
  dispose() {
    this.context?.close()
  }
}
