import * as T from 'three'
import { box, group, cyl, pipe, pi, ball, label, bake, contact } from './shapes'
import { machines, type Lab } from './simulation'
const iron = 0x40505c,
  body = 0x34414b,
  black = 0x1c2a32,
  yellow = 0xffb82c,
  pale = 0xe1e4d8,
  orange = 0xe86b25,
  blue = 0x3886a7
function pallet(g: T.Group, x: number, z: number) {
  for (let i = -1; i <= 1; i++) box(g, 0xa2653c, x + i, 0.21, z, 0.31, 0.39, 2.36)
  for (let i = -2; i <= 2; i++) box(g, 0xd59a5d, x, 0.49, z + 0.47 * i, 2.68, 0.19, 0.39)
  for (let i = 0; i < 2; i++) {
    box(g, 0xc3884d, x, 0.99 + i * 0.84, z, 2.12, 0.82, 1.96)
    for (const a of [-1, 1]) box(g, 0xe7bb76, x + 0.71 * a, 0.99 + i * 0.84, z, 0.135, 0.845, 2)
    box(g, pale, x, 0.91 + i * 0.84, z + 1, 0.55, 0.33, 0.02)
  }
}
function fork(p: T.Group, x: number, z: number) {
  const g = group(p, x, 0, z, -0.64)
  box(g, yellow, 0, 1.1, -0.14, 2.57, 1.36, 3.87, 0.23)
  box(g, black, 0, 1.71, 0.25, 2.25, 0.31, 2.83)
  box(g, iron, 0, 2.16, -0.36, 1.43, 1.12, 0.41)
  for (const i of [-1, 1]) {
    for (const j of [-1, 1]) {
      cyl(g, black, i * 1.27, 0.58, j * 1.37, 0.6, 0.44).rotation.z = pi / 2
      cyl(g, yellow, i * 1.5, 0.58, j * 1.37, 0.31, 0.035).rotation.z = pi / 2
      box(g, iron, i * 1.14, 2.71, j * 1.28, 0.14, 2.11, 0.14)
    }
    box(g, black, i * 0.77, 2.24, 1.94, 0.21, 4.37, 0.22)
    box(g, iron, i * 0.77, 0.19, 3.3, 0.26, 0.13, 2.83)
  }
  box(g, yellow, 0, 3.81, 0, 2.57, 0.18, 2.79)
  box(g, black, 0, 4.32, 1.93, 1.84, 0.19, 0.25)
}
function tank(p: T.Group, x: number, z: number) {
  cyl(p, iron, x, 0.3, z, 2.21, 0.6, 20)
  cyl(p, 0xa3b6bf, x, 3.35, z, 1.98, 5.82, 20)
  cyl(p, pale, x, 6.46, z, 1.98, 0.43, 20, 1.52)
  cyl(p, iron, x, 6.93, z, 0.64, 0.56)
  for (let i = 0; i < 4; i++) cyl(p, i === 2 ? orange : iron, x, 1 + i * 1.43, z, 2.02, 0.16, 20)
  for (let j = 0; j < 14; j++) box(p, iron, x, 0.61 + j * 0.43, z + 2.05, 1, 0.07, 0.12)
  for (const j of [-1, 1]) box(p, yellow, x + j * 0.47, 3.69, z + 2, 0.078, 6.83, 0.12)
}
function motor(g: T.Group, x: number, z: number) {
  cyl(g, blue, x, 1.42, z, 0.91, 2.67, 16).rotation.z = pi / 2
  for (let i = 0; i < 11; i++)
    cyl(g, 0x24637d, x - 1.1 + i * 0.207, 1.42, z, 0.99, 0.078, 16).rotation.z = pi / 2
  box(g, blue, x, 2.38, z, 1.21, 0.51, 1.22, 0.09)
  box(g, 0xffc234, x, 2.65, z, 0.43, 0.043, 0.53)
  box(g, blue, x, 0.73, z, 2.31, 0.41, 2.03)
}
function unit(root: T.Scene, i: number) {
  const m = machines[i],
    g = group(root, m.x, 0, m.z)
  contact(g, 0, 0, 11.1, 8.4)
  const base = group(g)
  box(base, body, 0, 0.28, 0, 7.78, 0.49, 5.62, 0.1)
  box(base, 0x52616a, 0, 0.53, 0, 7.52, 0.15, 5.39, 0.1)
  for (const x of [-3.5, 3.5])
    for (const z of [-2.4, 2.4]) cyl(base, 0xc8cec7, x, 0.66, z, 0.15, 0.19, 6)
  const active = group(g),
    shell = group(active),
    rotor = group(active)
  if (m.kind === 'Fan') {
    // Inclined axial fan with guard, support struts and service motor.
    const x = -0.81
    const housing = group(shell, x, 2.55, 0, 0.25)
    housing.rotation.x = -0.69
    const ring = (r: number, z: number, d: number, c: number) => {
      const mesh = new T.Mesh(
        new T.TorusGeometry(r, d, 7, 32),
        new T.MeshLambertMaterial({ color: c }),
      )
      mesh.position.z = z
      housing.add(mesh)
    }
    cyl(housing, black, 0, 0, -0.53, 2.43, 1.42, 24).rotation.x = pi / 2
    ring(2.37, -0.1, 0.32, orange)
    ring(2.44, 0.36, 0.202, yellow)
    for (let j = 1; j <= 4; j++) ring(j * 0.57, 0.7, 0.031, 0x819199)
    for (let k = 0; k < 8; k++) {
      const a = (k * pi) / 4
      pipe(housing, iron, [0, 0, 0.71], [2.38 * Math.cos(a), 2.38 * Math.sin(a), 0.67], 0.043)
    }
    const axis = group(active, x, 2.55, 0, 0.25)
    axis.rotation.x = -0.69
    axis.add(rotor)
    for (let k = 0; k < 7; k++) {
      const leaf = group(rotor, 0, 0, 0.34, k * 0)
      leaf.rotation.z = (k * pi * 2) / 7
      box(leaf, 0xc1d0cd, 0.14, 1.27, 0, 0.72, 1.64, 0.18, 0.08).rotation.z = -0.26
    }
    cyl(rotor, yellow, 0, 0, 0.69, 0.45, 0.34).rotation.x = pi / 2
    for (const u of [-1, 1]) box(shell, orange, x + u * 1.71, 1.39, 0.1, 0.37, 1.9, 1.61)
    box(shell, 0xb3bfc2, 2.58, 1.6, -0.54, 1.35, 2.09, 2.02, 0.09)
    box(shell, iron, 2.58, 1.75, 0.49, 0.95, 1.23, 0.09)
    for (let k = 0; k < 4; k++) box(shell, black, 2.57, 2.72, -0.97 + k * 0.21, 0.88, 0.07, 0.09)
  } else {
    motor(shell, -1.97, 0.14)
    rotor.position.set(0, 1.53, 0.14)
    cyl(rotor, yellow, 0, 0, 0, 0.41, 1.77).rotation.z = pi / 2
    box(rotor, black, 0, 0, 0, 0.18, 0.9, 0.19)
    cyl(shell, 0x15759b, 1.36, 1.58, 0.14, 1.22, 1.46, 18).rotation.z = pi / 2
    for (const x of [0.7, 2, 2.6])
      cyl(shell, 0x193e50, x, 1.58, 0.14, x < 2.2 ? 1.28 : 0.66, 0.13, 18).rotation.z = pi / 2
    pipe(shell, orange, [1.35, 1.61, 0.14], [1.35, 3.86, 0.14], 0.42)
    pipe(shell, orange, [1.35, 3.86, 0.14], [1.35, 3.86, -2.3], 0.42)
    pipe(shell, orange, [1.35, 3.86, -2.3], [1.35, 0.65, -2.3], 0.42)
    for (const z of [0.14, -2.3]) {
      ball(shell, orange, 1.35, 3.86, z, 0.458, 1)
      cyl(shell, body, 1.35, 3.21, z, 0.56, 0.16)
    }
    pipe(shell, 0xb4bec3, [2, 1.58, 0.14], [3.24, 1.58, 0.14], 0.48)
    pipe(shell, 0xb4bec3, [3.24, 1.58, 0.14], [3.24, 1.58, 2.1], 0.48)
    ball(shell, 0xb4bec3, 3.24, 1.58, 0.14, 0.527, 1)
    pipe(shell, body, [2.33, 1.81, 0.14], [2.33, 3, 0.14], 0.105)
    cyl(shell, pale, 2.33, 3, 0.18, 0.4, 0.27).rotation.x = pi / 2
    box(shell, 0xcd3621, 2.33, 3, 0.335, 0.049, 0.54, 0.04).rotation.z = 0.55
  }
  cyl(base, iron, 3.35, 1.99, -2.27, 0.104, 2.93)
  const light = new T.Mesh(
    new T.CylinderGeometry(0.19, 0.19, 0.71, 10),
    new T.MeshBasicMaterial({ color: 0x38ffab }),
  )
  g.add(light)
  light.position.set(3.35, 3.59, -2.27)
  bake(shell)
  bake(rotor)
  bake(base).userData.fixed = true
  const tag = label(g, m.id, 0, 0.43, 2.831, 2.25, 0.61, 0, '#273845')
  tag.rotation.x = -0.16
  return { g, active, rotor, light }
}
export function factory(root: T.Scene) {
  const p = group(root)
  for (let j = 0; j < 4; j++) {
    const g = group(p, 0, 0, 0, (-j * pi) / 2)
    const back = j === 0 || j === 3
    if (back) {
      box(g, 0x75818a, 0, 4, -24.8, 51, 8, 0.78)
      box(g, 0xc3cece, 0, 6.7, -24.31, 49, 1.89, 0.28)
      for (let i = -23; i <= 23; i += 2) box(g, body, i, 6.7, -24.1, 0.13, 2, 0.15)
      for (let i = -24; i <= 24; i += 6) {
        box(g, body, i, 4, -23.7, 0.56, 8.06, 0.68)
        box(g, yellow, i, 1.31, -23.7, 0.65, 2.61, 0.74)
      }
      for (let i = 0; i < 3; i++) {
        pipe(g, [iron, orange, 0x92aab2][i], [-23, 2.31 + i, -23], [23, 2.31 + i, -23], 0.32)
        for (let x = -22; x < 23; x += 3)
          pipe(g, body, [x, 2.31 + i, -23], [x + 0.16, 2.31 + i, -23], 0.4)
      }
    }
    for (let j = -36; j < 35; j += 3) {
      box(g, iron, j, 1, -30, 2.76, 2, 4)
      box(g, j % 2 ? 0xb3875f : 0xd69f5e, j, 2.83, -30, 2.4, 1.66, 3.57)
    }
    for (const x of [-14, 11]) {
      for (let i = 0; i < 4; i++) cyl(g, yellow, x + 1.5 * i, 0.67, -18.3, 0.088, 1.37)
      for (let i = 0; i < 2; i++)
        pipe(g, yellow, [x, 0.65 + i * 0.64, -18.3], [x + 4.54, 0.65 + i * 0.64, -18.3], 0.08)
    }
    for (let k = 0; k < 3; k++) pallet(g, 9 + k * 3, -20.87)
    if (back) {
      tank(g, -15, -20.63)
      tank(g, -10, -20.63)
      for (let i = 0; i < 4; i++) {
        const x = -4 + i * 2.62
        box(g, 0xd4d7c9, x, 1.73, -21.06, 2.46, 3.42, 1.36)
        box(g, black, x, 2.22, -20.33, 1.52, 1.34, 0.16)
        for (let y = 0; y < 3; y++) box(g, iron, x, 0.62 + 0.17 * y, -20.33, 1.37, 0.08, 0.12)
        box(g, 0x60eebc, x, 2.21, -20.21, 1, 0.52, 0.09)
      }
    } else {
      for (let i = -17; i < -3; i += 3.22) pallet(g, i, -20.55)
      fork(g, 0.76, -21.35)
      box(g, iron, 0, 0.48, -25.84, 49, 0.95, 3.31)
      for (let x = -23; x < 23; x += 0.61)
        cyl(g, 0xadb5b9, x, 1, -25.84, 0.26, 3.17).rotation.x = pi / 2
    }
  }
  bake(p).userData.fixed = true
  const units = machines.map((_, i) => unit(root, i))
  return {
    units,
    update: (lab: Lab, dt: number) =>
      units.forEach(({ active, rotor, light }, i) => {
        const t = lab.time
        const fault = lab.fault === i
        const stopped = fault && lab.isolated
        const vib = fault && !stopped ? (lab.severity + 1) * 0.055 : 0
        active.position.set(
          vib * Math.sin(72 * t),
          vib * 0.59 * Math.cos(t * 54),
          vib * Math.sin(105 * t),
        )
        if (!stopped)
          rotor.rotation[machines[i].kind === 'Fan' ? 'z' : 'x'] +=
            dt * (6.3 + i * 0.63 + vib * 19 * Math.sin(14 * t))
        const confirmed = lab.candidates.includes(i)
        light.material.color.setHex(
          stopped ? 0xeeb957 : confirmed ? (Math.sin(12 * t) > 0 ? 0xff3321 : 0x921b12) : 0x45ff9c,
        )
      }),
  }
}
