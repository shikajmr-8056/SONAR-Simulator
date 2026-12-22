import * as T from 'three'
import { box, group, cyl, pipe, pi, ball, label, bake, contact } from './shapes'
import type { Signal, Car } from './simulation'
const steel = 0x43515c,
  cream = 0xfbf2dc,
  dark = 0x1e303e,
  glass = 0x44738b,
  red = 0xee4235
function tree(p: T.Group, x: number, z: number, size = 1, i = 0) {
  const g = group(p, x, 0.2, z, i * 11)
  g.scale.setScalar(size)
  cyl(g, 0x895638, 0, 1.3, 0, 0.24, 2.6, 7, 0.14)
  const tints = [
    [0x629a43, 0x85b944, 0xaac943],
    [0x287963, 0x42a266, 0x6bbb60],
    [0x67983d, 0x92b544, 0xbed64c],
    [0x307f58, 0x479f52, 0x8bb937],
  ][i % 4]
  ball(g, tints[0], 0, 2.65, 0, 1.48)
  ball(g, tints[1], -0.5, 3.35, 0.24, 1.38)
  ball(g, tints[1], 0.72, 3.02, -0.4, 1.15)
  ball(g, tints[2], 0.12, 4.12, -0.12, 1.02)
}
function bench(p: T.Group, x: number, z: number) {
  for (const u of [-0.87, 0.87]) box(p, steel, x + u, 0.53, z, 0.11, 0.57, 0.81)
  for (let i = -1; i <= 1; i++) box(p, 0xb96f3b, x, 0.87, z + i * 0.26, 2.34, 0.11, 0.22)
  box(p, 0xbb7841, x, 1.18, z + 0.4, 2.34, 0.5, 0.1)
}
function office(
  p: T.Group,
  x: number,
  z: number,
  w: number,
  d: number,
  n: number,
  wall: number,
  trim: number,
) {
  const g = group(p, x, 0.2, z)
  const h = n * 3.6 + 0.18
  box(g, wall, 0, h / 2, 0, w, h, d)
  for (let k = 0; k < n; k++) {
    const y = k * 3.6 + 1.76
    for (const s of [-1, 1]) {
      box(g, glass, (s * w) / 2, y, 0, 0.08, 2.25, d - 0.8)
      box(g, glass, 0, y, (s * d) / 2, w - 0.8, 2.25, 0.08)
      for (let i = -w / 2 + 1; i < w / 2 - 0.5; i += 1.64)
        box(g, cream, i, y, s * (d / 2 + 0.05), 0.135, 2.28, 0.15)
      for (let i = -d / 2 + 1; i < d / 2 - 0.5; i += 1.64)
        box(g, cream, s * (w / 2 + 0.05), y, i, 0.15, 2.28, 0.135)
    }
    box(g, trim, 0, y + 1.28, 0, w + 0.36, 0.29, d + 0.36)
    box(g, cream, 0, y + 1.63, 0, w + 0.44, 0.39, d + 0.44)
  }
  box(g, 0xbac1be, 0, h, 0, w, 0.2, d)
  for (const s of [-1, 1]) {
    box(g, wall, 0, h + 0.16, (s * d) / 2, w + 0.3, 0.49, 0.21)
    box(g, wall, (s * w) / 2, h + 0.16, 0, 0.21, 0.49, d)
  }
  for (let i = 0; i < 2; i++) {
    box(g, cream, 1 + i * 2, h + 0.55, 0, 1.8, 1.08, 2.4)
    cyl(g, steel, 1 + i * 2, h + 1.12, 0, 0.7, 0.1)
    cyl(g, 0x798688, 1 + i * 2, h + 1.18, 0, 0.25, 0.1)
  }
  box(g, wall, -w * 0.29, h + 0.77, -d * 0.2, 2.9, 1.6, 3.8)
  box(g, trim, -w * 0.29, h + 1.63, -d * 0.2, 3.1, 0.19, 4)
}
function station(p: T.Group, root: T.Scene) {
  const x = -13,
    z = -13.4
  const g = group(p, x, 0.21, z)
  box(g, 0xeef0e5, 0, 1.64, 0, 6.8, 3.28, 5.6, 0.12)
  box(g, 0x1e537e, 0, 0.61, 0, 6.96, 1.22, 5.7)
  box(g, glass, 0, 2.05, 0, 6.9, 1.52, 5.69)
  for (let i = -3; i <= 3; i += 1.5) box(g, cream, i, 2, 2.85, 0.17, 1.67, 0.14)
  for (let i = -2.6; i <= 2.7; i += 1.3) box(g, cream, 3.45, 2, i, 0.14, 1.67, 0.16)
  box(g, 0xf9f6ec, 0, 3.25, 0, 7.4, 0.75, 6.22)
  box(g, 0x215987, 0, 3.74, 0, 7.7, 0.35, 6.55)
  for (let i = -3.6; i < 3.7; i += 0.45) box(g, 0x3772a4, i, 3.95, 0, 0.06, 0.1, 6.51)
  for (let i = -1; i < 2; i++) box(g, i === 0 ? cream : red, i * 0.4, 4.25, 0, 0.4, 0.4, 0.32)
  cyl(g, steel, -2.7, 5.19, 1.6, 0.066, 2.65)
  ball(g, red, -2.7, 6.54, 1.6, 0.15)
  const roof = label(root, 'POLICE', x, 4.26, z + 1.54, 5.3, 1.29, 0, '#15487a')
  roof.rotation.x = -pi / 2
  label(root, 'POLICE', x, 3.45, z + 3.19, 5.28, 0.81)
  label(root, 'POLICE', x + 3.72, 3.45, z, 4.6, 0.82, pi / 2)
}
export function city(root: T.Scene) {
  const staticParts = group(root)
  const lamps: T.Mesh[][] = []
  for (let k = 0; k < 4; k++) {
    const g = group(staticParts, 0, 0, 0, (-k * pi) / 2)
    // One city block per corner, with raised walks, gutters and planted lawns.
    box(g, 0xcfcbbc, 34, 0.08, 34, 54.4, 0.23, 54.4, 0.11)
    box(g, 0xa4be60, 35, 0.2, 35, 50, 0.18, 50)
    for (let j = 0; j < 40; j++) {
      const u = 7.35 + 1.1 * j
      for (const flip of [0, 1]) {
        const side = group(g, flip ? u : 6.92, 0.19, flip ? 6.92 : u, flip ? pi / 2 : 0)
        box(side, j % 2 ? 0xf8f4e6 : 0x4a5860, 0, 0, 0, 0.27, 0.19, 1.1)
        box(side, 0xadafa6, 1.61, 0.009, 0, 2.89, 0.01, 0.025)
      }
    }
    for (let j = 0; j < 7; j++) {
      const u = 12.3 + j * 5.8
      tree(g, 8.64, u, 0.73 + (j % 3) * 0.09, k + j)
      if (j > 0 || k !== 2) tree(g, u + 1.26, 8.49, 0.68 + (j % 3) * 0.125, k + 1 + j)
      if (j % 2 === 0) {
        for (const s of [-1, 1]) box(g, 0x588743, 10.23, 0.61, u + s * 1.32, 0.81, 0.76, 2.6, 0.2)
      }
    }
    for (const u of [16, 30, 43]) {
      cyl(g, steel, 7.28, 2.8, u, 0.087, 5.44)
      cyl(g, steel, 7.28, 0.68, u, 0.19, 1)
      pipe(g, steel, [7.28, 5.5, u], [5.85, 5.91, u], 0.085)
      box(g, steel, 5.69, 5.91, u, 0.98, 0.15, 0.4)
      box(g, 0xffefc3, 5.68, 5.8, u, 0.89, 0.092, 0.34)
    }
    // Familiar three-aspect traffic lanterns with independent luminous lenses.
    const x = 7.32,
      z = 9.73
    cyl(g, steel, x, 1.94, z, 0.133, 3.88)
    for (let i = 0; i < 5; i++)
      cyl(g, i % 2 ? 0x333c41 : 0xffb52b, x, 0.55 + i * 0.36, z, 0.17, 0.36)
    const post = group(g, x, 3.77, z, pi / 4)
    box(post, 0x1f292e, 0, 0, 0, 0.95, 2.59, 0.58, 0.13)
    const lenses = []
    for (let j = 0; j < 3; j++) {
      const y = 4.54 - j * 0.77
      const lens = new T.Mesh(new T.SphereGeometry(0.33, 10, 7), new T.MeshBasicMaterial())
      const orient = group(root, 0, 0, 0, (-k * pi) / 2)
      orient.add(lens)
      lens.position.set(x + 0.29, y, z + 0.29)
      lenses.push(lens)
      cyl(post, 0x41494a, 0, y - 3.77, 0, 0.36, 0.66).rotation.x = pi / 2
    }
    lamps[(k + 2) % 4] = lenses
    for (let i = 0; i < 4; i++) {
      cyl(g, 0xeea72a, 10 + i * 0.72, 0.64, 7.44, 0.116, 0.89)
      cyl(g, 0xfaf0db, 10 + i * 0.72, 0.87, 7.44, 0.12, 0.13)
    }
    if (k === 1 || k === 3) {
      office(g, 18, 16, 13, 10, k === 1 ? 2 : 1, 0xffefd3, k === 1 ? 0xea714a : 0x1c8786)
      office(g, 17, 28, 12, 11, 2, 0xffe1a2, 0xbd6e47)
      office(g, 32, 18, 12, 13, 3, 0xe7e2d5, 0x3d7e96)
      for (let i = 0; i < 7; i++)
        box(
          g,
          i % 2 ? cream : k === 1 ? 0xda5940 : 0x278785,
          10.8,
          3.12,
          12.25 + i,
          1.86,
          0.18,
          1,
        ).rotation.z = 0.25
    } else {
      office(g, 29, 17, 12, 13, 2, 0xf8e2c1, 0xcc7550)
      office(g, 17, 30, 13, 12, 3, 0xdbdfce, 0x619caf)
      if (k === 0) {
        box(g, 0xe9d6af, 15, 0.31, 15, 2.6, 0.12, 14)
        box(g, 0xe9d6af, 15, 0.31, 15, 14, 0.12, 2.6)
        cyl(g, 0xdedace, 15, 0.58, 15, 3.37, 0.67, 24)
        cyl(g, 0x55bfd6, 15, 0.94, 15, 3.05, 0.13, 24)
        cyl(g, cream, 15, 1.26, 15, 0.45, 0.74)
        cyl(g, cream, 15, 1.69, 15, 1.38, 0.19, 16)
        cyl(g, 0x6fd2dc, 15, 1.83, 15, 1.17, 0.13)
        ball(g, 0xe9fdff, 15, 2.19, 15, 0.35)
        bench(g, 11, 13.1)
        bench(g, 19, 17.1)
        tree(g, 11.4, 11, 0.8, 2)
      } else {
        bench(g, 19, 11)
        tree(g, 19, 14, 1.2, 1)
        for (let j = 0; j < 4; j++) box(g, 0xe1dcca, 14 + j * 2, 0.32, 18.5, 1.87, 0.15, 2.5)
      }
      for (let i = 0; i < 4; i++) tree(g, 12 + i * 3.4, 20.9, 1.14, i + k)
      tree(g, 19.85, 11, 1.1, 1)
    }
  }
  station(staticParts, root)
  bake(staticParts).userData.fixed = true
  return (signals: Signal[]) =>
    lamps.forEach((set, i) =>
      set.forEach((m, j) => {
        const on = signals[i] === ['red', 'amber', 'green'][j]
        ;(m.material as T.MeshBasicMaterial).color.setHex(
          on ? [0xff3326, 0xffbd26, 0x16ff87][j] : 0x202831,
        )
      }),
    )
}
export function vehicle(c: Car) {
  const body = new T.Group(),
    g = group(body)
  const car = c.model < 4,
    bus = c.model === 2,
    small = c.model === 3,
    fire = c.model === 5
  const w = small ? 1.68 : bus || !car ? 2.2 : 1.92
  const d = c.len,
    col = fire ? 0xdf3027 : car ? c.color : 0xfffff4
  const shell = small ? 0xf7c546 : col
  box(g, dark, 0, 0.45, 0, w, 0.31, d - 0.16, 0.1)
  box(g, col, 0, 0.81, 0, w, 0.85, d, 0.17)
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const z = b * d * 0.312
      cyl(g, 0x192433, w * 0.475 * a, 0.43, z, 0.41, 0.24).rotation.z = pi / 2
      cyl(g, 0x94a2a9, w * 0.54 * a, 0.43, z, 0.205, 0.05).rotation.z = pi / 2
      box(g, b === 1 ? 0xfff5c5 : 0xe8321f, w * 0.31 * a, 0.86, b * d * 0.5, w * 0.226, 0.25, 0.09)
    }
  if (car && !bus) {
    box(g, 0x2d4759, 0, 1.345, -0.16, w * 0.91, 0.84, d * 0.685, 0.17)
    box(g, shell, 0, 1.786, -0.23, w * 0.81, 0.17, d * 0.527, 0.085)
    for (const a of [-1, 1]) {
      box(g, shell, a * w * 0.45, 1.44, -0.22, 0.064, 0.64, 0.113)
      box(g, col, a * w * 0.43, 1.41, 0.965, 0.113, 0.67, 0.122).rotation.x = -0.3
      box(g, col, a * w * 0.43, 1.41, -1.32, 0.116, 0.64, 0.124).rotation.x = 0.32
      box(g, col, a * w * 0.526, 1.17, 0.84, 0.237, 0.146, 0.23)
    }
    box(g, 0x364351, 0, 0.76, d / 2, 0.55, 0.26, 0.08)
  } else {
    box(g, col, 0, 1.47, 0, w, 1.57, d - 0.21, 0.12)
    box(g, 0x294356, 0, 1.67, d * 0.5 - 0.85, w + 0.04, 0.88, 1.62, 0.08)
    box(g, col, 0, 2.17, d * 0.5 - 0.86, w, 0.21, 1.65, 0.077)
    const size = d - 1.87
    if (fire) {
      for (const a of [-1, 1]) {
        box(g, 0xaebbc1, a * 1.09, 1.48, -0.86, 0.07, 0.93, size - 0.44)
        for (let i = 0; i < 4; i++)
          box(g, 0x748995, a * 1.131, 1.14 + i * 0.2, -0.86, 0.03, 0.043, size - 0.45)
        box(g, cream, a * 1.101, 0.95, 0, 0.035, 0.13, d - 0.25)
        box(g, 0xe8e7de, a * 0.49, 2.47, -0.59, 0.11, 0.16, d - 0.88)
      }
      for (let i = 0; i < 12; i++)
        box(g, 0xeae7d9, 0, 2.48, -d / 2 + 0.45 + i * 0.42, 1, 0.107, 0.115)
      cyl(g, steel, 0, 2.33, -1.61, 0.82, 0.15)
    } else {
      box(g, bus ? 0xe6e9da : col, 0, 1.95, -0.91, w + 0.06, 1.32, size, 0.09)
      if (!car) {
        box(g, red, 0, 0.96, 0, w + 0.11, 0.22, d - 0.09)
        box(g, red, 0, 2.625, -0.91, 1.46, 0.06, 0.42)
        box(g, red, 0, 2.63, -0.91, 0.42, 0.068, 1.62)
        for (const a of [-1, 1]) {
          box(g, red, a * 1.145, 1.95, -0.91, 0.049, 0.28, 1.18)
          box(g, red, a * 1.145, 1.95, -0.91, 0.045, 1.03, 0.28)
        }
      }
    }
    box(g, steel, 0, 0.7, d / 2, 0.99, 0.34, 0.1)
  }
  bake(g)
  contact(body, 0, 0, w * 1.8, d * 1.44)
  if (!car)
    for (const a of [-1, 1]) {
      const m = new T.Mesh(
        new T.BoxGeometry(0.72, 0.26, 0.4),
        new T.MeshBasicMaterial({ color: a === 1 ? 0xff2424 : 0x428dff }),
      )
      m.position.set(a * 0.39, 2.46, d / 2 - 0.49)
      body.add(m)
      m.name = a === 1 ? 'red' : 'blue'
    }
  return body
}
