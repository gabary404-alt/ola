import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'
import { Athlete, parseBase } from '../src/model/skin.ts'
import { pose, posterTime } from '../src/model/poses.ts'
import { guideBounds, makeCoach, guideView, mainAngle, origin } from '../src/model/camera.ts'
import { render, fitCamera } from '../src/model/renderer.ts'
import { ready } from '../src/model/rig.ts'
import { moves } from '../src/training.ts'
import { areas } from '../src/anatomy.ts'
mkdirSync('.test', { recursive: true })
const base = parseBase(new Uint8Array(readFileSync('public/ola-athlete.bin')).buffer)
function png(path, w, h, data) {
  const u = (n) => {
    const b = Buffer.alloc(4)
    b.writeUInt32BE(n)
    return b
  }
  const chunk = (s, data = Buffer.alloc(0)) => {
    const b = Buffer.concat([Buffer.from(s), data])
    return Buffer.concat([u(data.length), b, u(crc32(b))])
  }
  const buf = Buffer.alloc((w * 4 + 1) * h)
  for (let y = 0; y < h; y++) buf.set(data.subarray(y * w * 4, (y + 1) * w * 4), y * (w * 4 + 1) + 1)
  writeFileSync(
    path,
    Buffer.concat([
      Buffer.from('89504e470d0a1a0a', 'hex'),
      chunk('IHDR', Buffer.concat([u(w), u(h), Buffer.from([8, 6, 0, 0, 0])])),
      chunk('IDAT', deflateSync(buf, { level: 9 })),
      chunk('IEND'),
    ]),
  )
}
function sheet(name, w, h, cols, count, make, preview = false) {
  const width = w * cols,
    height = h * Math.ceil(count / cols)
  const output = new Uint8ClampedArray(width * height * 4)
  for (let index = 0; index < count; index++) {
    const { rgba } = make(index)
    for (let y = 0; y < h; y++) {
      const ix = ((Math.floor(index / cols) * h + y) * width + (index % cols) * w) * 4
      output.set(rgba.subarray(y * w * 4, (y + 1) * w * 4), ix)
      if (preview)
        for (let x = 0; x < w; x++) {
          const j = ix + x * 4
          if (!output[j + 3])
            output.set(
              (index + Math.floor(index / cols) * (1 - (cols % 2))) % 2
                ? [239, 241, 255, 255]
                : [254, 246, 236, 255],
              j,
            )
        }
    }
  }
  png(name + '.png', width, height, output)
}
const action = process.argv[2] || 'thumbnails'
if (action === 'map') {
  const w = 400,
    h = 770,
    a = new Athlete(base),
    stage = ready(a)
  const tally = Object.fromEntries(areas.map((z) => [z, 0]))
  sheet(
    '.test/model',
    w,
    h,
    3,
    3,
    (k) => {
      const angle = [0, Math.PI, 1.35][k]
      const view = fitCamera(a, stage, w / h, angle, 0)
      const s = render(a, stage, view, w, h, { selected: ['Chest', 'Lower traps', 'Serratus'][k] })
      for (const v of s.ids) if (v) tally[areas[v - 1]]++
      return s
    },
    true,
  )
  console.log(tally)
} else {
  const nova = process.argv.includes('--nova')
  const a = makeCoach(base, nova ? 'Nova' : 'Kai')
  const thumb = action === 'thumbnails'
  const list = process.argv
    .slice(3)
    .filter((v) => v !== '--nova')
    .map(Number)
  const count = list.length || moves.length
  const custom = action === 'frames',
    w = custom ? 330 : 220,
    h = custom ? 278 : 158
  const cols = custom ? 4 : 5
  const views = new Map()
  sheet(
    (thumb ? 'public/moves' : '.test/' + action) + (nova ? '-nova' : ''),
    w,
    h,
    cols,
    custom ? count * cols : count,
    (index) => {
      const n = custom ? Math.floor(index / 4) : index
      const i = list[n] ?? n
      const t = custom ? [0, 0.125, 0.25, 0.5][index % 4] : action === 'rest' ? 0 : posterTime(i)
      const [yaw, pitch] = mainAngle(i)
      if (!views.has(i)) views.set(i, guideView(guideBounds(a, i), i, w / h, yaw, pitch))
      const stage = pose(a, i, t)
      const view = views.get(i)
      view.center = origin(a, i, stage, t)
      return render(a, stage, view, w, h, { coach: true, nova })
    },
    !thumb,
  )
}
