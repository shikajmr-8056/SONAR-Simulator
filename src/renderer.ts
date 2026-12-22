import * as T from 'three'
import { SoftwareRenderer } from './software'
import { city, vehicle } from './city'
import { factory } from './factory'
import { floor } from './ground'
import { pi, prototype, group } from './shapes'
import { Lab, machines, local, roads, validSensor, type Car } from './simulation'
import { rad, clamp, distance, type Point } from './acoustics'

function release(p: T.Object3D) {
  p.traverse((m) => {
    if (m instanceof T.Mesh || m instanceof T.Line) {
      m.geometry.dispose()
      const materials = Array.isArray(m.material) ? m.material : [m.material]
      for (const a of materials) {
        a.map?.dispose()
        a.dispose()
      }
    }
  })
  p.removeFromParent()
}
function ring(p: T.Object3D, color: number, r: number, width: number, opacity: number) {
  const m = new T.Mesh(
    new T.RingGeometry(r - width, r, 72),
    new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  p.add(m)
  m.rotation.x = -pi / 2
  return m
}
const mint = 0x24ffdb
const red = 0xff493e
const canvasPoint = new T.Vector3()
const ground = new T.Plane(new T.Vector3(0, 1, 0), 0)
const ray = new T.Raycaster()
const initialYaw = 0.618,
  initialLift = 0.86
type Target = Point & { zoom: number; yaw: number; lift: number }
const home = (): Target => ({ x: 0, z: 0, zoom: 1, yaw: initialYaw, lift: initialLift })
export class World {
  renderer: T.WebGLRenderer | SoftwareRenderer
  scene = new T.Scene()
  camera = new T.OrthographicCamera(-27, 27, 27, -27, 0.1, 240)
  cameraState = home()
  target = home()
  lab: Lab
  lights?: ReturnType<typeof city>
  plant?: ReturnType<typeof factory>
  mic = prototype(this.scene)
  fleet = new Map<number, T.Group>()
  marker = ring(this.scene, mint, 1.75, 0.13, 0.9)
  highlight = ring(this.scene, mint, 4.53, 0.13, 0.96)
  range = ring(this.scene, mint, 7, 0.06, 0.7)
  waves = [0, 1, 2, 3].map(() => ring(this.scene, mint, 1, 0.035, 0.65))
  beam = new T.Mesh(
    new T.CylinderGeometry(0.075, 0.075, 1, 8),
    new T.MeshBasicMaterial({ color: mint, transparent: true, opacity: 0.88, depthTest: false }),
  )
  path = new T.Mesh(
    new T.PlaneGeometry(3.12, 52),
    new T.MeshBasicMaterial({ color: mint, transparent: true, opacity: 0.33, depthWrite: false }),
  )
  guide = new T.Mesh(
    new T.PlaneGeometry(3, 5.87),
    new T.MeshBasicMaterial({ color: mint, transparent: true, opacity: 0.6 }),
  )
  strips = [0, 1, 2, 3].map((i) => {
    const p = local(i, 3.23, -26)
    const m = new T.Mesh(
      new T.PlaneGeometry(6.28, 30),
      new T.MeshBasicMaterial({ color: mint, transparent: true, opacity: 0.31 }),
    )
    m.rotation.order = 'YXZ'
    m.position.set(p.x, 0.06, p.z)
    m.rotation.set(-pi / 2, (-i * pi) / 2, 0)
    this.scene.add(m)
    return m
  })
  pinLayer: HTMLDivElement
  labels: HTMLButtonElement[] = []
  onAction: () => void
  pointer = { x: 0, y: 0, drag: false, mouse: false }
  follow = false
  vision = false
  showLabels = true
  dpr = 1
  quality = 1
  lastTime = 0
  hint = ''
  lastLab?: Lab
  constructor(canvas: HTMLCanvasElement, overlay: HTMLDivElement, lab: Lab, action: () => void) {
    const context = canvas.getContext('webgl2', { antialias: true, alpha: false })
    this.renderer = context
      ? new T.WebGLRenderer({ canvas, context, antialias: true })
      : new SoftwareRenderer(canvas)
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = T.PCFSoftShadowMap
    this.pinLayer = overlay
    this.lab = lab
    this.onAction = action
    this.scene.background = new T.Color(0x8795a2)
    const hemi = new T.HemisphereLight(0xfffaff, 0xc0c2cc, 1.81)
    const sun = new T.DirectionalLight(0xfff1d9, 2.03)
    sun.position.set(-32, 60, 26)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, {
      left: -43,
      right: 43,
      top: 43,
      bottom: -43,
      near: 1,
      far: 152,
    })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.normalBias = 0.026
    sun.shadow.bias = -0.00023
    const rim = new T.DirectionalLight(0xe9f6ff, 0.46)
    rim.position.set(34, 22, -12)
    this.scene.add(sun, hemi, rim, this.beam, this.path, this.guide)
    floor(this.scene, lab.industrial)
    if (lab.industrial) this.plant = factory(this.scene)
    else this.lights = city(this.scene)
    this.scene.traverse((o) => {
      if (o instanceof T.Mesh && o.material.map && !o.material.transparent) o.userData.fixed = true
    })
    this.path.rotation.order = 'YXZ'
    this.path.rotation.x = -pi / 2
    this.guide.rotation.order = 'YXZ'
    this.guide.rotation.x = -pi / 2
    this.guide.visible = false
    this.beam.renderOrder = 4
    const items = lab.industrial ? machines.map((m) => m.id) : roads.map((r) => r[0])
    for (let i = 0; i <= items.length; i++) {
      const b = document.createElement('button')
      b.className = 'map-pin'
      this.labels.push(b)
      overlay.appendChild(b)
      b.textContent = items[i] || 'SONAR'
      b.setAttribute(
        'aria-label',
        items[i]
          ? lab.industrial
            ? 'Select ' + items[i]
            : 'Approach ' + roads[i]
          : 'Focus sensor',
      )
      b.onclick = () => {
        const l = this.lab
        if (i === items.length) this.focus(l.sensor)
        else if (l.industrial) {
          l.selected = i
          l.moving = false
        } else if (l.placing && !l.demo) l.dispatch(l.placing, i)
        else this.focus(local(i, 0, -14))
        this.onAction()
      }
    }
    canvas.onpointerdown = this.down
    canvas.onpointermove = this.move
    canvas.onpointerup = this.up
    canvas.onpointercancel = () => (this.pointer.mouse = false)
    canvas.onpointerleave = () => (this.guide.visible = false)
    canvas.onwheel = (e) => {
      e.preventDefault()
      this.zoom(e.deltaY < 0 ? 1.09 : 1 / 1.09)
    }
    canvas.oncontextmenu = (e) => e.preventDefault()
  }
  zoom(factor: number) {
    this.target.zoom = clamp(this.target.zoom * factor, 0.77, 2.65)
  }
  focus(p: Point) {
    this.follow = false
    Object.assign(this.target, { x: p.x, z: p.z, zoom: 1.74 })
  }
  reset() {
    this.target = home()
    this.follow = false
  }
  top() {
    this.reset()
    this.target.lift = pi / 2 - 0.001
    this.target.yaw = 0
    this.target.zoom = 0.94
  }
  down = (e: PointerEvent) => {
    this.renderer.domElement.setPointerCapture(e.pointerId)
    this.pointer = { x: e.clientX, y: e.clientY, drag: false, mouse: true }
  }
  pick(e: PointerEvent) {
    const r = this.renderer.domElement.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        1 - ((e.clientY - r.top) / r.height) * 2,
      ),
      this.camera,
    )
    const pt = ray.ray.intersectPlane(ground, new T.Vector3())!
    const pos = { x: pt.x, z: pt.z }
    const index = [0, 1, 2, 3].find((i) => {
      const { x, z } = local((4 - i) % 4, pt.x, pt.z)
      return x > 0 && x < 6.6 && z < -10 && z >= -43
    })
    const { x, z } = local((4 - (index ?? 0)) % 4, pt.x, pt.z)
    const lane = x > 3.2 ? 1 : 0
    return { pos, index, lane, s: z }
  }
  move = (e: PointerEvent) => {
    const p = this.pointer
    if (p.mouse) {
      const dx = e.clientX - p.x,
        dy = e.clientY - p.y
      if (!p.drag && Math.hypot(dx, dy) < 5) return
      p.drag = true
      p.x = e.clientX
      p.y = e.clientY
      if (e.shiftKey || e.buttons === 2) {
        this.follow = false
        this.target.x = clamp(
          this.target.x - (dx * Math.cos(this.target.yaw) + dy * Math.sin(this.target.yaw)) * 0.06,
          -22,
          22,
        )
        this.target.z = clamp(
          this.target.z + (dx * Math.sin(this.target.yaw) - dy * Math.cos(this.target.yaw)) * 0.06,
          -22,
          22,
        )
      } else {
        this.target.yaw -= dx * 0.008
        this.target.lift = clamp(this.target.lift + dy * 0.006, 0.46, pi / 2 - 0.001)
      }
    } else if (this.lab.moving || this.lab.placing) {
      const { pos, index, lane, s } = this.pick(e)
      const factory = this.lab.moving
      const pt = factory ? pos : local(index ?? 0, 1.62 + lane * 3.2, s)
      this.guide.visible = factory || index !== undefined
      this.guide.material.color.setHex(!factory || validSensor(pos) ? mint : red)
      this.guide.scale.set(factory ? 0.64 : 1, factory ? 0.33 : 1, 1)
      this.guide.rotation.y = factory ? 0 : (-(index ?? 0) * pi) / 2
      this.guide.position.set(pt.x, 0.22, pt.z)
    }
  }
  up = (e: PointerEvent) => {
    const p = this.pointer
    if (!p.mouse) return
    p.mouse = false
    if (p.drag) return
    const l = this.lab
    const { pos, index, lane, s } = this.pick(e)
    if (l.moving) {
      this.hint = l.move(pos) ? '' : 'Choose a clear spot between machines'
    } else if (l.placing && !l.demo) {
      if (index !== undefined) {
        l.dispatch(l.placing, index, s, lane)
        this.hint = ''
      } else this.hint = 'Click a highlighted lane or a direction pin'
    } else if (this.plant) {
      const n = this.plant.units.findIndex((u) =>
        ray
          .intersectObject(u.g, true)
          .some((hit) => hit.object instanceof T.Mesh && !hit.object.material.transparent),
      )
      if (n !== -1) l.selected = n
    } else if (distance(pos, l.sensor) < 2.1) this.focus(l.sensor)
    this.onAction()
  }
  label(i: number, p: Point, y: number, cls: string, show: boolean) {
    const v = canvasPoint.set(p.x, y, p.z).project(this.camera)
    const el = this.labels[i],
      inFrame = Math.abs(v.x) < 0.91 && Math.abs(v.y) < 0.9
    el.hidden = !show || !inFrame
    if (!el.hidden) {
      el.style.left = (v.x + 1) * 50 + '%'
      el.style.top = (1 - v.y) * 50 + '%'
      if (el.className !== 'map-pin ' + cls) el.className = 'map-pin ' + cls
    }
  }
  car(c: Car, t: number) {
    let g = this.fleet.get(c.id)
    if (!g) {
      g = vehicle(c)
      this.scene.add(g)
      this.fleet.set(c.id, g)
    }
    g.position.set(c.x, 0, c.z)
    g.rotation.y = (-c.road * pi) / 2
    if (c.ev) {
      const on = Math.sin(24 * t) > 0
      for (const child of g.children) {
        if (child.name === 'red')
          (child as T.Mesh<T.BoxGeometry, T.MeshBasicMaterial>).material.color.setHex(
            on ? 0xff2012 : 0xffaaaa,
          )
        if (child.name === 'blue')
          (child as T.Mesh<T.BoxGeometry, T.MeshBasicMaterial>).material.color.setHex(
            on ? 0x6cecff : 0x103cff,
          )
      }
    }
  }
  draw(l: Lab, immediate = false) {
    this.lab = l
    if (this.lastLab !== l) {
      for (const g of this.fleet.values()) release(g)
      this.fleet.clear()
      this.lastLab = l
      this.reset()
      this.hint = ''
      this.lastTime = 0
    }
    const r = this.renderer,
      cw = r.domElement.clientWidth,
      ch = r.domElement.clientHeight,
      maxDim = Math.max(cw, ch)
    this.dpr =
      r instanceof SoftwareRenderer
        ? Math.min(1550 / Math.max(1, maxDim), [0.87, 1.36, 2][this.quality])
        : Math.min(window.devicePixelRatio || 1, [1, 1.45, 2][this.quality])
    if (
      cw &&
      ch &&
      (r.domElement.width !== Math.floor(cw * this.dpr) ||
        r.domElement.height !== Math.floor(ch * this.dpr) ||
        (r instanceof SoftwareRenderer && !r.frame))
    ) {
      r.setPixelRatio(this.dpr)
      r.setSize(cw, ch, false)
    }
    r.shadowMap.enabled = this.quality !== 0
    if (
      l.ev &&
      l.ev.s < -31 &&
      !this.follow &&
      this.target.zoom === 1 &&
      this.target.x === 0 &&
      this.target.z === 0
    ) {
      this.target.zoom = 0.78
    }
    if (this.follow && l.ev) {
      Object.assign(this.target, { x: l.ev.x, z: l.ev.z, zoom: 1.52 })
    } else if (this.follow) this.reset()
    const a = this.cameraState
    for (const key of Object.keys(a) as (keyof Target)[])
      a[key] +=
        (this.target[key] - a[key]) * (immediate || r instanceof SoftwareRenderer ? 1 : 0.19)
    const base = (l.industrial ? 53 : 52) / a.zoom
    const aspect = cw && ch ? cw / ch : 1
    const viewW = aspect >= 1 ? base * aspect : base
    const viewH = aspect >= 1 ? base : base / aspect
    const cam = this.camera
    cam.position.set(
      a.x + 88 * Math.sin(a.yaw) * Math.cos(a.lift),
      88 * Math.sin(a.lift),
      a.z + 88 * Math.cos(a.yaw) * Math.cos(a.lift),
    )
    cam.lookAt(a.x, 0, a.z)
    Object.assign(cam, {
      left: -viewW / 2,
      right: viewW / 2,
      top: viewH / 2,
      bottom: -viewH / 2,
    })
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    const dt = l.time - this.lastTime
    this.lastTime = l.time
    this.mic.position.set(l.sensor.x, 0.2, l.sensor.z)
    this.marker.position.set(l.sensor.x, 0.38, l.sensor.z)
    this.marker.scale.setScalar(1 + Math.sin(l.time * 4) * 0.06)
    this.range.visible = this.vision || l.moving
    this.range.position.copy(this.marker.position)
    if (!(l.moving || l.placing)) this.hint = ''
    if (!(l.moving || l.placing) || l.demo) this.guide.visible = false
    this.strips.forEach((m) => {
      m.visible = !!l.placing && !l.demo
    })
    this.label(l.industrial ? 8 : 4, l.sensor, 4.82, 'sensor-pin', this.showLabels || l.moving)
    if (this.plant) {
      this.plant.update(l, dt)
      machines.forEach((m, i) =>
        this.label(
          i,
          { x: m.x, z: m.z + 3.55 },
          0.78,
          'machine-pin ' + (l.candidates.includes(i) ? 'alarm' : l.selected === i ? 'picked' : ''),
          this.showLabels,
        ),
      )
      const sel = machines[l.selected]
      this.highlight.visible = !l.moving
      this.highlight.position.set(sel.x, 0.16, sel.z)
      this.highlight.material.color.setHex(l.candidates.includes(l.selected) ? red : mint)
    } else {
      this.lights!(roads.map((_, i) => l.signal(i)))
      this.highlight.visible = false
      for (const [id, g] of this.fleet)
        if (!l.cars.some((c) => c.id === id)) {
          release(g)
          this.fleet.delete(id)
        }
      for (const c of l.cars) this.car(c, l.time)
      for (let i = 0; i < 4; i++) {
        const dir = a.yaw + (i * pi) / 2
        const edge =
          (base * 0.414) /
          Math.max(Math.abs(Math.sin(dir)), Math.abs(Math.cos(dir) * Math.sin(a.lift)))
        this.label(
          i,
          local(i, 0, -edge),
          1.1,
          'dir-pin ' + (l.placing && !l.demo ? 'picked' : l.priority === i ? 'chosen' : ''),
          this.showLabels || !!l.placing,
        )
      }
    }
    const src = l.source,
      d = l.detector
    this.waves.forEach((m, i) => {
      m.visible = !!src && (this.vision || l.active)
      if (!src) return
      const f = (l.time * 0.67 + i * 0.25) % 1
      m.position.set(src.x, 0.72, src.z)
      m.scale.setScalar(1.3 + f * (this.vision ? 21 : 7.7))
      m.material.opacity = (1 - f) * 0.85
      m.material.color.setHex(l.industrial ? red : mint)
    })
    this.beam.visible = l.active
    if (l.active) {
      const a = d.bearing! * rad
      const vec = new T.Vector3(Math.sin(a) * d.range, -0.5, -Math.cos(a) * d.range)
      this.beam.position.set(l.sensor.x, 3.42, l.sensor.z).addScaledVector(vec, 0.5)
      this.beam.scale.y = vec.length()
      this.beam.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), vec.normalize())
      this.beam.material.color.setHex(l.industrial ? red : mint)
    }
    this.path.visible = l.state === 'Priority' && !!l.ev
    if (l.ev && this.path.visible) {
      const p = local(l.priority, 1.62 + 3.2 * l.ev.lane, -5)
      this.path.rotation.y = (-l.priority * pi) / 2
      this.path.position.set(p.x, 0.082, p.z)
    }
    r.render(this.scene, this.camera)
  }
  dispose() {
    this.pinLayer.replaceChildren()
    const c = this.renderer.domElement
    c.onpointerdown =
      c.onpointermove =
      c.onpointerup =
      c.onpointerleave =
      c.onpointercancel =
      c.onwheel =
      c.oncontextmenu =
        null
    release(this.scene)
    this.renderer.dispose()
  }
}
