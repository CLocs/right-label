import { chromium } from 'playwright-core'
import { fileURLToPath } from 'node:url'
// Usage: npm run build:single && node scripts/screenshots.mjs
// Set CHROME_PATH to your Chrome or Edge executable if it isn't found.
const url = process.argv[2] ?? new URL('../dist-single/index.html', import.meta.url).href
const out = process.argv[3] ?? fileURLToPath(new URL('../screenshots', import.meta.url))
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, channel: process.env.CHROME_PATH ? undefined : 'chrome', args: ['--no-sandbox'] })
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const snap = async (name) => { await page.waitForTimeout(300); await page.screenshot({ path: `${out}/${name}.png` }) }
await page.goto(url + '#lookup')
await page.waitForTimeout(800)
await page.fill('#q', 'air fryer')
await snap('1b-exploded-view-air-fryer')
await page.fill('#q', 'hybrid')
await snap('1-look-up-product')
await page.click('li button:has-text("RAV4 Hybrid XLE")')
await snap('2-load-comparison')
await page.click('button[aria-expanded]:has-text("Engine / Hybrid system")')
await page.evaluate(() => window.scrollTo(0, document.getElementById('breakdown').getBoundingClientRect().top + scrollY - 110))
await snap('2b-component-breakdown')
await page.evaluate(() => { location.hash = 'simplify' })
await snap('3-simple-metrics')
await page.evaluate(() => { location.hash = 'recommend' })
await snap('4-sort-by-recommended')
// Re-prioritize: comfort first, price switched off.
for (let i = 0; i < 2; i++) await page.click('button[aria-label="Move Cabin comfort up"]')
await page.click('button[aria-label="Count Price"]')
await snap('4b-reprioritized')
await page.selectOption('select', 'priceLow')
await snap('4c-resorted-by-price')
// Kitchen tools: a sourced, still-unverified look-alike pair.
await page.evaluate(() => { location.hash = 'lookup' })
await page.fill('#q', 'mandoline')
await snap('5-mandoline-look-up')
await page.click('li button:has-text("Rapid-Prep")')
await page.click('button[aria-expanded]:has-text("Thickness control")')
await page.evaluate(() => window.scrollTo(0, document.getElementById('breakdown').getBoundingClientRect().top + scrollY - 110))
await snap('5b-mandoline-sources')
console.log(errors.length ? errors : 'no page errors')
await browser.close()
