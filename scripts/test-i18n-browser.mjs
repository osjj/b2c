// Local B2B acceptance. Choose a published tiered product and a public English-only product.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright'

const [base, publishedSlug, withheldSlug, output] = process.argv.slice(2)
assert(base && publishedSlug && withheldSlug, 'Usage: node scripts/test-i18n-browser.mjs <local-origin> <published-tiered-product-slug> <english-only-product-slug> [screenshot-directory]')
assert(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(base).hostname))
const product = '/products/' + encodeURIComponent(publishedSlug)
const browser = await chromium.launch()
if (output) await mkdir(output, { recursive: true })

async function verifyViewport(page, controls) {
  const boxes = await controls.evaluateAll(elements => elements.flatMap(element => {
    const r = element.getBoundingClientRect()
    if (!r.width || !r.height) return []
    const x = r.x + r.width / 2, y = r.y + r.height / 2
    return [{ label: element.innerText || element.getAttribute('aria-label'), inside: r.x >= -1 && r.right <= innerWidth + 1,
      visible: element.contains(document.elementFromPoint(x, y)) }]
  }))
  assert(boxes.length, 'No visible controls')
  assert(boxes.every(b => b.inside && b.visible), JSON.stringify(boxes))
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Horizontal overflow')
}

async function screenshot(page, name) {
  if (output) await page.screenshot({ path: path.join(output, name + '.png'), animations: 'disabled' })
}

try {
  for (const width of [1440, 390]) {
    const mobile = width === 390
    const context = await browser.newContext({ locale: 'fr-CA', viewport: { width, height: mobile ? 844 : 900 } })
    await context.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.origin === base || url.protocol === 'data:') return route.continue()
      return route.fulfill({ status: 204 })
    })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', err => errors.push(err.message))
    const menu = page.locator('button[aria-controls="new-home-mobile-menu"]')
    async function preferences() {
      if (mobile && await menu.getAttribute('aria-expanded') !== 'true') await menu.click()
    }
    const setCurrency = async value => {
      await preferences()
      await page.getByRole('combobox', { name: 'Devise', exact: true }).selectOption(value)
      await page.waitForFunction(v => document.documentElement.dataset.pageCurrency === v, value)
      if (mobile) await menu.click()
    }
    const res = await page.goto(base + '/fr' + product, { waitUntil: 'load' })
    assert.equal(res.status(), 200)
    await page.waitForFunction(() => document.documentElement.dataset.pageCurrency === 'EUR')
    await verifyViewport(page, page.locator('header a[aria-label]:visible, header button[aria-label]:visible, header nav > a:visible'))
    await screenshot(page, 'fr-product-' + width)
    if (mobile) {
      await menu.click()
      await verifyViewport(page, page.locator('#new-home-mobile-menu select:visible, #new-home-mobile-menu nav a:visible'))
      await screenshot(page, 'fr-menu-' + width)
      await menu.click()
    }
    const headline = page.locator('h1 + div').first()
    const euros = await headline.innerText()
    assert.match(euros, /€/)
    const tiers = page.locator('details').filter({ has: page.getByText('Prix unitaire', { exact: true }) })
    await tiers.locator('summary').click()
    await tiers.scrollIntoViewIfNeeded()
    const columns = await tiers.locator('.grid-cols-3').evaluateAll(rows => rows.map(row => {
      const c = [...row.children]
      return c.length === 3 && c.every(cell => cell.scrollWidth <= cell.clientWidth + 1)
    }))
    assert(columns.length >= 2 && columns.every(Boolean), 'Overflow or missing price tier columns: ' + columns)
    await screenshot(page, 'fr-tiers-' + width)
    await page.evaluate(() => window.scrollTo(0, 0))
    await setCurrency('USD')
    assert.match(await headline.innerText(), /\$/)
    await page.reload({ waitUntil: 'load' })
    await page.waitForFunction(() => document.documentElement.dataset.pageCurrency === 'USD')
    await setCurrency('EUR')
    assert.equal(await headline.innerText(), euros)
    await page.goto(base + '/products/' + encodeURIComponent(withheldSlug), { waitUntil: 'load' })
    await preferences()
    await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption('fr')
    await page.waitForURL(base + '/fr/products')
    assert.equal(await page.locator('html').getAttribute('lang'), 'fr')
    assert.deepEqual(errors, [])
    await context.close()
    console.log(width + 'px: header, tier columns, currency persistence and untranslated detail fallback passed.')
  }
} finally {
  await browser.close()
}
