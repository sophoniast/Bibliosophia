/**
 * Browser verification for map resilience.
 * Uses Puppeteer when available; exercises WebGL-on and WebGL-blocked paths.
 */
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const BASE = process.env.MAP_VERIFY_URL || 'http://127.0.0.1:4173'
const OUT = '/opt/cursor/artifacts'
fs.mkdirSync(OUT, { recursive: true })

async function loadPuppeteer() {
  try {
    return (await import('puppeteer')).default
  } catch {
    try {
      return (await import('puppeteer-core')).default
    } catch {
      return null
    }
  }
}

function findChrome() {
  const candidates = [
    process.env.PUPPETEER_EXECUTABLE_PATH,
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome-stable',
  ].filter(Boolean)
  return candidates.find((p) => fs.existsSync(p)) || null
}

async function withPage(browser, pathName, setup) {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (err) => errors.push(String(err)))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await setup?.(page)
  await page.setViewport({ width: 1280, height: 720 })
  await page.goto(`${BASE}${pathName}`, { waitUntil: 'networkidle0', timeout: 60000 })
  await page.waitForSelector('.map-page, .route-error, .journey-map, .journey-atlas', { timeout: 30000 })
  await new Promise((r) => setTimeout(r, 2500))
  return { page, errors }
}

const puppeteer = await loadPuppeteer()
if (!puppeteer) {
  console.error('SKIP: puppeteer not installed')
  process.exit(0)
}

const executablePath = findChrome()
const browser = await puppeteer.launch({
  headless: true,
  executablePath: executablePath || undefined,
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader-webgl',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--enable-unsafe-swiftshader',
  ],
})

const results = []

try {
  // Path A: WebGL via SwiftShader (may be full or optimized)
  {
    const { page, errors } = await withPage(browser, '/map')
    const recovery = await page.$('.route-error')
    const mapLocal = await page.$('.map-local-error')
    const canvas = await page.$('canvas.journey-map-canvas')
    const atlas = await page.$('.journey-atlas')
    const notice = await page.$('.map-mode-notice')
    const shot = path.join(OUT, 'map-webgl-swiftshader.png')
    await page.screenshot({ path: shot, fullPage: false })
    const hubOk = await page.$('.app-menu')
    results.push({
      name: 'swiftshader-map',
      recoveryMode: Boolean(recovery),
      mapLocalError: Boolean(mapLocal),
      hasCanvas: Boolean(canvas),
      hasAtlas: Boolean(atlas),
      hasNotice: Boolean(notice),
      hasMenu: Boolean(hubOk),
      pageErrors: errors.filter((e) => !/Download the React DevTools/i.test(e)),
      shot,
    })
    await page.close()
  }

  // Path B: WebGL blocked → must use 2D fallback, no Recovery Mode
  {
    const { page, errors } = await withPage(browser, '/map', async (page) => {
      await page.evaluateOnNewDocument(() => {
        const original = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function patchedGetContext(type, attrs) {
          if (String(type).toLowerCase().includes('webgl')) return null
          return original.call(this, type, attrs)
        }
      })
    })
    const recovery = await page.$('.route-error')
    const atlas = await page.$('.journey-atlas')
    const notice = await page.$('.map-mode-notice')
    const canvas = await page.$('canvas.journey-map-canvas')
    const shot = path.join(OUT, 'map-webgl-blocked-2d.png')
    await page.screenshot({ path: shot, fullPage: false })

    // Navigate Hub → Map → Reader → Map
    await page.click('a[href="/"]')
    await page.waitForSelector('.app-menu', { timeout: 15000 })
    await page.click('a[href="/map"]')
    await page.waitForSelector('.journey-atlas, canvas.journey-map-canvas, .map-local-error', { timeout: 20000 })
    await page.click('a[href="/reader"]')
    await page.waitForSelector('.app-menu', { timeout: 15000 })
    await page.click('a[href="/map"]')
    await page.waitForSelector('.journey-atlas, canvas.journey-map-canvas, .map-local-error', { timeout: 20000 })
    const stillRecovery = await page.$('.route-error')
    const stillAtlas = await page.$('.journey-atlas')

    results.push({
      name: 'webgl-blocked-fallback',
      recoveryMode: Boolean(recovery) || Boolean(stillRecovery),
      hasAtlas: Boolean(atlas) || Boolean(stillAtlas),
      hasNotice: Boolean(notice),
      hasCanvas: Boolean(canvas),
      pageErrors: errors.filter((e) => /Error creating WebGL|Bibliosophia route error/i.test(e)),
      shot,
    })
    await page.close()
  }
} finally {
  await browser.close()
}

const outPath = path.join(OUT, 'map-browser-verify.json')
fs.writeFileSync(outPath, JSON.stringify(results, null, 2))
console.log(JSON.stringify(results, null, 2))

const blocked = results.find((r) => r.name === 'webgl-blocked-fallback')
if (blocked?.recoveryMode) {
  console.error('FAIL: Recovery Mode appeared when WebGL was blocked')
  process.exit(1)
}
if (blocked && !blocked.hasAtlas) {
  console.error('FAIL: 2D atlas missing when WebGL blocked')
  process.exit(1)
}
console.log('Browser verification checks completed')
