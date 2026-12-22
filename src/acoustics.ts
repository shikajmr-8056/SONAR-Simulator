// Coordinates in metres, +x east and +z south. The physical array is
// modelled in the horizontal plane for a two-dimensional bearing.
export type Point = { x: number; z: number }
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const rad = Math.PI / 180
export const wrap = (a: number) => ((a % 360) + 360) % 360
export const delta = (a: number, b: number) => wrap(a - b + 180) - 180
export const angle = (from: Point, to: Point) =>
  wrap(Math.atan2(to.x - from.x, from.z - to.z) / rad)
export const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))
export const offsets = [
  [-0.0425, -0.0475],
  [0.0425, -0.0475],
  [0.0425, 0.0475],
  [-0.0425, 0.0475],
]
export function arrivalTimes(mic: Point, src: Point) {
  return offsets.map(([x, z]) => distance({ x: mic.x + x, z: mic.z + z }, src) / 343)
}
export function estimate(arrival: number[]) {
  const [a, b, c, d] = arrival
  return wrap(Math.atan2((a + d - b - c) / 0.085, (c + d - a - b) / 0.095) / rad)
}

export type Tone = 'Ambulance' | 'Fire engine' | 'Fan' | 'Pump'
export function sirenHz(kind: Tone, t: number) {
  return kind === 'Ambulance' ? 940 + 330 * Math.sin(6.4 * t) : 660 + 195 * Math.sin(2.6 * t)
}
export function faultDepth(kind: Tone, t: number, type: number) {
  if (type === 0)
    return 0.42 + 0.58 * Math.pow(Math.abs(Math.sin((kind === 'Fan' ? 33 : 47) * t)), 4)
  if (type === 1) return 0.65 + 0.33 * Math.sin(30 * t)
  return 0.58 + 0.4 * Math.abs(Math.sin(12 * t))
}
export type Source = Point & { kind: Tone; power: number; type: number }
export const bands = 32
// A low-cost spectral surrogate. Every step synthesizes a sensor frame
// independently of speaker playback, then compares it with its noise floor.
export class Detector {
  score = 0
  confirmed = false
  counter = 0
  bearing: number | null = null
  actual = 0
  range = 0
  delays = [0, 0, 0, 0]
  levels = [0, 0, 0, 0]
  bins = Array<number>(bands).fill(0)
  spikes: number[][] = []
  voltage = Array<number>(12).fill(0)
  history: number[] = []
  lastBand = -1
  sweep = 0
  update(
    t: number,
    mic: Point,
    source: Source | null,
    industrial: boolean,
    noise: number,
    threshold: number,
  ) {
    const baseline = industrial ? 0.16 : 0.11
    const ref = (i: number) =>
      baseline * (0.28 + 1.7 * Math.exp(-i / 6) + 0.45 * Math.cos(i * 0.62) ** 2)
    const input = this.bins.map(
      (_, i) =>
        ref(i) * (1 + 0.25 * Math.sin(i * 13 + t * 5) + 0.17 * Math.sin(t * 9 - i)) +
        noise * 0.042 * (1 + Math.cos(i * 16 + t * 23)),
    )
    const raw = source ? arrivalTimes(mic, source) : [0, 0, 0, 0]
    const dist = source ? distance(mic, source) : 0
    if (source) {
      const power = source.power / (1 + dist / 30)
      const center = sirenHz(source.kind, t) / 50
      for (let i = 0; i < bands; i++) {
        if (industrial)
          input[i] +=
            power *
            faultDepth(source.kind, t, source.type) *
            (0.3 + 0.28 * Math.sin(i * 3 + t) ** 2 + 0.32 * (i % 5 === 1 ? 1 : 0))
        else input[i] += power * 1.6 * Math.exp(-((i - center) ** 2) / 3)
      }
    }
    this.bins = input
    const excess = input.map((a, i) => Math.max(0, a - ref(i) - noise * 0.042))
    const peak = Math.max(...excess)
    const strongest = excess.indexOf(peak)
    const mean = excess.reduce((a, b) => a + b, 0) / bands
    this.sweep = this.sweep * 0.82 + (peak > 0.15 && this.lastBand !== strongest ? 0.18 : 0)
    this.lastBand = strongest
    const feature = industrial ? mean * 5.2 : peak * (0.36 + this.sweep * 1.7)
    // 12 leaky integrate-and-fire units, sampled at 20 Hz. No learned weights.
    const fired = this.voltage.map((v, i) => {
      const drive = 0.05 + feature * (0.36 + i * 0.058) + excess[(i * 3) % bands] * 0.46
      v = v * 0.8 + drive
      this.voltage[i] = v >= 1 ? 0 : v
      return +(v >= 1)
    })
    this.spikes.push(fired)
    if (this.spikes.length > 60) this.spikes.shift()
    const rate =
      this.spikes
        .slice(-5)
        .flat()
        .reduce((a, b) => a + b, 0) / 60
    this.score += 0.28 * (clamp(feature * 0.72 + 0.63 * rate) - this.score)
    this.history.push(this.score)
    if (this.history.length > 80) this.history.shift()
    this.counter =
      this.score >= threshold ? Math.min(15, this.counter + 1) : Math.max(0, this.counter - 2)
    if (this.counter >= 15) this.confirmed = true
    if (!this.counter) this.confirmed = false
    this.levels = raw.map((v, i) =>
      clamp(
        ((baseline + mean * 0.7 + peak * 0.28) * (1 + 0.13 * Math.cos(i + 21 * t))) /
          (1 + (v - raw[0]) * 10),
      ),
    )
    if (!source || dist < 0.25) {
      this.bearing = null
      this.range = 0
      this.delays.fill(0)
      return
    }
    const samples = raw.map((v, i) => v * 32000 + 0.18 * noise * Math.sin(t * 9.7 + 3.8 * i))
    this.delays = samples.map((a) => ((a - samples[0]) / 32000) * 1e6)
    const current = estimate(samples)
    this.bearing =
      this.bearing === null ? current : wrap(this.bearing + delta(current, this.bearing) * 0.62)
    this.actual = angle(mic, source)
    // Range is an extra simulated observation, unavailable from bearing alone.
    this.range = dist * (1 + 0.045 * noise * Math.sin(5 * t))
  }
}
