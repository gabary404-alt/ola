import { actor, grade, timing } from './portrait.mjs'
import { loadBase } from '../src/model/skin.ts'
import { BufferTarget, CanvasSource, Mp4OutputFormat, Output } from 'mediabunny'
const pi = Math.PI
const canvas = (w, h = w) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
export async function shoot(preview) {
  const width = 1440,
    height = 720,
    fps = 30
  const film = canvas(width, height),
    g = film.getContext('2d')
  const res = 1080
  const render = actor(await loadBase(), res)
  const cast = canvas(res),
    c = cast.getContext('2d')
  let seed = 92
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const sparks = Array.from({ length: 415 }, () => [random(), random(), random(), random()])
  const noise = canvas(720, 360),
    ctx = noise.getContext('2d')
  const grain = ctx.createImageData(720, 360)
  for (let i = 0; i < grain.data.length; i += 4) {
    const v = Math.floor(255 * random())
    grain.data.set([v, v, v, 255], i)
  }
  ctx.putImageData(grain, 0, 0)
  function glow(x, y, w, h, color) {
    g.save()
    g.translate(x, y)
    g.scale(w, h)
    const gradient = g.createRadialGradient(0, 0, 0, 0, 0, 1)
    gradient.addColorStop(0, color)
    gradient.addColorStop(1, 'transparent')
    g.fillStyle = gradient
    g.fillRect(-1, -1, 2, 2)
    g.restore()
  }
  function shot(t) {
    const { pulse, breath } = timing(t)
    const a = (2 * pi * t) / 5
    g.fillStyle = '#040514'
    g.fillRect(0, 0, width, height)
    const body = render(t)
    for (const blue of [true, false]) {
      const col = blue ? '#0e81ff' : '#fa166c',
        hot = blue ? '#8aebff' : '#ff839e'
      g.save()
      if (!blue) {
        g.translate(width, 0)
        g.scale(-1, 1)
      }
      g.globalCompositeOperation = 'lighter'
      glow(300, 270, 570, 440, col + '6e')
      glow(325, 270, 320, 300, col + '46')
      glow(65, 441, 370, 320, col + '6d')
      // Thin ribbons of lit vapour behind the silhouettes.
      for (let j = 0; j < 186; j++) {
        const q = j / 185
        g.globalAlpha = 0.009 + 0.043 * Math.sin(q * 13) ** 4
        const fade = g.createLinearGradient(0, 0, 650, 0)
        fade.addColorStop(0, j % 8 ? col : hot)
        fade.addColorStop(0.58, j % 8 ? col : hot)
        fade.addColorStop(1, 'transparent')
        g.strokeStyle = fade
        g.lineWidth = j % 8 ? 3 : 1.5
        g.beginPath()
        for (let x = -10; x < 650; x += 6) {
          const v = x / 540
          const y =
            53 +
            346 * v +
            q * 221 +
            Math.sin(5 * v - a + q * 6) * 24 +
            Math.sin(8 * v + q * 4) * 50 +
            16 * Math.sin(14 * v + a + q * 5)
          g.lineTo(x, y)
        }
        g.stroke()
      }
      for (const [u, v, k, p] of sparks) {
        const x = 715 * u + 12 * Math.sin(a + v * 8),
          y = 745 * v + 19 * Math.cos(a + u * 9)
        g.globalAlpha = (0.25 + 0.22 * Math.cos(k * 13 + a)) * (1 - u * 0.67)
        glow(x, y, 2 + k ** 5 * 10, 1 + k ** 5 * 5, p > 0.4 ? hot : col)
      }
      g.globalAlpha = 1
      g.globalCompositeOperation = 'source-over'
      c.putImageData(new ImageData(grade(body, blue, pulse), res, res), 0, 0)
      const x = 348 - breath * 5
      g.imageSmoothingQuality = 'high'
      g.shadowColor = col + 'db'
      g.shadowBlur = 26
      g.drawImage(cast, x - 360, 0, 720, 720)
      g.shadowBlur = 0
      g.globalCompositeOperation = 'lighter'
      const gaze = x + 46 + 106 * timing(t).turn + 40 * timing(t).eyes
      glow(gaze, 237, 173, 12, hot + '39')
      glow(gaze, 237, 90, 55, col + '42')
      glow(215, 153, 231, 208, hot + '31')
      glow(136, 440, 184, 123, col + '4e')
      for (let i = 0; i < 34; i++) {
        const [u, v, k] = sparks[i]
        g.globalAlpha = 0.15 + 0.12 * Math.cos(2 * pi * v + a)
        glow(
          u * 350 + Math.sin(a + v * 4) * 20,
          370 + v * 390 + 24 * Math.sin(a + k * 8),
          3 + k * 9,
          1 + 4 * k,
          hot,
        )
      }
      g.restore()
    }
    g.save()
    g.globalCompositeOperation = 'lighter'
    g.globalAlpha = pulse
    glow(720, 245, 156, 143, '#0865ff78')
    glow(720, 245, 221, 2, '#35b3ffa8')
    glow(720, 245, 82, 6, '#67ebffcb')
    glow(720, 245, 13, 10, '#daf5ffed')
    g.restore()
    const lower = g.createLinearGradient(0, 390, 0, 720)
    lower.addColorStop(0, '#04051800')
    lower.addColorStop(1, '#020412a8')
    g.fillStyle = lower
    g.fillRect(0, 390, width, 330)
    g.save()
    g.globalAlpha = 0.066
    g.globalCompositeOperation = 'overlay'
    g.drawImage(noise, 0, 0, width, height)
    g.restore()
  }
  if (preview) {
    const proof = canvas(720, 720),
      p = proof.getContext('2d')
    shot(0)
    p.drawImage(film, 0, 0, 720, 360)
    shot(2.73)
    p.drawImage(film, 0, 360, 720, 360)
    return [proof.toDataURL()]
  }
  const target = new BufferTarget(),
    output = new Output({ format: new Mp4OutputFormat(), target })
  const video = new CanvasSource(film, { codec: 'avc', bitrate: 5200000, keyFrameInterval: 5 })
  output.addVideoTrack(video, { frameRate: fps })
  await output.start()
  let poster
  for (let n = 0; n < fps * 5; n++) {
    shot(n / fps)
    if (n === 96) poster = film.toDataURL('image/jpeg', 0.94)
    await video.add(n / fps, 1 / fps, { keyFrame: n === 0 })
    if (n % 30 === 0) console.log('Rendered second ' + n / 30)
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
