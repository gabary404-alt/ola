import type { Chapter } from '../journal'
import type { Look } from '../anatomy'
import { moves, score, units, gear } from '../training'
import { mainAngle } from '../model/camera'
import { alternating, posterTime } from '../model/poses'
import { clamp, loadBase, smooth } from '../model/skin'
import { guidePainter, paintScene } from '../model/guide'

export type FilmOptions = { look: Look; demo: boolean; results: boolean }
export const width = 720,
  height = 1280
const pi = Math.PI,
  tau = pi * 2
const display = '"Outfit Variable", sans-serif',
  body = '"Manrope Variable", sans-serif'
const pad = (n: number) => String(n).padStart(2, '0')
const stars = Array.from({ length: 94 }, (_, j) => ({
  x: Math.sin(449.3 * j) * 340 + 360,
  y: (j * 719.8) % 1100,
  r: 1.1 + Math.sin(j * 5.7) * 0.84,
  j,
}))

async function mascot() {
  const ghost = new Image()
  ghost.src = '/ghost.svg'
  await ghost.decode()
  return ghost
}
function logo(c: CanvasRenderingContext2D) {
  c.save()
  c.translate(57, 59)
  c.transform(1.17, 0, -0.27, 1.17, 10, 0)
  c.beginPath()
  c.arc(19, 20, 13.8, 0, tau)
  c.strokeStyle = 'white'
  c.lineWidth = 9
  c.stroke()
  c.fillStyle = 'white'
  c.fill(
    new Path2D(
      'M10 23L28 15L17 27ZM42 2H52V29H68L64 38H42ZM66 38L80 2H93L106 38H95L87 12L77 38Z M80 24H95V32H80Z',
    ),
  )
  c.restore()
}

export async function makeDesign(canvas: HTMLCanvasElement, options: FilmOptions) {
  const [base, ghost] = await Promise.all([
    loadBase(),
    mascot(),
    document.fonts.load('650 62px ' + display),
    document.fonts.load('750 24px ' + body),
  ])
  canvas.width = width
  canvas.height = height
  const c = canvas.getContext('2d', { alpha: false })!
  const stage = document.createElement('canvas')
  const { look, demo, results } = options
  let key = -1,
    painter: ReturnType<typeof guidePainter>
  function label(
    value: string,
    x: number,
    y: number,
    size: number,
    color = '#fff',
    weight = 650,
    font = display,
    limit = 612,
    spacing = 0,
  ) {
    c.save()
    c.fillStyle = color
    c.letterSpacing = spacing + 'px'
    c.font = weight + ' ' + size + 'px ' + font
    const length = c.measureText(value).width
    if (length > limit) c.font = weight + ' ' + (size * limit) / length + 'px ' + font
    c.fillText(value, x, y)
    c.restore()
  }
  function round(x: number, y: number, w: number, h: number, r: number, fill: string, stroke?: string) {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fillStyle = fill
    c.fill()
    if (stroke) {
      c.lineWidth = 1.4
      c.strokeStyle = stroke
      c.stroke()
    }
  }
  function disc(x: number, y: number, r: number, color: string) {
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.fillStyle = color
    c.fill()
  }
  function sparkle(x: number, y: number, r: number, color: string) {
    c.save()
    c.translate(x, y)
    c.scale(r, r)
    c.fillStyle = color
    c.fill(new Path2D('M0-1Q.07-.06.85 0Q.07.06 0 1Q-.07.06-.85 0Q-.07-.06 0-1'))
    c.restore()
  }
  return (chapter: Chapter, index = 0, count = 1, position?: number) => {
    const { entry, area, prior } = chapter,
      i = entry.move,
      move = moves[i]
    const best = results && chapter.record
    const mint = best ? '#ffda8a' : '#83ffe3'
    const u = position ?? 0.41
    const age = index + u
    const swing = Math.sin(u * pi)
    const phase = position === undefined ? 1 : clamp(Math.min(u * 12, (1 - u) * 12))
    if (key !== i) {
      key = i
      painter = guidePainter(base, i, 'Kai', look)
    }
    const sky = c.createLinearGradient(0, 0, 0, height)
    sky.addColorStop(0, '#171334')
    sky.addColorStop(0.48, '#45308a')
    sky.addColorStop(0.79, '#27185d')
    sky.addColorStop(1, '#15102d')
    c.fillStyle = sky
    c.fillRect(0, 0, width, height)
    const aura = c.createRadialGradient(345, 552, 2, 345, 552, 474)
    aura.addColorStop(0, '#a693ffdb')
    aura.addColorStop(0.51, '#7258fa70')
    aura.addColorStop(1, '#7032e000')
    c.fillStyle = aura
    c.fillRect(0, 0, width, height)
    for (const { x, y, r, j } of stars) {
      c.globalAlpha = 0.45 + 0.23 * Math.sin(age * 5 + j)
      disc(x, (y + 1100 - age * (14 + r * 7)) % 1100, r, '#eeedff')
    }
    c.globalAlpha = 1
    for (let j = 0; j < 3; j++) {
      const r = 221 + j * 67
      c.beginPath()
      c.arc(360, 575, r, 0, tau)
      c.strokeStyle = '#cdc0ff44'
      c.lineWidth = 1.4
      c.stroke()
      const a = age * 0.77 * (j % 2 ? -1 : 1) + j * 2.8
      const x = 360 + Math.cos(a) * r,
        y = 575 + Math.sin(a) * r
      disc(x, y, 11, mint + '24')
      disc(x, y, 4.4, mint)
      sparkle(x, y, 19, 'white')
    }
    for (let j = 0; j < 3; j++) {
      const y = 719 + j * 73,
        k = Math.sin(age * 0.89 + j) * 24
      c.beginPath()
      c.moveTo(0, y)
      c.bezierCurveTo(260 + k, y - 76, 346 - k, y + 228, 720, y - 33)
      c.lineTo(720, 1280)
      c.lineTo(0, 1280)
      c.closePath()
      c.fillStyle = ['#a495fd43', '#8568fd66', '#25185873'][j]
      c.fill()
    }
    logo(c)
    c.textAlign = 'right'
    label(demo ? 'EXAMPLE REPLAY' : 'BODY REPLAY', 662, 92, 22, '#e8deff', 800, body, 422, 3)
    c.textAlign = 'center'
    label(area.toUpperCase(), 360, 184, 23, mint, 800, body, 560, 4)
    label(move.name, 360, 263 - 8 * swing, 64, 'white', 680, display, 640, -1.8)
    for (let j = 0; j < 4; j++)
      sparkle(
        [101, 635, 76, 624][j],
        [359, 384, 766, 716][j],
        10 + 7 * (1 + Math.sin(age * 7 + j * 1.7)),
        j % 2 ? '#dfcfff' : mint,
      )
    const ring = 260 + swing * 18
    c.beginPath()
    c.ellipse(360, 852, ring, 37, 0, 0, tau)
    c.fillStyle = '#a48afa33'
    c.fill()
    c.strokeStyle = '#c5b6ff99'
    c.lineWidth = 1.4
    c.stroke()
    c.beginPath()
    c.ellipse(360, 852, ring - 35, 25, 0, 0, tau)
    c.strokeStyle = '#ded1ff52'
    c.stroke()
    const [yaw, pitch] = mainAngle(i)
    const alternate = alternating.includes(i)
    const time = position === undefined ? posterTime(i) : clamp((u - 0.025) / 0.95) * (alternate ? 0.5 : 1)
    const angle = yaw + (u - 0.5) * 0.48
    const scene = painter({
      width: 720,
      height: 614,
      t: time,
      yaw: angle,
      pitch: pitch + Math.sin(u * pi) * 0.04,
      close: false,
      quick: false,
    })
    paintScene(stage, scene)
    c.save()
    c.globalAlpha = 0.57 + 0.43 * phase
    c.shadowColor = '#190d41a0'
    c.shadowOffsetY = 10
    c.shadowBlur = 19
    c.drawImage(stage, 0, 275 + 10 * (1 - phase))
    c.restore()
    round(44, 923, 632, 213, 40, '#211a47e8', '#b9a9fb63')
    c.textAlign = 'left'
    const value = move.mobility ? 'Complete' : results ? units(i, score(entry)) : 'Round saved'
    const cap = move.mobility
      ? 'MOBILITY'
      : !results
        ? 'YOU VS YOU'
        : best
          ? 'PERSONAL BEST'
          : !prior
            ? 'FIRST MARK'
            : 'BEST SET'
    const sub = move.mobility
      ? 'At my own pace'
      : !results
        ? 'My training map'
        : gear(i, entry.kg) + '   /   ' + entry.sets.length + (entry.sets.length === 1 ? ' set' : ' sets')
    label(cap, 80, 976, 22, mint, 800, body, 389, 2.1)
    label(value, 78, 1050, 66, 'white', 670, display, 392, -1.5)
    label(sub, 80, 1097, 23, '#d8d2f9', 650, body, 406)
    c.drawImage(ghost, 451, 933 - 9 * Math.sin(age * tau), 201, 187)
    c.textAlign = 'left'
    label('YOU VS YOU', 56, 1212, 21, '#e9e4ff', 820, body, 240, 2)
    c.textAlign = 'right'
    label(pad(index + 1) + ' / ' + pad(count), 664, 1212, 22, '#e9e4ff', 760, body)
    const gap = 10,
      space = 260,
      bw = (space - gap * (count - 1)) / count
    for (let j = 0; j < count; j++) {
      const x = 258 + j * (bw + gap)
      round(x, 1199, bw, 8, 4, '#75699e')
      const percent = j < index ? 1 : j === index ? (position === undefined ? 1 : smooth(u)) : 0
      if (percent > 0.01) round(x, 1199, bw * percent, 8, 4, mint)
    }
    if (position !== undefined && phase < 1) {
      const wipe = 1 - phase
      c.fillStyle = 'rgba(25,16,66,' + wipe * 0.42 + ')'
      c.fillRect(0, 0, width, height)
    }
  }
}
