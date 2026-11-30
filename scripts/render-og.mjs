#!/usr/bin/env node
/**
 * Renders public/og-image.png (1200×630) — the social preview card.
 * Every fact and the mini graph come from src/data/content.ts via src/vault/.
 * Uses the locally installed Chrome through playwright-core (no network).
 *
 *   node scripts/render-og.mjs
 */
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const tmp = mkdtempSync(join(tmpdir(), 'og-'))

// 1. Bundle a tiny entry that exposes the derived data.
const entry = join(tmp, 'entry.ts')
writeFileSync(
  entry,
  `export { VAULT, TAG_LIST } from ${JSON.stringify(join(root, 'src/vault/notes.ts'))}
   export { getGraph, placeNodes } from ${JSON.stringify(join(root, 'src/vault/graph.ts'))}
   export { FRONTMATTER, TAGS, HERO_TITLE } from ${JSON.stringify(join(root, 'src/data/content.ts'))}`
)
const outfile = join(tmp, 'data.mjs')
await build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', outfile, logLevel: 'warning' })
const d = await import(pathToFileURL(outfile).href)

const fm = Object.fromEntries(d.FRONTMATTER.map((f) => [f.key, f.value]))
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// 2. Mini graph from the real layout.
const G = { w: 470, h: 470 }
const model = d.getGraph(true)
const pos = d.placeNodes(model, G.w, G.h)
const tone = { profile: '#13b059', stack: '#108cb9', project: '#d04809', blog: '#a867e5', tag: '#6e6e74' }
const edges = model.edges
  .map((e) => {
    const a = pos.get(e.a), b = pos.get(e.b)
    return `<line x1="${a.px}" y1="${a.py}" x2="${b.px}" y2="${b.py}" stroke="#26262c" stroke-width="1.2"/>`
  })
  .join('')
const nodes = [...pos.values()]
  .map((n) =>
    n.kind === 'folder'
      ? `<circle cx="${n.px}" cy="${n.py}" r="${n.r}" fill="#030303" stroke="${tone[n.tone]}" stroke-width="2.5"/>`
      : `<circle cx="${n.px}" cy="${n.py}" r="${n.r}" fill="${tone[n.tone]}" stroke="#030303" stroke-width="2"/>`
  )
  .join('')

const font = (pkg, file) => pathToFileURL(join(root, 'node_modules/@fontsource-variable', pkg, 'files', file)).href
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:JBM;font-weight:100 900;src:url(${font('geist-mono', 'geist-mono-latin-wght-normal.woff2')})}
@font-face{font-family:Inter;font-weight:100 900;src:url(${font('geist', 'geist-latin-wght-normal.woff2')})}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#030303;color:#e0e0e0;font-family:JBM,monospace;overflow:hidden;position:relative;
  background-image:linear-gradient(to right,#0c0c0f 1px,transparent 1px),linear-gradient(to bottom,#0c0c0f 1px,transparent 1px);background-size:100px 100px}
.bar{position:absolute;left:0;right:0;top:0;height:44px;border-bottom:1px solid #1f1f24;background:#080808;display:flex;align-items:center;gap:10px;padding:0 22px;font-size:15px;color:#8c8c8c}
.bar b{color:#fff;font-weight:400}.dot{width:8px;height:8px;border-radius:50%;background:#00ff9f;box-shadow:0 0 10px #00ff9f88}
.main{position:absolute;left:72px;top:118px;width:600px}
.kick{font-size:16px;letter-spacing:.18em;text-transform:uppercase;color:#8c8c8c}
h1{margin-top:18px;font-weight:400;font-size:78px;letter-spacing:.08em;line-height:1.05;color:#00ff9f}
h1 span{opacity:.55}
.props{margin-top:30px;font-size:21px;line-height:1.75}
.props .k{color:#00cfff;display:inline-block;width:150px}.props .q{color:#8c8c8c}
.tags{margin-top:30px;display:flex;flex-wrap:wrap;gap:10px}
.tag{font-size:17px;padding:6px 14px;border-radius:99px;border:1px solid #12404c;background:#00cfff12;color:#a6a6a6}.tag i{font-style:normal;color:#00cfff}
.graph{position:absolute;right:40px;top:96px;width:${G.w}px;height:${G.h}px;border:1px solid #1f1f24;border-radius:14px;background:radial-gradient(circle at 50% 46%,#00ff9f0d,transparent 62%),#030303}
.foot{position:absolute;left:0;right:0;bottom:0;height:40px;border-top:1px solid #1f1f24;background:#080808;display:flex;align-items:center;justify-content:flex-end;gap:26px;padding:0 24px;font-size:14px;color:#8c8c8c}
</style></head><body>
<div class="bar"><span class="dot"></span><b>${esc(d.VAULT.title)}</b> / profile.md</div>
<div class="main">
  <div class="kick">~/vault · profile.md</div>
  <h1>${esc(d.HERO_TITLE)}<span>_</span></h1>
  <div class="props">
    <div><span class="k">role:</span><span class="q">"</span>${esc(fm.role)}<span class="q">"</span></div>
    <div><span class="k">focus:</span><span class="q">"</span>${esc(fm.focus)}<span class="q">"</span></div>
    <div><span class="k">location:</span><span class="q">"</span>${esc(fm.location)}<span class="q">"</span></div>
  </div>
  <div class="tags">${d.TAGS.map((t) => `<span class="tag"><i>#</i>${esc(t)}</span>`).join('')}</div>
</div>
<svg class="graph" viewBox="0 0 ${G.w} ${G.h}" xmlns="http://www.w3.org/2000/svg">${edges}${nodes}</svg>
<div class="foot"><span>${d.VAULT.notes} notes</span><span>${d.VAULT.tags} tags</span><span>graph ${model.nodes.length} nodes · ${model.edges.length} links</span></div>
</body></html>`

const htmlPath = join(tmp, 'og.html')
writeFileSync(htmlPath, html)

// 3. Screenshot.
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  await page.goto(pathToFileURL(htmlPath).href)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: join(root, 'public', 'og-image.png') })
  console.log('wrote public/og-image.png')
} finally {
  await browser.close()
  rmSync(tmp, { recursive: true, force: true })
}
