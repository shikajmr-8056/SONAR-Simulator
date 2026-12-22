import { Detector, type Point, type Source, angle, delta, distance, clamp, rad } from './acoustics'
export const roads = ['North', 'East', 'South', 'West']
export const emergency = ['Ambulance', 'Fire engine'] as const
export type Vehicle = (typeof emergency)[number]
export type Scene = 'Traffic' | 'Industrial'
export type Signal = 'green' | 'amber' | 'red'
export const stepSize = 1 / 60
export type Car = Point & {
  id: number
  road: number
  lane: number
  s: number
  speed: number
  max: number
  len: number
  model: number
  ev?: Vehicle
  color: number
}
export const phaseTimes = [20, 3, 2, 20, 3, 2]
const palettes = [
  0xf9f6e7, 0xffbf3b, 0x4489bb, 0xe45c42, 0xb5cad6, 0x39526a, 0xe8e7dc, 0x3ba59e, 0xe58436,
  0x5571a5,
]
export const local = (road: number, x: number, z: number): Point =>
  [
    { x, z },
    { x: -z, z: x },
    { x: -x, z: -z },
    { x: z, z: -x },
  ][road]
export const position = (road: number, lane: number, s: number) => local(road, 1.62 + 3.2 * lane, s)
const line = -10.15
export const machines = [
  [-12, -11],
  [0, -12],
  [12, -11],
  [-12, 0],
  [12, 0],
  [-12, 11],
  [0, 12],
  [12, 11],
].map(([x, z], i) => ({
  x,
  z,
  kind: i % 2 ? ('Pump' as const) : ('Fan' as const),
  id: 'M0' + (i + 1),
}))
export const faultNames = {
  Fan: ['Bearing wear', 'Blade imbalance', 'Mechanical rubbing'],
  Pump: ['Bearing wear', 'Shaft misalignment', 'Cavitation'],
}
export const initialSensor = { x: 0, z: 0 }
export const validSensor = (p: Point) =>
  Math.max(Math.abs(p.x), Math.abs(p.z)) < 16.5 &&
  machines.every((m) => Math.abs(m.x - p.x) > 4.9 || Math.abs(m.z - p.z) > 4.1)
export const clock = (t: number) =>
  [Math.floor(t / 60), Math.floor(t % 60)].map((a) => String(a).padStart(2, '0')).join(':')
export class Lab {
  time = 0
  paused = false
  speed = 1
  scene: Scene
  frames = 0
  seed = 32
  nextId = 0
  cars: Car[] = []
  phase = 0
  remain = 12
  cooldown = Array(8).fill(0)
  sensor: Point
  detector = new Detector()
  noise = 0.32
  threshold = 0.57
  density = 1
  logs: { t: number; msg: string }[] = []
  placing: Vehicle | null = null
  priority = -1
  state: 'Normal' | 'Changing' | 'Clearing' | 'Priority' | 'Recovery' = 'Normal'
  response = 0
  passed = 0
  wait = 0
  latency = 0
  total = 0
  started = 0
  identified = -1
  selected = 3
  moving = false
  fault = -1
  faultType = 0
  severity = 1
  isolated = false
  acknowledged = false
  candidates: number[] = []
  demo = false
  stage = 0
  constructor(scene: Scene = 'Traffic') {
    this.scene = scene
    this.sensor = scene === 'Traffic' ? { x: -7.9, z: -8.2 } : { ...initialSensor }
    if (scene === 'Traffic') {
      for (let r = 0; r < 4; r++)
        for (let l = 0; l < 2; l++) {
          const base = r % 2 ? -12.9 : -4 - l * 7 - r * 3
          for (let i = 0; i < (l === 0 ? 1 : 4); i++)
            this.create(r, l, base - i * (r % 2 ? 7.6 : 11), undefined, r % 2 ? 0 : 5)
          this.create(r, l, 12 + r * 4 + l * 9, undefined, 6)
        }
    }
    this.log(scene === 'Traffic' ? 'Traffic monitoring started' : 'Eight machines online')
  }
  log(msg: string) {
    this.logs.unshift({ t: this.time, msg })
    this.logs.length = Math.min(40, this.logs.length)
  }
  rand() {
    this.seed = (this.seed * 16807) % 2147483647
    return this.seed / 2147483647
  }
  get ev() {
    return this.cars.find((c) => c.ev)
  }
  get industrial() {
    return this.scene === 'Industrial'
  }
  get active() {
    return this.detector.confirmed && this.detector.bearing !== null
  }
  get source(): Source | null {
    const c = this.ev
    if (c?.ev && c.s < 36) return { x: c.x, z: c.z, kind: c.ev, power: 1.54, type: 0 }
    if (this.fault >= 0 && !this.isolated)
      return {
        ...machines[this.fault],
        power: [0.76, 1.12, 1.6][this.severity],
        type: this.faultType,
      }
    return null
  }
  get status() {
    if (this.industrial) {
      if (this.isolated) return 'Machine isolated'
      if (this.active)
        return this.candidates.length === 1
          ? this.acknowledged
            ? 'Alert acknowledged'
            : 'Anomaly detected'
          : 'Check direction'
      if (this.detector.score > 0.33) return 'Checking noise'
      return 'All systems healthy'
    }
    if (this.state === 'Recovery') return 'Restoring signals'
    if (this.state === 'Priority') return 'Priority green'
    if (this.state === 'Clearing' || this.state === 'Changing') return 'Clearing junction'
    if (this.active) return this.ev && this.ev.s > 10 ? 'Vehicle passed' : 'Siren detected'
    return this.detector.score > 0.3 ? 'Checking sound' : 'Listening'
  }
  get caption() {
    if (this.stage === 0)
      return this.industrial ? 'Listening to eight healthy machines' : 'Monitoring normal traffic'
    if (this.industrial && this.fault < 0) return 'Repair complete · monitoring resumed'
    if (this.industrial && this.active)
      return 'Abnormal sound localized · ' + this.candidates.map((i) => machines[i].id).join(' / ')
    if (!this.industrial && this.total && this.state === 'Normal')
      return 'Priority complete · normal traffic restored'
    if (this.state === 'Priority') return 'Emergency route open · ' + roads[this.priority]
    if (this.state === 'Changing' || this.state === 'Clearing')
      return 'Siren confirmed · clearing cross traffic'
    return this.status
  }
  create(road: number, lane: number, s: number, ev?: Vehicle, speed = 0) {
    const n = this.rand()
    const model = ev ? (ev === 'Ambulance' ? 4 : 5) : n < 0.12 ? 2 : n < 0.23 ? 3 : n < 0.55 ? 1 : 0
    const len = [4, 4.35, 5.1, 3.45, 5, 6.35][model]
    const c = {
      id: ++this.nextId,
      road,
      lane,
      s,
      ...position(road, lane, s),
      speed,
      max: ev ? 8 : 5.1 + this.rand() * 2.4,
      ev,
      len,
      model,
      color: palettes[Math.floor(this.rand() * palettes.length)],
    }
    this.cars.push(c)
    return c
  }
  dispatch(kind: Vehicle, r: number, s = -24, lane = 0) {
    if (this.ev || this.industrial || this.state !== 'Normal') return
    const len = kind === 'Ambulance' ? 5 : 6.35
    // Prefer the requested slot. Back up to the nearest safe gap in that lane.
    let pos = clamp(s, -40, -16.5)
    for (const b of this.cars
      .filter((c) => c.road === r && c.lane === lane)
      .sort((a, b) => b.s - a.s)) {
      const gap = (len + b.len) / 2 + 1.15
      if (Math.abs(pos - b.s) < gap) pos = b.s - gap
    }
    this.create(r, lane, pos, kind)
    this.placing = null
    this.started = this.time
    this.identified = -1
    this.wait = this.response = this.latency = 0
    this.detector = new Detector()
    this.log(kind + ' dispatched · ' + roads[r])
  }
  cancel() {
    if (!this.ev) return
    this.cars = this.cars.filter((c) => !c.ev)
    this.log('Emergency vehicle removed')
    if (this.state === 'Priority') {
      this.state = 'Recovery'
      this.remain = 3
    }
    this.detector = new Detector()
  }
  signal(r: number): Signal {
    if (this.state === 'Priority') return r === this.priority ? 'green' : 'red'
    if (this.state === 'Recovery') return r === this.priority && this.remain > 0 ? 'amber' : 'red'
    if (this.state === 'Clearing') return 'red'
    if (this.phase % 3 === 2 || r % 2 !== Number(this.phase >= 3)) return 'red'
    return this.phase % 3 === 0 ? 'green' : 'amber'
  }
  countdown(r: number) {
    if (this.state === 'Priority') return r === this.priority ? 'GO' : 'HOLD'
    if (this.state !== 'Normal')
      return this.signal(r) === 'amber' ? Math.ceil(this.remain) + 's' : 'HOLD'
    if (this.signal(r) !== 'red') return Math.ceil(this.remain) + 's'
    let dur = this.remain
    for (let p = (this.phase + 1) % 6; p !== 3 * (r % 2); p = (p + 1) % 6) dur += phaseTimes[p]
    return dur > 0 ? Math.ceil(dur) + 's' : 'HOLD'
  }
  queue(r: number) {
    return this.cars.filter((c) => c.road === r && c.s < line && c.speed < 0.8).length
  }
  get busy() {
    return this.cars.some((c) => c.s + c.len / 2 > line + 0.01 && c.s - c.len / 2 < 8.1)
  }
  get approach() {
    const a = (this.detector.bearing || 0) * rad
    const x = this.sensor.x + this.detector.range * Math.sin(a),
      z = this.sensor.z - this.detector.range * Math.cos(a)
    return Math.abs(x) > Math.abs(z) ? (x > 0 ? 1 : 3) : z > 0 ? 2 : 0
  }
  control(dt: number) {
    const c = this.ev
    if (c && c.speed < 0.6 && c.s < line) this.wait += dt
    if (this.active && c && this.state === 'Normal' && this.identified === -1 && c.s < line) {
      this.identified = this.approach
      this.priority = this.identified
      this.log(roads[this.priority] + ' priority requested')
      if (this.phase % 3 === 0) {
        this.phase++
        this.remain = 3
      }
      this.state = this.phase % 3 === 2 ? 'Clearing' : 'Changing'
    }
    if (this.state === 'Priority') {
      if (!c || c.s - c.len / 2 > 9.8 || this.time - this.started > 65) {
        this.passed = this.time - this.started
        if (c && c.s > 9.8) {
          this.log('Emergency vehicle cleared')
          this.total++
        } else {
          this.log('Priority timeout')
          this.identified = -1
        }
        this.state = 'Recovery'
        this.remain = 3
      }
      return
    }
    this.remain -= dt
    if (this.remain > 0) return
    if (this.state === 'Recovery') {
      if (this.remain > -2 || this.busy) return
      this.phase = this.priority % 2 ? 0 : 3
      this.remain = 20
      this.state = 'Normal'
      this.priority = -1
      this.log('Normal cycle resumed')
    } else if (this.state === 'Changing') {
      this.state = 'Clearing'
      this.remain = 2
      this.log('All-red clearance')
    } else if (this.state === 'Clearing') {
      if (this.busy) return
      if (c) {
        this.state = 'Priority'
        this.response = this.time - this.started
        this.log(roads[this.priority] + ' priority green')
      } else {
        this.state = 'Normal'
        this.phase = 0
        this.priority = -1
        this.remain = 20
      }
    } else {
      if (this.phase % 3 === 2 && this.busy) return
      this.phase = (this.phase + 1) % 6
      this.remain = phaseTimes[this.phase]
    }
  }
  traffic(dt: number) {
    this.control(dt)
    for (let k = 0; k < 8; k++) {
      const r = k >> 1,
        l = k % 2
      const lane = this.cars.filter((c) => c.road === r && c.lane === l).sort((a, b) => b.s - a.s)
      const green = this.signal(r) === 'green'
      let limit = Infinity
      for (const c of lane) {
        const front = c.s + c.len / 2
        const gap = Math.max(
          0,
          Math.min(limit, !green && front <= line + 0.001 ? line : Infinity) - front,
        )
        const target = Math.min(c.max, Math.sqrt(6 * gap), gap * 2.4)
        c.speed += clamp(target - c.speed, -6 * dt, 3.5 * dt)
        c.s += Math.min(gap, c.speed * dt)
        if (gap < 0.01) c.speed = 0
        Object.assign(c, position(r, l, c.s))
        limit = c.s - c.len / 2 - 1.12
      }
      this.cooldown[k] -= dt
      if (limit > -39 && this.cooldown[k] <= 0 && (l === 1 || !lane.some((c) => c.s < line))) {
        this.create(r, l, -44, undefined, 5)
        this.cooldown[k] = (2.7 + this.rand() * 3.5) / this.density
      }
    }
    this.cars = this.cars.filter((c) => c.s < (c.ev ? 37 : 48))
  }
  inject() {
    if (this.fault >= 0 || !this.industrial) return
    this.fault = this.selected
    this.started = this.time
    this.latency = 0
    this.acknowledged = this.isolated = this.moving = false
    this.log('Fault introduced · ' + machines[this.fault].id)
  }
  repair() {
    this.log(machines[this.fault].id + ' repaired and restarted')
    this.fault = -1
    this.isolated = false
    this.acknowledged = false
  }
  move(p: Point) {
    if (!validSensor(p)) return false
    this.sensor = p
    this.moving = false
    this.detector = new Detector()
    this.candidates = []
    this.log('Sensor repositioned')
    return true
  }
  detect() {
    const d = this.detector,
      prev = this.active
    d.update(this.time, this.sensor, this.source, this.industrial, this.noise, this.threshold)
    if (this.active && !prev) {
      this.latency = this.time - this.started
      this.log(
        (this.industrial ? 'Anomaly' : 'Siren') + ' detected · ' + Math.round(d.bearing!) + '°',
      )
    }
    this.candidates = []
    if (this.industrial && this.active) {
      machines.forEach((m, i) => {
        if (
          Math.abs(delta(angle(this.sensor, m), d.bearing!)) < 7 &&
          Math.abs(distance(this.sensor, m) - d.range) < Math.max(3, 0.32 * d.range)
        )
          this.candidates.push(i)
      })
    }
  }
  tick() {
    if (this.paused) return
    this.frames++
    this.time = this.frames * stepSize
    if (this.demo) {
      if (this.time >= 2 && this.stage === 0) {
        if (this.industrial) this.inject()
        else this.dispatch(this.placing || 'Ambulance', 1)
        this.stage++
      }
      if (this.industrial && this.stage === 1 && this.time > 10) {
        this.repair()
        this.stage++
      }
      if (
        this.time > (this.industrial ? 13 : 38) ||
        (!this.industrial && this.total > 0 && !this.ev && this.state === 'Normal')
      )
        this.demo = false
    }
    if (this.frames % 3 === 0) this.detect()
    if (!this.industrial) this.traffic(stepSize)
  }
}
