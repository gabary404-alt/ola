import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { preview } from 'vite'
await mkdir('.test', { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 4185, strictPort: true } })
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const errors = []
try {
  const context = await browser.newContext({
    viewport: { width: 1366, height: 850 },
    serviceWorkers: 'block',
    hasTouch: true,
  })
  await context.route('**/*', (route) =>
    route.request().url().startsWith(url) ? route.continue() : route.abort(),
  )
  const page = await context.newPage()
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(60000)
  const button = (name) => page.getByRole('button', { name, exact: true }).first()
  const click = (name) => button(name).click()
  const amount = page.getByRole('spinbutton', { name: 'Fixed reps' })
  const panel = page.locator('dialog.club')
  const shot = async (n) => {
    await page.waitForTimeout(200)
    await page.screenshot({ path: '.test/race-' + n + '.png' })
  }
  const resize = (width, height) => page.setViewportSize({ width, height })
  const mark = async () => {
    await page.waitForTimeout(240)
    await button('Mark rep').tap()
  }
  await page.goto(url)
  await button('Race your reps').waitFor()
  const stops = async () => {
    await mark()
    await mark()
    await mark()
    await button('Save as next rival').waitFor()
  }
  const keyScript = () =>
    Object.keys(localStorage).find((k) => k.startsWith('ola-race:guest:') && k.endsWith(':3'))
  const within = async () => {
    const sizes = await panel.evaluate((el) => [
      el.scrollWidth,
      el.clientWidth,
      document.documentElement.scrollWidth,
      window.innerWidth,
    ])
    assert.ok(sizes[0] <= sizes[1] + 1 && sizes[2] <= sizes[3] + 1, 'overflow ' + sizes)
  }
  await resize(320, 640)
  await page.locator('.banner').scrollIntoViewIfNeeded()
  await shot('card')
  await resize(1366, 850)
  await click('Race your reps')
  await within()
  for (const n of [0, 101, 2.1]) {
    await amount.fill(String(n))
    assert.ok(await button('Start timer').isDisabled())
  }
  await amount.fill('3')
  await resize(375, 812)
  await within()
  await click('Start timer')
  await mark()
  await click('Undo last rep')
  assert.match(await page.locator('.rep-announcer').textContent(), /^0 of 3/)
  await button('Mark rep').press('Space')
  assert.match(await page.locator('.rep-announcer').textContent(), /^1 of 3/)
  await mark()
  await mark()
  await click('Undo last rep')
  assert.match(await page.locator('.rep-announcer').textContent(), /^2 of 3/)
  await mark()
  assert.equal(await page.evaluate(keyScript), undefined)
  await click('Save as next rival')
  await page.locator('.race-saved').waitFor()
  const key = await page.evaluate(keyScript)
  const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
  assert.equal(saved.splits.length, 3)
  assert.equal(saved.time, saved.splits.at(-1))
  assert.ok(saved.time > saved.splits[1] && saved.splits[1] > saved.splits[0] && saved.splits[0] > 0)
  console.log('Tap, keyboard, undo and explicit save passed')
  await click('Close panel')
  await click('Use dark mode')
  await click('Race your reps')
  await amount.fill('3')
  await page
    .locator('.track-other')
    .getByText(/Ghost.*0\/3/)
    .waitFor()
  await click('Start timer')
  await page.evaluate(() => {
    const date = Date.now.bind(Date)
    Date.now = () => date() - 3600000
  })
  await mark()
  await page.locator('.track-gap').waitFor()
  await shot('gap')
  await mark()
  await mark()
  await page.locator('.splits summary').click()
  assert.equal(await page.locator('.splits tbody tr').count(), 3)
  assert.equal(await page.locator('.splits tbody tr:first-child td').count(), 3)
  assert.doesNotMatch(await panel.innerText(), /NaN|Invalid Date|\b0\.0 s (?:faster|slower)/)
  await within()
  await shot('comparison')
  assert.match(await page.locator('.track-other').innerText(), /3\/3/)
  assert.equal(
    await panel.locator('.race-verdict b').evaluate((el) => getComputedStyle(el).color),
    'rgb(166, 154, 255)',
  )
  await click('Replay race')
  await button('End replay').waitFor()
  assert.ok(await button('Save as next rival').isDisabled())
  await button('Replay race').waitFor()
  await page.waitForTimeout(300)
  assert.equal(await page.locator('.duel-track').getAttribute('data-frozen'), 'true')
  await click('Save as next rival')
  await page.locator('.race-saved').waitFor()
  assert.ok(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).time > 0, key))
  await click('Reset timer')
  await click('Start timer')
  const sibling = await context.newPage()
  await sibling.goto(url + 'glance.jpg')
  const newer = { date: 1780000000000, time: 4500, splits: [1000, 2500, 4500] }
  await sibling.evaluate(([k, o]) => localStorage.setItem(k, JSON.stringify(o)), [key, newer])
  await sibling.close()
  await stops()
  await click('Save as next rival')
  await panel.getByText(/saved rival changed/).waitFor()
  assert.deepEqual(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key), newer)
  await click('Reset timer')
  assert.match(await page.locator('.track-other').textContent(), /4\.5 s/)
  console.log('Clock rollback, split replay and concurrent change passed')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await resize(320, 640)
  await within()
  await click('Start timer')
  await stops()
  assert.equal(await button('Replay race').count(), 0)
  assert.equal(await page.locator('.duel-track').getAttribute('data-frozen'), 'true')
  await page.locator('.splits summary').click()
  await within()
  await page.evaluate(() => {
    const set = Storage.prototype.setItem
    Storage.prototype.setItem = function (k, v) {
      if (k.startsWith('ola-race:')) throw new DOMException('Full', 'QuotaExceededError')
      return set.call(this, k, v)
    }
    window.restore = () => (Storage.prototype.setItem = set)
  })
  await click('Save as next rival')
  await panel.getByText('Unable to save', { exact: false }).waitFor()
  assert.deepEqual(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key), newer)
  await page.evaluate(() => window.restore())
  await click('Save as next rival')
  await page.locator('.race-saved').waitFor()
  await click('Close panel')
  await page.evaluate((k) => localStorage.setItem(k, '{}'), key)
  await click('Race your reps')
  await amount.fill('3')
  assert.match(await page.locator('.track-other').innerText(), /first round/i)
  assert.doesNotMatch(await panel.innerText(), /NaN|Invalid Date/)
  await click('Close panel')
  await page.evaluate(
    (k) => localStorage.setItem(k, JSON.stringify({ time: 3200, date: 1780000000000 })),
    key,
  )
  await click('Race your reps')
  await amount.fill('3')
  const legacy = await page.locator('.track-other').textContent()
  assert.match(legacy, /3\.2 s/)
  assert.doesNotMatch(legacy, /\/3/)
  await click('Close panel')
  await click('Run pace')
  await page.getByRole('spinbutton', { name: 'Distance (km)' }).fill('1.001')
  assert.ok(await button('Start timer').isDisabled())
  console.log('Reduced motion, denied writes, legacy totals, invalid input and narrow viewport passed')
  assert.deepEqual(errors, [])
  console.log('Rep race passed')
} finally {
  await browser.close()
  await server.close()
}
