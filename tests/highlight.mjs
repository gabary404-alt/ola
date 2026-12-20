import { chromium } from 'playwright'
import { preview } from 'vite'
import { Input, BufferSource, ALL_FORMATS } from 'mediabunny'
import { mkdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
await mkdir('.test', { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 4179, strictPort: true } })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 }, reducedMotion: 'reduce' })
  const issues = []
  page.on('pageerror', (e) => {
    issues.push(e.message)
    console.error(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(0, 200))
  })
  page.setDefaultTimeout(30000)
  await page.goto(server.resolvedUrls.local[0])
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  const shot = async (name) => {
    await page.waitForTimeout(270)
    await page.screenshot({ path: '.test/' + name + '.png' })
  }
  await click('Replay')
  await page.locator('.replay-stage canvas[data-ready]').waitFor()
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  page.on('requestfailed', (r) => {
    const url = new URL(r.url())
    if (url.protocol === 'http:' && r.failure()?.errorText !== 'net::ERR_ABORTED') issues.push(url.pathname)
  })
  await page.context().setOffline(true)
  await click('Highlight')
  await page.locator('.film-dialog button.primary:enabled').waitFor()
  await shot('highlight')
  const picture = page.waitForEvent('download')
  await click('Save picture')
  await (await picture).saveAs('.test/OLA-Example.png')
  const png = await readFile('.test/OLA-Example.png')
  assert.equal(png.readUInt32BE(16), 720)
  assert.equal(png.readUInt32BE(20), 1280)
  await page.setViewportSize({ width: 360, height: 800 })
  await shot('highlight-phone')
  const dialog = page.locator('.film-dialog')
  assert.ok(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
  await click('Make video · 20 sec')
  await click('Cancel export')
  await click('This round')
  await click('Make video · 4 sec')
  const link = page.getByRole('link', { name: 'Save video' })
  const check = async (duration, name) => {
    await link.or(dialog.getByRole('alert')).first().waitFor({ timeout: 145000 })
    if (!(await link.isVisible())) throw Error(await dialog.innerText())
    const media = page.locator('video')
    await page.waitForFunction(() => document.querySelector('video')?.readyState >= 2)
    const info = await media.evaluate((el) => ({
      duration: el.duration,
      width: el.videoWidth,
      height: el.videoHeight,
    }))
    assert.ok(Math.abs(info.duration - duration) < 0.15, 'unexpected duration ' + info.duration)
    assert.equal(info.width, 720)
    assert.equal(info.height, 1280)
    const waiting = page.waitForEvent('download')
    await link.click()
    const download = await waiting
    const ext = download.suggestedFilename().split('.').at(-1)
    const target = '.test/' + name + '.' + ext
    await download.saveAs(target)
    const bytes = await readFile(target)
    const input = new Input({ source: new BufferSource(bytes), formats: ALL_FORMATS })
    assert.ok(await input.getPrimaryVideoTrack())
    assert.ok(await input.getPrimaryAudioTrack())
    input.dispose()
    console.log(
      'Verified ' + target + ' · ' + bytes.length + ' bytes · ' + info.duration + 's · picture and sound',
    )
    await media.evaluate(async (el) => {
      el.muted = true
      el.currentTime = 1
      await el.play()
    })
    await page.waitForFunction(() => document.querySelector('video').currentTime > 1.22)
    await media.evaluate((el) => el.pause())
  }
  await check(4, 'OLA-Single')
  await shot('highlight-saved')
  await click('Back to options')
  await page.setViewportSize({ width: 1360, height: 900 })
  await click('Last 5 rounds')
  await click('Make video · 20 sec')
  await check(20, 'OLA-Example')
  await shot('highlight-long')
  await click('Close highlights')
  await click('History')
  assert.equal(await page.locator('.record').count(), 0)
  assert.deepEqual(issues, [])
  console.log('Offline poster, short and long video, cancel and history isolation passed.')
} finally {
  await browser.close()
  await server.close()
}
