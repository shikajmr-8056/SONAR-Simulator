import * as T from 'three'
import { pi, texture } from './shapes'

export function floor(root: T.Scene, industrial: boolean) {
  const map = texture(3072, 3072, (c) => {
    c.translate(1536, 1536)
    c.scale(24, 24)
    function rect(color: string, x: number, y: number, w: number, d: number) {
      c.fillStyle = color
      c.fillRect(x, y, w, d)
    }
    function text(str: string, x: number, y: number, size: number, color: string) {
      c.fillStyle = color
      c.font = '900 ' + size + 'px Arial'
      c.textAlign = 'center'
      c.fillText(str, x, y)
    }
    if (!industrial) {
      rect('#565f66', -64, -64, 128, 128)
      for (let i = 0; i < 4; i++) {
        rect('#414b54', -6.83, -63, 13.66, 56.1)
        rect('#606972', -6.48, -63, 12.96, 56.1)
        for (const x of [-4.85, -1.65, 1.65, 4.85]) {
          for (const dx of [-0.67, 0.67]) rect('rgba(15,26,43,.075)', x + dx - 0.23, -63, 0.46, 55)
        }
        rect('#f9bf59', -0.14, -63, 0.09, 54.6)
        rect('#f9bf59', 0.06, -63, 0.09, 54.6)
        for (const x of [-6.44, 6.44]) rect('#efeade', x, -63, 0.125, 54.6)
        for (let j = 11; j < 60; j += 3.45)
          for (const x of [-3.22, 3.22]) rect('#faf5e9', x, -j - 1.85, 0.12, 1.85)
        for (let j = -6; j < 6; j += 0.84) rect('#fffbed', j, -9.36, 0.48, 1.94)
        rect('#fffbed', 0.04, -10.19, 6.35, 0.29)
        for (const x of [1.62, 4.82])
          for (const y of [-13.5, -28]) {
            c.beginPath()
            c.moveTo(x - 0.16, y - 1.32)
            c.lineTo(x + 0.16, y - 1.32)
            c.lineTo(x + 0.16, y + 0.08)
            c.lineTo(x + 0.72, y - 0.12)
            c.lineTo(x, y + 1.24)
            c.lineTo(x - 0.72, y - 0.12)
            c.lineTo(x - 0.16, y + 0.08)
            c.closePath()
            c.fillStyle = '#f5f0db'
            c.fill()
          }
        c.rotate(pi / 2)
      }
    } else {
      rect('#879298', -64, -64, 128, 128)
      for (let x = -63; x < 64; x += 3)
        for (let y = -63; y < 64; y += 3) {
          rect('rgba(42,52,56,.28)', x, y, 3, 0.044)
          rect('rgba(42,52,56,.28)', x, y, 0.044, 3)
          rect('rgba(254,235,193,' + 0.016 * (Math.sin(x * y) + 1) + ')', x, y, 3, 3)
          for (let i = 0; i < 4; i++)
            rect('#737b7f', x + 0.14 + 2.72 * (i % 2), y + 0.14 + 2.72 * (i >> 1), 0.06, 0.06)
        }
      for (const a of [-18.5, -6, 6, 18.5]) {
        rect('#faca43', -19, a - 0.07, 38, 0.14)
        rect('#faca43', a - 0.07, -19, 0.14, 38)
        for (let x = -17; x < 18; x += 1.24) {
          rect('#faf1cc', x, a + 0.26, 0.58, 0.075)
          rect('#faf1cc', a + 0.26, x, 0.075, 0.58)
        }
      }
      for (const x of [-12, 0, 12])
        for (const y of [-11.5, 0, 11.5]) {
          if (!x && !y) continue
          rect('#727d80', x - 4.4, y - 3.8, 8.8, 7.6)
          for (const s of [-1, 1]) {
            rect('#f0bb3c', x - 4.4, y + s * 3.8 - 0.08, 8.8, 0.16)
            rect('#f0bb3c', x + s * 4.4 - 0.08, y - 3.88, 0.16, 7.76)
            for (const j of [-1, 1]) {
              c.save()
              c.translate(x + j * 3.25, y + s * 3.5)
              rect('#364147', -1, -0.23, 2, 0.46)
              c.transform(1, 0, -0.68, 1, 0, 0)
              for (let b = -0.8; b < 0.9; b += 0.49) rect('#fcc449', b, -0.23, 0.23, 0.46)
              c.restore()
            }
          }
        }
      text('01', 0, 3.7, 1.5, 'rgba(255,255,230,.48)')
      text('ASSEMBLY', 0, 4.7, 0.7, 'rgba(255,255,230,.48)')
      for (const x of [-24, 24]) for (let y = -18; y < 20; y += 0.9) rect('#ebbb3d', x, y, 0.4, 0.5)
    }
    // Grain is fixed to the surface, so it stays still during zoom and orbit.
    let seed = 53
    function noise() {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    for (let i = 0; i < 130000; i++)
      rect(
        i % 2 ? '#ffffff12' : '#0e142717',
        noise() * 90 - 45,
        noise() * 90 - 45,
        0.038 + noise() * 0.085,
        0.055,
      )
  })
  const ground = new T.Mesh(new T.PlaneGeometry(128, 128), new T.MeshLambertMaterial({ map }))
  ground.rotation.x = -pi / 2
  ground.receiveShadow = true
  root.add(ground)
}
