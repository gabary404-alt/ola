import { Output, Mp4OutputFormat, CanvasSource, BufferTarget, AudioBufferSource } from 'mediabunny'
import { clamp, pose, lens, ease, bell, duration, holdAt, contact, release } from './choreography.mjs'
import { soundtrack } from './foley.mjs'
import { artist, hue } from './ink.mjs'
import { pair } from './lock.mjs'
const pi = Math.PI,
  tau = 2 * pi
const canvas = (w, h = w / 2) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
let seed = 125
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const rain = Array.from({ length: 780 }, () => [random(), random(), random(), random()])
const water = Array.from({ length: 336 }, () => [random(), random(), random(), random()])
function texture() {
  const c = canvas(400, 200),
    g = c.getContext('2d')
  const d = g.createImageData(c.width, c.height)
  for (let i = 0; i < d.data.length; i += 4) {
    const x = 255 * random()
    d.data.set([x, x, x, 255], i)
  }
  g.putImageData(d, 0, 0)
  return c
}
function camera(g, { x, y, zoom, roll }) {
  g.translate(800, 400)
  g.scale(zoom, zoom)
  g.rotate(roll)
  g.translate(-x, -y)
}
function rainPass(c, t, fore, slow) {
  const { stroke, shine } = artist(c, 1)
  c.save()
  c.globalCompositeOperation = 'screen'
  const clock = (t - 0.71 * (ease(3.6, 4.88, t) + ease(4.88, 6.11, t)) + 0.71 * 2 * ease(6.15, 7.98, t)) / 8
  for (const [u, v, z, q] of rain) {
    if (z > 0.885 !== fore) continue
    const y = ((u + clock * (8 + Math.floor(q * 5))) % 1) * 950 - 110
    const x = v * 1860 - y * 0.21 - 30 + Math.sin((tau * t) / 8 + q * 99) * 9
    const h = (4 + z * z * 33) * (1 - 0.67 * slow)
    c.globalAlpha = (0.08 + q * 0.31) * (0.54 + 0.46 * z)
    const col = x < 750 ? '#80ceff' : x > 920 ? '#ffd3d2' : '#d1e8ff'
    stroke(x, y, x - h * 0.23, y + h, col, fore ? 2.1 : 0.42 + z * 0.7)
    if (fore && u > 0.84) shine(x, y, 4, 13, '#f8ffff88')
  }
  c.restore()
}
function puddles(c, t) {
  c.save()
  c.globalCompositeOperation = 'lighter'
  for (const [u, v, z, q] of water) {
    const age = (u + 2 * t) % 1,
      y = 543 + v * v * 380,
      x = (z - 0.5) * 1910
    c.globalAlpha = (1 - age) * (0.075 + 0.26 * q)
    c.strokeStyle = x < 0 ? '#8ad1ff' : '#ff919c'
    c.lineWidth = 0.58 + v * v * 1.1
    const r = (1 + age * 14) * (q + 1)
    c.beginPath()
    c.ellipse(x, y, r, r * (0.12 + v * 0.09), 0, 0, tau)
    c.stroke()
  }
  c.restore()
}
function splash(c, x, y, age, magnitude, side, radial = false) {
  if (age < 0 || age > 1) return
  const { stroke, shine } = artist(c, side),
    pal = hue(side)
  c.save()
  c.translate(x, y)
  c.scale(magnitude * side, magnitude)
  c.globalCompositeOperation = 'screen'
  const fade = (1 - age) ** 1.8
  for (let j = 0; j < water.length; j++) {
    const [u, q, v, r] = water[j],
      a = (radial ? tau : -pi) * u
    const dx = Math.cos(a) * (80 + q * 290) - (radial ? 0 : 68)
    const dy = Math.sin(a) * (radial ? 76 + q * 220 : 8 + v * 148)
    const travel = 1 - (1 - age) ** 2
    const xx = dx * travel,
      yy = dy * travel + age * age * (radial ? 54 : 159)
    if (!radial && yy > 0) continue
    const len = (1 - age) * (0.006 + 0.024 * r * r)
    c.globalAlpha = fade * (0.2 + r * 0.78)
    stroke(xx, yy, xx + dx * len, yy + dy * len, r > 0.5 ? pal[6] : '#ecffff', 0.42 + 1.1 * v)
    if (j % 8 === 0) shine(xx, yy, 8, 4, pal[5] + 'c4')
  }
  c.globalAlpha = fade
  shine(0, 0, 63 + age * 190, radial ? 47 : 19, pal[4] + 'a3')
  c.restore()
}
async function stage(film) {
  const plate = new Image()
  plate.src = '/scenes/rain.jpg'
  await plate.decode()
  const width = film.width,
    scale = width / 1600
  const g = film.getContext('2d', { alpha: false }),
    fg = canvas(width),
    f = fg.getContext('2d')
  const { shine, stroke } = artist(g, 1)
  const grain = texture()
  const bokeh = canvas(1254, 1254),
    b = bokeh.getContext('2d')
  b.filter = 'blur(7px)'
  b.drawImage(plate, -10, -10, 1274, 1274)
  const soft = canvas(width / 3),
    s = soft.getContext('2d')
  const edge = g.createRadialGradient(800, 377, 134, 800, 377, 921)
  edge.addColorStop(0, '#02051a00')
  edge.addColorStop(0.71, '#00041143')
  edge.addColorStop(1, '#01030bd9')
  function shot(t) {
    const lensAt = lens(t),
      { zoom } = lensAt,
      l = pose(t, 1),
      r = pose(t, -1)
    const hit = bell(t, contact + 0.013, 0.057),
      push = bell(t, release, 0.075),
      rush = bell(t, 3.36, 0.265)
    const close = ease(1.29, 2.46, zoom)
    g.setTransform(scale, 0, 0, scale, 0, 0)
    g.fillStyle = '#081933'
    g.fillRect(0, 0, 1600, 800)
    g.save()
    g.translate(800, 394)
    g.rotate(lensAt.roll * 0.84)
    g.scale(-1, 1)
    const w = 1660 + 257 * (zoom - 0.845)
    const ground = (542 - lensAt.y) * zoom,
      split = 726 / 1254
    g.translate(lensAt.x * 0.38, ground)
    const base = (img) => {
      g.drawImage(img, 0, 0, img.width, img.height * split, -w / 2, -w * 0.562, w, w * 0.562 + 1)
      g.drawImage(img, 0, img.height * split, img.width, img.height * (1 - split), -w / 2, 0, w, w * 0.35)
    }
    base(plate)
    if (close > 0) {
      g.globalAlpha = close
      base(bokeh)
    }
    g.restore()
    g.fillStyle = 'rgba(2,6,23,' + (0.38 + 0.18 * close) + ')'
    g.fillRect(0, 0, 1600, 800)
    g.save()
    g.globalCompositeOperation = 'screen'
    shine(228, 420, 701, 565, '#0048d245')
    shine(1390, 422, 644, 606, '#fb162539')
    shine(813, 418, 637, 317, '#8277b03d')
    g.restore()
    rainPass(g, t, false, close * 0.73)
    f.setTransform(scale, 0, 0, scale, 0, 0)
    f.clearRect(0, 0, 1600, 800)
    f.save()
    camera(f, lensAt)
    pair(f, l, r)
    f.restore()
    g.save()
    camera(g, lensAt)
    for (const athlete of [l, r]) {
      const { side, sh, hip } = athlete
      const [, , deep, core, lit, flash, rim] = hue(side)
      g.save()
      g.scale(side, 1)
      shine(hip[0], 645, 276, 19, '#02040dfd')
      for (const [x, y] of athlete.feet) shine(x, 648, 110, 9, '#010411e5')
      g.globalCompositeOperation = 'screen'
      shine(sh[0] - 22, sh[1], 214, 237, lit + '94')
      shine(hip[0] - 55, 592, 289, 86, core + '61')
      shine(hip[0], 674, 226, 121, lit + '60')
      if (rush > 0.025 || push > 0.07) {
        const burst = Math.max(rush, push)
        for (let j = 0; j < 59; j++) {
          const [u, v, q, k] = water[j]
          const y = sh[1] + (v - 0.25) * 272,
            x = sh[0] - 66 + u * 129
          g.globalAlpha = burst * (0.11 + 0.45 * k * k)
          const length = q * q * 312 * burst
          stroke(x, y, x - length, y + length * (0.096 - v * 0.11), q > 0.6 ? lit : rim, 0.66 + q * 1.9)
        }
      }
      g.restore()
    }
    if (zoom < 1.88) {
      g.save()
      // Reflect the silhouette in shivering bands along the wet concrete.
      g.translate(lensAt.x, lensAt.y)
      g.rotate(-lensAt.roll)
      g.scale(1 / zoom, 1 / zoom)
      g.translate(-800, -400)
      const bottom = (649 - lensAt.y) * zoom + 400
      for (let y = 0; y < 801 - bottom + 48; y += 3) {
        const d = Math.sin(y * 0.84 + ((tau * t) / 8) * 13) * (1 + y * 0.07)
        g.globalAlpha = 0.71 * Math.exp(-y / 119)
        g.drawImage(fg, 0, (bottom - y * 1.28 - 4) * scale, width, 5 * scale, d, bottom + y, 1600, 3.25)
      }
      g.restore()
      puddles(g, t)
    }
    g.restore()
    s.clearRect(0, 0, soft.width, soft.height)
    s.drawImage(fg, 0, 0, soft.width, soft.height)
    g.save()
    g.globalCompositeOperation = 'screen'
    g.globalAlpha = 0.46
    g.filter = 'blur(' + scale * 13 + 'px)'
    g.drawImage(soft, 0, 0, 1600, 800)
    g.restore()
    if (rush > 0.08 || push > 0.08) {
      g.save()
      g.globalAlpha = 0.105 * Math.max(rush, push)
      for (const d of [-1, 1]) {
        const size = 97 * Math.max(rush, push)
        g.drawImage(
          fg,
          d < 0 ? 0 : width / 2,
          0,
          width / 2,
          width / 2,
          d < 0 ? -size : 800 + size,
          0,
          800,
          800,
        )
      }
      g.restore()
    }
    g.drawImage(fg, 0, 0, 1600, 800)
    g.save()
    camera(g, lensAt)
    for (const p of [l, r]) {
      const [x, y] = p.sh
      // Rain rolls off the shoulder cap and catches the rim light.
      g.save()
      g.scale(p.side, 1)
      g.globalCompositeOperation = 'screen'
      const accent = hue(p.side)
      for (let j = 0; j < 25; j++) {
        const [u, v, q, k] = water[j],
          a = (t * (j % 2 ? 2.5 : 1.75) + q) % 1
        const dx = -17 + 32 * Math.cos((u + 0.015) * pi)
        const dy = -31 + dx * dx * 0.011
        const px = x + dx - 9 * v * a,
          py = y + dy + 42 * a * a - 19 * a * k
        g.globalAlpha = 0.16 + 0.37 * (1 - a)
        stroke(px, py, px - 0.29, py + 0.47 + 2 * a, accent[6], 0.44 + v * 0.55)
      }
      g.globalAlpha = 0.3 + 0.16 * p.impact
      shine(x - 20, y - 32, 45, 8, accent[5] + '76')
      g.restore()
    }
    for (const side of [1, -1]) {
      const dt = t + (side < 0 ? 0.105 : 0)
      splash(g, -734 * side, 645, (dt - 1.39) * 2.79, 0.55, side)
      splash(g, -502 * side, 645, (t - 2.38) * 2.62, 0.55, side)
      splash(g, -787 * side, 645, (t - 3.12) * 2.41, 1, side)
      splash(g, -502 * side, 645, (t - 3.31) * 3.1, 0.86, side)
      splash(g, -298 * side, 645, (t - 3.41) * 3, 0.74, side)
      splash(g, -428 * side, 645, (t - 3.76) * 1.98, 0.91, side)
      splash(g, -649 * side, 645, (t - 6.62) * 1.78, 1.18, side)
      splash(g, -704 * side, 645, (t - 6.74) * 2.83, 0.81, side)
      splash(g, -449 * side, 645, (t - 6.79) * 2.43, 0.75, side)
      splash(g, -626 * side, 645, (t - 7.85) * 6.68, 0.21, side)
    }
    splash(g, 0, 321, (t - contact) * 1.02, 1.54, 1, true)
    splash(g, 0, 247, (t - contact) * 1.18, 1, -1, true)
    splash(g, 0, 309, (t - release) * 1.72, 1.66, 1, true)
    g.restore()
    rainPass(g, t, true, 0.85 * close)
    g.save()
    g.globalCompositeOperation = 'screen'
    g.globalAlpha = clamp(hit * 0.94 + push * 0.85)
    shine(800, 400, 512, 389, '#9acaffcc')
    shine(800, 386, 1312, 9, '#d4fcffed')
    shine(800, 379, 110, 179, '#e3fbfffb')
    g.restore()
    g.fillStyle = edge
    g.fillRect(0, 0, 1600, 800)
    g.save()
    g.globalAlpha = 0.052
    g.globalCompositeOperation = 'overlay'
    g.drawImage(grain, 0, 0, 1600, 800)
    g.restore()
  }
  return shot
}
export async function shoot(mode) {
  const fps = mode === 'draft' ? 24 : 48,
    width = mode === 'draft' ? 864 : 1600
  const film = canvas(width),
    shot = await stage(film)
  if (mode === 'proof') {
    const board = canvas(1344, 1680),
      b = board.getContext('2d')
    const frames = [0, 1.46, 2.85, 3.36, 3.69, 3.79, 3.83, 3.92, 4, holdAt]
    for (const [k, t] of frames.entries()) {
      shot(t)
      b.drawImage(film, (k % 2) * 672, Math.floor(k / 2) * 336, 672, 336)
    }
    return [board.toDataURL('image/jpeg', 0.94)]
  }
  const target = new BufferTarget(),
    output = new Output({ format: new Mp4OutputFormat(), target })
  const video = new CanvasSource(film, {
    codec: 'avc',
    bitrate: mode === 'draft' ? 2400000 : 8500000,
    keyFrameInterval: 1,
  })
  output.addVideoTrack(video, { frameRate: fps })
  const sound = new AudioBufferSource({ codec: 'aac', bitrate: 192000 })
  output.addAudioTrack(sound)
  await output.start()
  await sound.add(soundtrack())
  sound.close()
  shot(holdAt)
  const poster = film.toDataURL('image/jpeg', 0.955)
  for (let n = 0; n < fps * duration; n++) {
    // Let the echo decay while the final drawing stays still.
    if (n <= Math.round(holdAt * fps)) shot(n / fps)
    await video.add(n / fps, 1 / fps, { keyFrame: n % fps === 0 })
    if (n % fps === 0) console.log('Second ' + n / fps)
  }
  video.close()
  await output.finalize()
  const url = await new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.readAsDataURL(new Blob([target.buffer]))
  })
  return [poster, url]
}
