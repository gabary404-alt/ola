import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
const preview = process.argv.includes('--proof'),
  draft = process.argv.includes('--draft')
const app = await createServer({
  server: { hmr: false, watch: null, host: '127.0.0.1', port: 4197, strictPort: false, open: false },
})
await app.listen()
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage()
  page.on('console', (m) => {
    if (m.type() === 'log' || m.type() === 'error') console.log(m.text().slice(0, 160))
  })
  await page.goto(app.resolvedUrls.local[0])
  const [still, movie] = await page.evaluate(
    async (proof) => {
      document.body.replaceChildren()
      const { shoot } = await import('/scripts/downpour.mjs')
      return shoot(proof)
    },
    preview ? 'proof' : draft ? 'draft' : 'film',
  )
  const bytes = (uri) => Buffer.from(uri.split(',')[1], 'base64')
  await mkdir('.test', { recursive: true })
  await writeFile(preview ? '.test/proof.jpg' : draft ? '.test/wet.jpg' : 'public/glance.jpg', bytes(still))
  if (movie) await writeFile(draft ? '.test/wet.mp4' : 'public/glance.mp4', bytes(movie))
} finally {
  await browser.close()
  await app.close()
}
