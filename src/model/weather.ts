import type { Scene } from './guide'
import type { Look } from '../anatomy'
type World = NonNullable<Look['scene']>
type C = CanvasRenderingContext2D
const horizons = { Coast: 0.649, Rain: 0.58, Snow: 0.639, Studio: 0.66, Space: 0.655, Mountains: 0.61 }
const rnd = (v: number) => {
  const n = Math.sin(v * 251.3 + 4.1) * 11407
  return n - Math.floor(n)
}
const particles = Array.from({ length: 369 }, (_, i) => [rnd(i), rnd(i + 443), rnd(i + 721), rnd(i + 1412)])
const layers = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>()
// Haze crosses the horizon behind the figure. The key light, spray, low
// drifting powder and wet footprints use the same ground projection as the pose.
function mist(c: C, x: number, y: number, rx: number, ry: number, color: string, opacity: number) {
  if (rx <= 0 || ry <= 0) return
  c.save()
  c.translate(x, y)
  c.scale(rx, ry)
  c.globalAlpha = Math.min(1, Math.max(0, opacity))
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, color)
  g.addColorStop(0.42, color + '84')
  g.addColorStop(1, color + '00')
  c.fillStyle = g
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}
function air(
  c: C,
  world: World,
  time: number,
  w: number,
  h: number,
  floor: number,
  sunX: number,
  sunY: number,
) {
  c.save()
  c.globalCompositeOperation = 'screen'
  const coast = world === 'Coast',
    snow = world === 'Snow',
    rain = world === 'Rain'
  if (snow || rain || coast || world === 'Mountains') {
    const tone = snow ? '#d4e6fa' : rain ? '#5da3e3' : coast ? '#ffc999' : '#fff1d6'
    for (let j = 0; j < 14; j++) {
      const [u, v, q, f] = particles[j]
      const x = w * (((u * 1.9 + time * (snow ? 0.057 : 0.017) * (1 + q)) % 1.9) - 0.45)
      const y = floor - h * (0.008 + v * 0.097) + h * 0.012 * Math.sin(time * 0.86 + f * 22)
      mist(
        c,
        x,
        y,
        w * (0.15 + q * 0.32),
        h * (0.024 + v * 0.059),
        tone,
        (snow ? 0.16 : rain ? 0.097 : 0.073) * (0.64 + 0.32 * Math.cos(time * 0.91 + u * 20)),
      )
    }
    if (coast || snow) {
      const age = Math.pow(0.5 - 0.5 * Math.cos(1.26 * time), 2)
      if (coast) {
        mist(c, sunX, sunY, h * 0.3, h * 0.26, '#ff8e36', 0.35)
        mist(c, sunX, sunY, w * 0.49, 1.6, '#ffda94', 0.28)
      }
      for (let j = 0; j < 138; j++) {
        const [u, v, q, k] = particles[j]
        const t = (time * (snow ? 0.24 : 0.52) + k) % 1
        const x = snow
          ? ((u + t * 0.6) % 1) * w
          : (u > 0.5 ? 0.82 : 0.13) * w + w * (v - 0.5) * 0.31 + w * 0.076 * t
        const y = snow
          ? floor + h * (0.42 * v - 0.04 - 0.032 * Math.sin(5 * t + q))
          : floor - h * (0.04 + 0.13 * Math.sin(t * Math.PI) * age * q)
        c.fillStyle = snow ? '#f3fbff' : '#ffedd7'
        c.globalAlpha = Math.sin(t * Math.PI) * (0.22 + q * 0.36) * (snow ? 1 : age)
        c.fillRect(x, y, h * (snow ? 0.009 : 0.0027), h * 0.002)
      }
    }
  }
  if (rain) {
    mist(c, w * 0.09, h * 0.18, w * 0.39, h * 0.48, '#f58c39', 0.16)
    mist(c, w * 0.89, floor, w * 0.29, h * 0.21, '#04cfee', 0.16 + 0.022 * Math.sin(time * 1.3))
  } else if (world === 'Space') {
    mist(c, w * (0.33 + 0.05 * Math.sin(time * 0.2)), floor * 0.69, w * 0.52, h * 0.12, '#3789ff', 0.157)
    mist(c, w * 0.21, floor * 0.77, w * 0.36, 1.6, '#80d9ff', 0.25)
  }
  c.restore()
}
function contactWeather(c: C, s: Scene, world: World, time: number) {
  if (world !== 'Rain' && world !== 'Snow') return
  const p = s.footprint,
    snow = world === 'Snow',
    h = s.height
  c.save()
  c.globalCompositeOperation = 'screen'
  s.shade.slice(0, 6).forEach(([x, z, r, weight], i) => {
    if (weight < 0.13) return
    const u = p[0] * x + p[2] * z + p[4],
      v = p[1] * x + p[3] * z + p[5],
      radius = r * Math.hypot(p[0], p[2])
    if (snow) mist(c, u, v, radius * 1.46, radius * 0.24, '#d7ebff', weight * 1.15)
    for (let j = 0; j < 13; j++) {
      const [a, b, f, q] = particles[i * 13 + j],
        t = (a + time * (snow ? 1.1 : 3.24)) % 1
      const side = (b - 0.5) * 2
      const cx = u + radius * (side * (0.47 + t * 0.87) + (snow ? t * 0.86 : 0))
      const cy = v + radius * (0.19 * q - 0.52 * Math.sin(t * Math.PI) * f)
      c.fillStyle = snow ? '#f4faff' : '#bbedff'
      c.globalAlpha = Math.sin(Math.PI * t) * weight * 2.1
      c.fillRect(cx, cy, h * (snow ? 0.004 : 0.0023), h * 0.003)
    }
  })
  c.restore()
}
function weather(c: C, world: World, w: number, h: number, t: number, ground: number, front: boolean) {
  const rain = world === 'Rain',
    snow = world === 'Snow'
  const count = rain ? 366 : snow ? 286 : world === 'Studio' ? 33 : 14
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
        ? Math.sin(t * 1.1 + phase * 10) * 0.052 + t * 0.047 + 0.08 * Math.sin(t * 0.82) * y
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
  let sunX = w * 0.22,
    sunY = h * 0.42
  if (image.naturalWidth) {
    const split = Math.round(horizons[world] * image.height)
    const sw = image.width * (0.89 - 0.1 * Math.max(0, 1 - w / h))
    const sx = (image.width - sw) * (0.5 + Math.sin(yaw) * 0.48)
    const sh = Math.min(split, Math.max(split * 0.53, (horizon * sw) / w))
    sunX = ((image.width * 0.213 - sx) * w) / sw
    sunY = horizon * (1 - (split - image.height * 0.477) / sh)
    c.drawImage(image, sx, split - sh, sw, sh, 0, 0, w, horizon + 1)
    c.drawImage(image, sx, split, sw, image.height - split, 0, horizon, w, h - horizon)
  }
  const dusk = c.createLinearGradient(0, 0, 0, h)
  dusk.addColorStop(0, '#05072240')
  dusk.addColorStop(0.45, '#090c2410')
  dusk.addColorStop(1, '#01091f64')
  c.fillStyle = dusk
  c.fillRect(0, 0, w, h)
  air(c, world, time, w, h, horizon, sunX, sunY)
  weather(c, world, w, h, time, horizon, false)
  if (world === 'Rain' || world === 'Space' || world === 'Coast') {
    c.save()
    c.beginPath()
    c.rect(0, ground, w, h - ground)
    c.clip()
    c.globalAlpha = world === 'Rain' ? 0.48 : 0.26
    c.translate(0, 2 * ground)
    c.scale(1, -1)
    if (world === 'Rain' || world === 'Coast') {
      const step = Math.max(2, Math.round(h / 148))
      for (let d = 0; d < h - ground; d += step) {
        const y = ground - d - step
        const ripple = (0.5 + d * 0.049) * Math.sin(d * 0.76 + time * 5)
        c.globalAlpha = (world === 'Rain' ? 0.55 : 0.28) * Math.exp((-3.4 * d) / h)
        c.drawImage(layer, 0, y, w, step, ripple, y, w, step + 0.35)
      }
    } else {
      c.filter = 'blur(2px)'
      c.drawImage(layer, 0, 0)
    }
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
  c.transform(1, 0, world === 'Coast' ? -0.66 : -0.46, world === 'Coast' ? -0.27 : -0.14, 0, 0)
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
  contactWeather(c, s, world, time)
  weather(c, world, w, h, time, horizon, true)
  c.restore()
}
