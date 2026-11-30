#!/usr/bin/env node
/**
 * Visual QA harness — launches an ISOLATED headless Chromium (no conflict with
 * the user's running Chrome), drives the dev server, captures screenshots and
 * console errors for every route/viewport, and exercises interactive features.
 *
 * Usage:
 *   node scripts/visual-qa.mjs [--base http://localhost:5173] [--out qa-shots]
 *
 * Output: qa-shots/*.png + qa-shots/report.json (console errors, per-route status)
 */
import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const args = process.argv.slice(2)
const argOf = (name, dflt) => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : dflt
}
const BASE = argOf('--base', 'http://localhost:5173')
const OUT = argOf('--out', 'qa-shots')

const ROUTES = ['/', '/stack', '/projects/ci_pipeline', '/blog/docker_deep_dive']
const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 375, height: 812 },
]

mkdirSync(OUT, { recursive: true })
const report = { base: BASE, routes: {}, interactions: {}, consoleErrors: [] }

// Use the ms-playwright cached Chromium (build-pinned path) — no download needed,
// isolated from the user's running Chrome.
const CHROME_CANDIDATES = [
  `${process.env.HOME}/Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell`,
  `${process.env.HOME}/Library/Caches/ms-playwright/chromium-1208/chrome-mac-arm64/Chromium.app/Contents/MacOS/Chromium`,
]
const { existsSync } = await import('node:fs')
const executablePath = CHROME_CANDIDATES.find(existsSync)
const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) })
try {
  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } })
    const page = await ctx.newPage()
    page.on('console', (msg) => {
      if (msg.type() === 'error') report.consoleErrors.push({ viewport: vp.name, url: page.url(), text: msg.text().slice(0, 300) })
    })
    page.on('pageerror', (err) => {
      report.consoleErrors.push({ viewport: vp.name, url: page.url(), text: 'PAGEERROR: ' + String(err).slice(0, 300) })
    })

    // Pre-set boot-shown so screenshots capture the real UI, not the boot screen
    await ctx.addInitScript(() => sessionStorage.setItem('boot-shown', '1'))

    for (const route of ROUTES) {
      const key = `${vp.name}:${route}`
      try {
        const resp = await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 15000 })
        await page.waitForTimeout(600) // let animations settle
        const slug = route === '/' ? 'home' : route.replace(/\//g, '_').replace(/^_/, '')
        const file = join(OUT, `${vp.name}--${slug}.png`)
        await page.screenshot({ path: file, fullPage: false })
        report.routes[key] = { status: resp?.status(), screenshot: file, title: await page.title() }
      } catch (e) {
        report.routes[key] = { error: String(e).slice(0, 200) }
      }
    }

    // Interactions (desktop only)
    if (vp.name === 'desktop') {
      try {
        await page.goto(BASE + '/', { waitUntil: 'networkidle' })
        await page.keyboard.press(process.platform === 'darwin' ? 'Meta+k' : 'Control+k')
        await page.waitForTimeout(400)
        const paletteVisible = await page.locator('.command-palette').isVisible().catch(() => false)
        if (paletteVisible) {
          await page.keyboard.type('docker', { delay: 30 })
          await page.waitForTimeout(300)
          await page.screenshot({ path: join(OUT, 'desktop--palette-fuzzy.png') })
          const items = await page.locator('.command-palette-item').count()
          report.interactions.palette = { opened: true, fuzzyQuery: 'docker', results: items }
          await page.keyboard.press('Escape')
        } else {
          report.interactions.palette = { opened: false }
        }
      } catch (e) {
        report.interactions.palette = { error: String(e).slice(0, 200) }
      }

      // Theme toggle
      try {
        await page.goto(BASE + '/', { waitUntil: 'networkidle' })
        const toggle = page.locator('.theme-toggle, [aria-label*="theme" i]').first()
        if (await toggle.isVisible().catch(() => false)) {
          await toggle.click()
          await page.waitForTimeout(400)
          const theme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'))
          await page.screenshot({ path: join(OUT, 'desktop--light-mode.png') })
          report.interactions.themeToggle = { clicked: true, resultTheme: theme }
          await toggle.click() // restore
        } else {
          report.interactions.themeToggle = { found: false }
        }
      } catch (e) {
        report.interactions.themeToggle = { error: String(e).slice(0, 200) }
      }
    }

    await ctx.close()
  }
} finally {
  await browser.close()
}

writeFileSync(join(OUT, 'report.json'), JSON.stringify(report, null, 2))
const errCount = report.consoleErrors.length
console.log(`\n=== VISUAL QA REPORT ===`)
console.log(`routes: ${Object.keys(report.routes).length} captured`)
for (const [k, v] of Object.entries(report.routes)) console.log(`  ${v.error ? 'FAIL' : v.status} ${k} ${v.title ? '— ' + v.title : ''}${v.error ? ' — ' + v.error : ''}`)
console.log(`interactions: ${JSON.stringify(report.interactions)}`)
console.log(`console errors: ${errCount}`)
for (const e of report.consoleErrors.slice(0, 10)) console.log(`  [${e.viewport}] ${e.text}`)
console.log(`screenshots + report.json → ${OUT}/`)
process.exit(errCount > 0 ? 2 : 0)
