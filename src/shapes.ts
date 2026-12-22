import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export const pi = Math.PI
type Parent = T.Object3D
const white = 0xffffff
export function group(parent: Parent, x = 0, y = 0, z = 0, yaw = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  g.rotation.y = yaw
  return g
}
function part(p: Parent, geo: T.BufferGeometry, color: number, x: number, y: number, z: number) {
  const mat = new T.MeshLambertMaterial({ color })
  const m = new T.Mesh(geo, mat)
  m.position.set(x, y, z)
  p.add(m)
  m.castShadow = m.receiveShadow = true
  return m
}
export function box(
  p: Parent,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0,
) {
  return part(p, r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), c, x, y, z)
}
export function cyl(
  p: Parent,
  c: number,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  n = 12,
  top = r,
) {
  return part(p, new T.CylinderGeometry(top, r, h, n), c, x, y, z)
}
export function ball(p: Parent, c: number, x: number, y: number, z: number, r: number, s = 0) {
  return part(p, new T.DodecahedronGeometry(r, s), c, x, y, z)
}
export function pipe(p: Parent, c: number, a: number[], b: number[], r: number, n = 8) {
  const A = new T.Vector3(...a),
    B = new T.Vector3(...b)
  const M = A.clone().lerp(B, 0.5)
  const m = cyl(p, c, M.x, M.y, M.z, r, A.distanceTo(B), n)
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize())
  return m
}
// Batch the static parts of each model. Keep movable subassemblies separate.
export function bake(root: T.Group) {
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert()
  const geos: T.BufferGeometry[] = []
  root.traverse((m) => {
    if (!(m instanceof T.Mesh)) return
    const geo: T.BufferGeometry = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld))
    geo.deleteAttribute('uv')
    const attr = geo.getAttribute('position')
    const rgb = new Float32Array(attr.count * 3)
    const c = m.material.color
    for (let i = 0; i < attr.count; i++) c.toArray(rgb, i * 3)
    geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
    geos.push(geo)
    if (geo !== m.geometry) m.geometry.dispose()
    m.material.dispose()
  })
  const merged = mergeGeometries(geos)
  for (const g of geos) g.dispose()
  root.clear()
  const mesh = new T.Mesh(merged, new T.MeshLambertMaterial({ vertexColors: true }))
  root.add(mesh)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
export function texture(w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
export function label(
  root: Parent,
  text: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  yaw = 0,
  bg = '#19477d',
  fg = '#ffffff',
) {
  const map = texture(512, 128, (ctx) => {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 512, 128)
    ctx.font = 'bold 96px sans-serif'
    ctx.fillStyle = fg
    ctx.textAlign = 'center'
    ctx.fillText(text, 256, 98, 470)
  })
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }))
  root.add(m)
  m.position.set(x, y, z)
  m.rotation.y = yaw
  return m
}
export function contact(p: Parent, x: number, z: number, w: number, d: number, y = 0.035) {
  const map = texture(64, 64, (ctx) => {
    const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 32)
    grad.addColorStop(0, 'rgba(15,20,32,.68)')
    grad.addColorStop(0.55, 'rgba(20,25,40,.38)')
    grad.addColorStop(1, 'rgba(0,0,20,0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 64, 64)
  })
  const m = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  p.add(m)
  m.position.set(x, y, z)
  m.rotation.x = -pi / 2
  return m
}
export function prototype(p: Parent) {
  const g = group(p)
  cyl(g, 0x394958, 0, 0.16, 0, 0.56, 0.3)
  cyl(g, 0xe7e7d9, 0, 1.32, 0, 0.145, 2.45)
  cyl(g, 0x3c515e, 0, 2.55, 0, 0.48, 0.32)
  box(g, 0x233a4b, 0, 2.84, 0, 1.4, 0.3, 1.5, 0.08)
  box(g, 0xdef1ed, 0, 3, 0, 0.88, 0.1, 0.98, 0.04)
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      cyl(g, 0x0f2737, 0.56 * i, 3.1, 0.63 * j, 0.17, 0.32)
      cyl(g, 0x54fff0, 0.56 * i, 3.265, 0.63 * j, 0.115, 0.03)
    }
  bake(g)
  const dot = new T.Mesh(new T.SphereGeometry(0.22), new T.MeshBasicMaterial({ color: 0x29ffcc }))
  g.add(dot)
  dot.position.y = 3.15
  return g
}
export function line(p: Parent, pts: T.Vector3[], color = white) {
  const l = new T.Line(
    new T.BufferGeometry().setFromPoints(pts),
    new T.LineBasicMaterial({ color, transparent: true, opacity: 0.85 }),
  )
  p.add(l)
  return l
}
