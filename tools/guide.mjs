import { chromium } from 'playwright'
import { preview } from 'vite'
import { Resvg } from '@resvg/resvg-js'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

mkdirSync('release', { recursive: true })
const icon = new Resvg(readFileSync('public/mark.svg'), { fitTo: { mode: 'width', value: 512 } })
writeFileSync('release/Mark-Zero-Icon.png', icon.render().asPng())
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 928 } })
  await page.clock.setFixedTime(new Date('2026-12-26T09:10:00'))
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/')
  await page.locator('.hero').waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'release/Mark-Zero.png' })
  let html = readFileSync('docs/guide.html', 'utf8')
  for (const [asset, mime] of [
    ['node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2', 'font/woff2'],
    ['public/valley.png', 'image/png'],
    ['public/mark.svg', 'image/svg+xml'],
    ['release/Mark-Zero.png', 'image/png'],
  ])
    html = html.replaceAll(
      '../' + asset,
      'data:' + mime + ';base64,' + readFileSync(asset).toString('base64'),
    )
  await page.setContent(html)
  await page.emulateMedia({ media: 'print' })
  if (process.argv[2]) {
    const digest = createHash('sha256').update(readFileSync(process.argv[2])).digest('hex')
    await page.locator('#digest').evaluate((el, digest) => (el.textContent = digest), digest)
  }
  await page.evaluate(() => document.fonts.ready)
  assert.ok(await page.evaluate(() => [...document.images].every((img) => img.naturalWidth > 0)))
  const room = await page
    .locator('article')
    .evaluateAll((articles) =>
      articles.map((a) =>
        Math.round(
          a.querySelector('footer').getBoundingClientRect().top -
            a.querySelector('footer').previousElementSibling.getBoundingClientRect().bottom,
        ),
      ),
    )
  console.log('Space above footers:', room)
  assert.ok(
    room.every((gap) => gap >= 12),
    'Guide overflow',
  )
  await page.pdf({
    path: 'release/Mark-Zero-Guide.pdf',
    printBackground: true,
    preferCSSPageSize: true,
    tagged: true,
  })
} finally {
  await browser.close()
  await server.close()
}
