// Bake small transparent frames once. The athletes come from OLA's original
// hand-lock film. No per-frame rig or video decoder is needed on the phone.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
const asModule = (source) => 'data:text/javascript;base64,' + Buffer.from(source).toString('base64')
const rig = asModule(await readFile(new URL('choreography.mjs', import.meta.url)))
const ink = asModule(
  (await readFile(new URL('ink.mjs', import.meta.url), 'utf8')).replace('./choreography.mjs', rig),
)
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  const frames = await page.evaluate(async (url) => {
    const { artist } = await import(url)
    const c = document.createElement('canvas'),
      g = c.getContext('2d')
    const w = 168,
      h = 200
    c.width = 18 * w
    c.height = 2 * h
    // One stride. Plant, load, toe off, heel recovery, knee drive, reach.
    const path = [
      [72, 628],
      [-11, 628],
      [-98, 618],
      [-163, 538],
      [-143, 478],
      [-53, 478],
      [57, 495],
      [121, 547],
    ]
    function foot(f) {
      const u = (f % 16) * 0.5,
        j = Math.floor(u),
        a = u - j
      return path[j].map((v, k) => v + (path[(j + 1) % 8][k] - v) * a)
    }
    function draw(n, side) {
      const phase = (Math.PI * n) / 8,
        prep = n === 16,
        finish = n === 17
      const cycle = Math.sin(phase * 2)
      const hip = [0, prep ? 444 : finish ? 397 : 401 + 16 * cycle]
      const a = prep ? 0.53 : finish ? 0.11 : 0.32 + 0.036 * cycle
      const sh = [hip[0] + Math.sin(a) * 153, hip[1] - Math.cos(a) * 153]
      const swing = Math.cos(phase - 0.22)
      const arm = (z, bias) => [sh[0] + bias + 34 + 104 * z, sh[1] + 141 - z * 35 - z * z * 91]
      const p = {
        time: 0.24,
        side,
        hip,
        sh,
        a,
        pitch: prep ? 0.15 : finish ? -0.045 : 0.08 - 0.027 * cycle,
        hold: 0,
        open: 0.27,
        exert: 0,
        feet: prep
          ? [
              [102, 628],
              [-139, 628],
            ]
          : finish
            ? [
                [68, 628],
                [-67, 628],
              ]
            : [foot(n), foot(n + 8)],
        near: finish ? [sh[0] + 26, sh[1] + 166] : arm(prep ? -0.92 : -swing, -17),
        far: finish ? [sh[0] + 99, sh[1] + 133] : arm(prep ? 0.89 : swing, 30),
      }
      g.save()
      const left = n * w,
        top = side > 0 ? 0 : h
      g.beginPath()
      g.rect(left, top, w, h)
      g.clip()
      g.translate(left + 78, top + h - 3)
      g.scale(0.345, 0.345)
      g.translate(0, -649)
      g.lineJoin = 'round'
      g.lineCap = 'round'
      const art = artist(g, side)
      art.legs(p, 1)
      art.arm(p, true)
      art.chest(p)
      art.legs(p, 0)
      art.head(p)
      art.arm(p, false)
      g.restore()
    }
    for (const side of [1, -1]) for (let n = 0; n < 18; n++) draw(n, side)
    const proof = document.createElement('canvas')
    proof.width = 8 * 122
    proof.height = 2 * 146
    const p = proof.getContext('2d')
    p.fillStyle = '#182842'
    p.fillRect(0, 0, proof.width, proof.height)
    for (const [i, n] of [16, 0, 2, 4, 6, 9, 12, 17].entries())
      p.drawImage(c, n * w, 0, w, h * 2, i * 122, 0, 122, 292)
    return [c.toDataURL('image/webp', 0.925), proof.toDataURL()]
  }, ink)
  await mkdir('.test', { recursive: true })
  for (const [i, output] of ['public/stride.webp', '.test/stride.png'].entries()) {
    const data = Buffer.from(frames[i].split(',')[1], 'base64')
    await writeFile(output, data)
    console.log(output, data.length)
  }
} finally {
  await browser.close()
}
