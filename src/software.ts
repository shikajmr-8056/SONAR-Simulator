import * as T from 'three'

// Orthographic CPU rasterizer for WebGL-disabled browsers. The same scene,
// cameras, materials, labels and meshes are used in both render paths.
type Pixels = { w: number; h: number; data: Uint8ClampedArray }
type DrawMesh = T.Mesh<T.BufferGeometry, T.MeshLambertMaterial | T.MeshBasicMaterial>
const srgb = new Uint8ClampedArray(4097)
for (let i = 0; i <= 4096; i++)
  srgb[i] =
    255 * (i / 4096 <= 0.0031308 ? (12.92 * i) / 4096 : 1.055 * (i / 4096) ** (1 / 2.4) - 0.055)
function channel(f: number) {
  return srgb[Math.max(0, Math.min(4096, (f * 4096) | 0))]
}
const sun = new T.Vector3(-32, 60, 26).normalize(),
  rim = new T.Vector3(34, 22, -12).normalize()
const projection = new T.Matrix4(),
  matrix = new T.Matrix4(),
  nm = new T.Matrix3()
const flatten = new T.Matrix4().set(1, 32 / 60, 0, 0, 0, 0, 0, 0.36, 0, -26 / 60, 1, 0, 0, 0, 0, 1)
const normal = new T.Vector3()
export class SoftwareRenderer {
  ctx: CanvasRenderingContext2D
  dpr = 1
  shadowMap = { enabled: true, type: 0 }
  frame!: ImageData
  cache!: Uint8ClampedArray
  depth!: Float32Array
  cacheDepth!: Float32Array
  shadows!: Uint8Array
  last = ''
  textures = new WeakMap<T.Texture, Pixels>()
  constructor(public domElement: HTMLCanvasElement) {
    this.ctx = domElement.getContext('2d', { alpha: false })!
  }
  setPixelRatio(dpr: number) {
    this.dpr = dpr
  }
  setSize(width: number, _h: number, _style: boolean) {
    const size = Math.floor(this.dpr * width)
    this.domElement.width = this.domElement.height = size
    this.frame = this.ctx.createImageData(size, size)
    this.cache = new Uint8ClampedArray(size * size * 4)
    this.depth = new Float32Array(size * size)
    this.cacheDepth = new Float32Array(size * size)
    this.shadows = new Uint8Array(size * size)
    this.last = ''
  }
  dispose() {
    this.textures = new WeakMap()
  }
  render(scene: T.Scene, camera: T.OrthographicCamera) {
    if (!this.frame) return
    scene.updateMatrixWorld()
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    const key = projection.elements.map((n) => n.toFixed(5)).join('/') + this.shadowMap.enabled
    const dirty = key !== this.last
    const fixed: DrawMesh[] = [],
      moving: DrawMesh[] = [],
      alpha: DrawMesh[] = []
    scene.traverseVisible((obj) => {
      if (!(obj instanceof T.Mesh)) return
      if (obj.userData.fixed) {
        if (dirty) fixed.push(obj)
      } else if (obj.material.transparent) alpha.push(obj)
      else moving.push(obj)
    })
    if (dirty) {
      this.frame.data.fill(255)
      this.depth.fill(Infinity)
      for (const m of fixed) this.draw(m, false)
      this.shade(fixed)
      this.cache.set(this.frame.data)
      this.cacheDepth.set(this.depth)
      this.last = key
    } else {
      this.frame.data.set(this.cache)
      this.depth.set(this.cacheDepth)
    }
    this.shade(moving)
    for (const m of moving) this.draw(m, false)
    alpha.sort((a, b) => a.renderOrder - b.renderOrder)
    for (const m of alpha) this.draw(m, false)
    this.ctx.putImageData(this.frame, 0, 0)
  }
  shade(meshes: DrawMesh[]) {
    if (!this.shadowMap.enabled) return
    this.shadows.fill(0)
    for (const m of meshes) if (m.castShadow) this.draw(m, true)
    const data = this.frame.data
    for (let i = 0; i < this.shadows.length; i++)
      if (this.shadows[i]) {
        data[i * 4] *= 0.64
        data[i * 4 + 1] *= 0.69
        data[i * 4 + 2] *= 0.765
      }
  }
  draw(mesh: DrawMesh, shadow: boolean) {
    const g = mesh.geometry,
      mat = mesh.material
    const pos = g.attributes.position.array,
      ind = g.index?.array,
      col = g.attributes.color?.array,
      uv = g.attributes.uv?.array
    const normals = g.attributes.normal.array
    const n = ind ? ind.length : pos.length / 3
    const size = this.frame.width,
      half = size / 2
    const pixels = this.frame.data,
      depth = this.depth
    if (shadow) matrix.multiplyMatrices(flatten, mesh.matrixWorld).premultiply(projection)
    else matrix.multiplyMatrices(projection, mesh.matrixWorld)
    nm.getNormalMatrix(mesh.matrixWorld)
    const e = matrix.elements
    const ax = e[0] * half,
      bx = e[4] * half,
      cx = e[8] * half,
      dx = half * (1 + e[12])
    const ay = -e[1] * half,
      by = -e[5] * half,
      cy = -e[9] * half,
      dy = half * (1 - e[13])
    const az = e[2],
      bz = e[6],
      cz = e[10],
      dz = e[14]
    const lit = mat instanceof T.MeshLambertMaterial,
      opaque = !mat.transparent
    let tex: Pixels | undefined
    if (mat.map && !shadow) {
      tex = this.textures.get(mat.map)
      if (!tex) {
        const canvas = mat.map.image as HTMLCanvasElement
        const { width: w, height: h } = canvas
        tex = { w, h, data: canvas.getContext('2d')!.getImageData(0, 0, w, h).data }
        this.textures.set(mat.map, tex)
      }
    }
    for (let k = 0; k < n; k += 3) {
      const a = (ind ? ind[k] : k) * 3,
        b = (ind ? ind[k + 1] : k + 1) * 3,
        c = (ind ? ind[k + 2] : k + 2) * 3
      const x1 = ax * pos[a] + bx * pos[a + 1] + cx * pos[a + 2] + dx,
        y1 = ay * pos[a] + by * pos[a + 1] + cy * pos[a + 2] + dy
      const x2 = ax * pos[b] + bx * pos[b + 1] + cx * pos[b + 2] + dx,
        y2 = ay * pos[b] + by * pos[b + 1] + cy * pos[b + 2] + dy
      const x3 = ax * pos[c] + bx * pos[c + 1] + cx * pos[c + 2] + dx,
        y3 = ay * pos[c] + by * pos[c + 1] + cy * pos[c + 2] + dy
      const det = (x2 - x1) * (y3 - y1) - (x3 - x1) * (y2 - y1)
      if ((det >= 0 && mat.side !== T.DoubleSide) || Math.abs(det) < 0.015) continue
      const x0 = Math.max(0, Math.ceil(Math.min(x1, x2, x3))),
        xe = Math.min(size - 1, Math.floor(Math.max(x1, x2, x3)))
      if (xe < x0) continue
      const y0 = Math.max(0, Math.ceil(Math.min(y1, y2, y3))),
        ye = Math.min(size - 1, Math.floor(Math.max(y1, y2, y3)))
      if (ye < y0) continue
      const z1 = az * pos[a] + bz * pos[a + 1] + cz * pos[a + 2] + dz
      const z2 = az * pos[b] + bz * pos[b + 1] + cz * pos[b + 2] + dz - z1
      const z3 = az * pos[c] + bz * pos[c + 1] + cz * pos[c + 2] + dz - z1
      const ux = (y3 - y1) / det,
        uy = (x1 - x3) / det,
        vx = (y1 - y2) / det,
        vy = (x2 - x1) / det
      let R = 0,
        G = 0,
        B = 0
      if (!shadow) {
        let r = 1,
          g = 1,
          bv = 1
        if (lit) {
          normal.fromArray(normals, a).applyNormalMatrix(nm)
          const f = Math.max(0, normal.dot(sun)),
            side = Math.max(0, normal.dot(rim))
          r = 0.43 + 0.148 * normal.y + 0.68 * f + 0.13 * side
          g = 0.438 + 0.125 * normal.y + 0.594 * f + 0.139 * side
          bv = 0.482 + 0.094 * normal.y + 0.453 * f + 0.15 * side
        }
        R = channel(r * (col ? col[a] : mat.color.r))
        G = channel(g * (col ? col[a + 1] : mat.color.g))
        B = channel(bv * (col ? col[a + 2] : mat.color.b))
      }
      const a2 = (a / 3) * 2,
        b2 = (b / 3) * 2,
        c2 = (c / 3) * 2
      for (let y = y0; y <= ye; y++) {
        let u = ux * (x0 - x1) + uy * (y - y1),
          v = vx * (x0 - x1) + vy * (y - y1)
        let j = y * size + x0
        for (let x = x0; x <= xe; x++, j++, u += ux, v += vx) {
          if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue
          const z = z1 + u * z2 + v * z3
          if (mat.depthTest && z > depth[j] + 1e-7) continue
          if (shadow) {
            this.shadows[j] = 1
            continue
          }
          if (opaque) depth[j] = z
          let r = R,
            g = G,
            bb = B,
            alpha = mat.opacity
          if (tex && uv) {
            const w = 1 - u - v
            const tx = Math.min(tex.w - 1, tex.w * (w * uv[a2] + u * uv[b2] + v * uv[c2])) | 0
            const ty =
              Math.min(tex.h - 1, tex.h * (1 - w * uv[a2 + 1] - u * uv[b2 + 1] - v * uv[c2 + 1])) |
              0
            const offset = (ty * tex.w + tx) * 4
            r = (tex.data[offset] * R) / 255
            g = (tex.data[offset + 1] * G) / 255
            bb = (tex.data[offset + 2] * B) / 255
            alpha *= tex.data[offset + 3] / 255
          }
          const idx = j * 4
          if (opaque) {
            pixels[idx] = r
            pixels[idx + 1] = g
            pixels[idx + 2] = bb
          } else {
            pixels[idx] += alpha * (r - pixels[idx])
            pixels[idx + 1] += alpha * (g - pixels[idx + 1])
            pixels[idx + 2] += alpha * (bb - pixels[idx + 2])
          }
        }
      }
    }
  }
}
