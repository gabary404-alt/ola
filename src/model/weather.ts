import type { Scene } from './guide'
import type { Look } from '../anatomy'
type World = NonNullable<Look['scene']>
type C = CanvasRenderingContext2D
const horizons = { Rain: 0.58, Snow: 0.639, Studio: 0.66, Space: 0.655, Mountains: 0.61 }
const rnd = (v: number) => {
  const n = Math.sin(v * 251.3 + 4.1) * 11407
  return n - Math.floor(n)
}
const particles = Array.from({ length: 369 }, (_, i) => [rnd(i), rnd(i + 443), rnd(i + 721), rnd(i + 1412)])
const layers = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>()
function weather(c: C, world: World, w: number, h: number, t: number, ground: number, front: boolean) {
  const rain = world === 'Rain',
    snow = world === 'Snow'
  const count = rain ? 350 : snow ? 237 : world === 'Studio' ? 33 : 14
  const unit = h / 500
  c.save()
  c.globalCompositeOperation = 'screen'
  c.lineCap = 'round'
  c.strokeStyle = '#d3edff'
  for (let j = 0; j < count; j++) {
    const [u, v, f, phase] = particles[j]
    if (f > 0.82 !== front) continue
    const y = ((v + t * (rain ? 1.26 + f * 0.97 : snow ? 0.075 + f * 0.12 : 0.011)) % 1) * 1.16 - 0.08
    const wind = rain
      ? -0.16 * y
      : snow
        ? Math.sin(t * 1.6 + phase * 10) * 0.052 + t * 0.032
        : Math.sin(phase * 7 + t * 0.46) * 0.04
    const x = (((u + wind + 1.1) % 1.2) - 0.1) * w
    const py = rain || snow ? y * h : (1 - y) * h
    if (rain) {
      c.globalAlpha = 0.07 + f * f * 0.34
      c.lineWidth = Math.max(0.6, unit * (0.38 + f * f * 1.15))
      const len = h * (0.016 + 0.045 * f * f)
      c.beginPath()
      c.moveTo(x, py)
      c.lineTo(x - (len * 0.16 * w) / h, py + len)
      c.stroke()
      if (j < 96) {
        const age = (t * 2.3 + v) % 1
        const floor = ground + (h - ground) * phase
        const r = unit * (3 + age * (9 + f * 11))
        c.globalAlpha = (1 - age) * 0.35
        c.beginPath()
        c.ellipse(w * u, floor, r, r * 0.19, 0, 0, Math.PI * 2)
        c.stroke()
      }
    } else {
      const r = unit * (snow ? 0.8 + f ** 3 * 3.7 : 0.9 + f * 1.1)
      c.globalAlpha = (snow ? 0.76 : 0.32) * (0.59 + 0.37 * Math.sin(phase * 20 + t * 2.3))
      if (front) {
        const g = c.createRadialGradient(x, py, 0, x, py, r * 2)
        g.addColorStop(0, '#fff9')
        g.addColorStop(1, '#fff0')
        c.fillStyle = g
        c.fillRect(x - 2 * r, py - 2 * r, 4 * r, 4 * r)
      } else {
        c.fillStyle = snow ? '#f4fbff' : '#ffedd0'
        c.beginPath()
        c.arc(x, py, r, 0, Math.PI * 2)
        c.fill()
      }
    }
  }
  c.restore()
}
export function place(
  canvas: HTMLCanvasElement,
  s: Scene,
  world: World,
  image: HTMLImageElement,
  time: number,
) {
  const c = canvas.getContext('2d')!,
    { height: h, width: w, footprint: p, low, pitch, yaw } = s
  let layer = layers.get(canvas)
  if (!layer) {
    layer = document.createElement('canvas')
    layers.set(canvas, layer)
  }
  if (layer.width !== w || layer.height !== h) {
    layer.width = w
    layer.height = h
  }
  const l = layer.getContext('2d')!
  l.clearRect(0, 0, w, h)
  l.drawImage(canvas, 0, 0)
  // Project the contact plane at the depth of the closest supporting joint.
  const support = s.shade.filter((pt) => pt[3] > 0.12)
  const ground = Math.min(
    1.14 * h,
    Math.max(0.32 * h, Math.max(p[5], ...support.map(([x, z]) => p[1] * x + p[3] * z + p[5]))),
  )
  const horizon = Math.round(
    Math.min(ground - 0.09 * h, h * Math.max(0.15, (low ? 0.49 : 0.65) - pitch * 0.39)),
  )
  c.save()
  c.fillStyle = '#0c1628'
  c.fillRect(0, 0, w, h)
  if (image.naturalWidth) {
    const split = Math.round(horizons[world] * image.height)
    const sw = image.width * (0.89 - 0.1 * Math.max(0, 1 - w / h))
    const sx = (image.width - sw) * (0.5 + Math.sin(yaw) * 0.48)
    const sh = Math.min(split, Math.max(split * 0.53, (horizon * sw) / w))
    c.drawImage(image, sx, split - sh, sw, sh, 0, 0, w, horizon + 1)
    c.drawImage(image, sx, split, sw, image.height - split, 0, horizon, w, h - horizon)
  }
  const dusk = c.createLinearGradient(0, 0, 0, h)
  dusk.addColorStop(0, '#05072240')
  dusk.addColorStop(0.45, '#090c2410')
  dusk.addColorStop(1, '#01091f64')
  c.fillStyle = dusk
  c.fillRect(0, 0, w, h)
  weather(c, world, w, h, time, horizon, false)
  if (world === 'Rain' || world === 'Space') {
    c.save()
    c.beginPath()
    c.rect(0, ground, w, h - ground)
    c.clip()
    c.globalAlpha = world === 'Rain' ? 0.48 : 0.26
    c.translate(0, 2 * ground)
    c.scale(1, -1)
    c.filter = 'blur(2px)'
    c.drawImage(layer, 0, 0)
    c.restore()
  }
  // A cast shadow follows the pose. Soft contact ellipses keep the feet grounded.
  c.save()
  c.beginPath()
  c.rect(0, horizon, w, h - horizon)
  c.clip()
  c.globalAlpha = world === 'Snow' ? 0.48 : 0.69
  c.filter = 'brightness(.12) blur(4px)'
  c.translate(w * 0.5, ground)
  c.transform(1, 0, -0.46, -0.14, 0, 0)
  c.drawImage(layer, -w * 0.5, -ground)
  c.restore()
  for (const [x, z, r, weight] of s.shade) {
    if (weight < 0.07) continue
    const u = p[0] * x + p[2] * z + p[4],
      v = p[1] * x + p[3] * z + p[5]
    const radius = r * Math.hypot(p[0], p[2])
    c.save()
    c.translate(u, v)
    c.scale(radius, radius * Math.max(0.16, Math.abs(Math.sin(pitch))))
    const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    shadow.addColorStop(0, 'rgba(3,6,20,' + Math.min(0.9, weight * 2.4) + ')')
    shadow.addColorStop(1, 'rgba(3,6,20,0)')
    c.fillStyle = shadow
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  c.drawImage(layer, 0, 0)
  weather(c, world, w, h, time, horizon, true)
  c.restore()
}
