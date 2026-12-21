// Local B2B acceptance. Choose a published tiered product and a public English-only product.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright'

const rawArgs = process.argv.slice(2)
const localeArg = rawArgs.find(arg => arg.startsWith('--locale='))
const locale = localeArg ? localeArg.slice(9) : 'fr'
assert(locale === 'fr' || locale === 'es', 'Supported --locale values: fr, es')
const [base, publishedSlug, withheldSlug, output] = rawArgs.filter(arg => !arg.startsWith('--locale='))
assert(base && publishedSlug && withheldSlug, 'Usage: node scripts/test-i18n-browser.mjs [--locale=fr|es] <local-origin> <published-tiered-product-slug> <english-only-product-slug> [screenshot-directory]')
assert(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(base).hostname))
const localeConfig = locale === 'es'
  ? { browserLocale: 'es-MX', defaultCurrency: 'USD', alternateCurrency: 'EUR', currencyLabel: 'Moneda', unitPriceLabel: 'Precio unitario', defaultSymbol: /\$/, alternateSymbol: /€/ }
  : { browserLocale: 'fr-CA', defaultCurrency: 'EUR', alternateCurrency: 'USD', currencyLabel: 'Devise', unitPriceLabel: 'Prix unitaire', defaultSymbol: /€/, alternateSymbol: /\$/ }
const product = '/products/' + encodeURIComponent(publishedSlug)
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH })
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

// A link can remain clickable at its center while its text overlaps the next link.
async function verifySpanishNavigation(page) {
  const headerControls = page.locator('header[data-industrial-page] > div:first-child :is(a, button):visible')
  for (const width of [768, 769, 820, 880, 1023]) {
    await page.setViewportSize({ width, height: 900 })
    assert(await page.locator('button[aria-controls="new-home-mobile-menu"]').isVisible(), `${width}px: missing menu`)
    await verifyViewport(page, headerControls)
  }
  for (const width of [1024, 1080, 1119, 1120, 1231, 1232, 1280, 1359, 1360, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    const bounds = await page.locator('header[data-industrial-page] > div:first-child > nav').evaluate(async nav => {
      const links = [...nav.children].map(item => item.matches('a') ? item : item.querySelector('a'))
      nav.getBoundingClientRect()
      await document.fonts.ready
      return links.map(link => {
        const text = document.createRange()
        text.selectNodeContents(link)
        const { left, right } = text.getBoundingClientRect()
        const button = link.parentElement.querySelector(':scope > button')?.getBoundingClientRect()
        return { label: link.innerText, left, right: Math.max(right, button?.right ?? 0) }
      })
    })
    assert.equal(bounds.length, 6)
    for (const [i, item] of bounds.entries()) {
      assert(item.right > item.left, `${width}px: missing ${item.label}`)
      if (i) assert(item.left - bounds[i - 1].right >= 6,
        `${width}px: insufficient space between ${bounds[i - 1].label} and ${item.label}`)
    }
    await verifyViewport(page, headerControls)
  }
}

try {
  for (const width of [1440, 390]) {
    const mobile = width === 390
    const context = await browser.newContext({ locale: localeConfig.browserLocale, viewport: { width, height: mobile ? 844 : 900 } })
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
      await page.getByRole('combobox', { name: localeConfig.currencyLabel, exact: true }).selectOption(value)
      await page.waitForFunction(v => document.documentElement.dataset.pageCurrency === v, value)
      if (mobile) await menu.click()
    }
    const res = await page.goto(base + '/' + locale + product, { waitUntil: 'load' })
    assert.equal(res.status(), 200)
    await page.waitForFunction(v => document.documentElement.dataset.pageCurrency === v, localeConfig.defaultCurrency)
    if (!mobile && locale === 'es') await verifySpanishNavigation(page)
    await verifyViewport(page, page.locator('header a[aria-label]:visible, header button[aria-label]:visible, header nav > a:visible'))
    await screenshot(page, locale + '-product-' + width)
    if (mobile) {
      await menu.click()
      await verifyViewport(page, page.locator('#new-home-mobile-menu select:visible, #new-home-mobile-menu nav a:visible'))
      await screenshot(page, locale + '-menu-' + width)
      await menu.click()
    }
    const headline = page.locator('h1 + div').first()
    const defaultPriceText = await headline.innerText()
    assert.match(defaultPriceText, localeConfig.defaultSymbol)
    const tiers = page.locator('details').filter({ has: page.getByText(localeConfig.unitPriceLabel, { exact: true }) })
    await tiers.locator('summary').click()
    await tiers.scrollIntoViewIfNeeded()
    const columns = await tiers.locator('.grid-cols-3').evaluateAll(rows => rows.map(row => {
      const c = [...row.children]
      return c.length === 3 && c.every(cell => cell.scrollWidth <= cell.clientWidth + 1)
    }))
    assert(columns.length >= 2 && columns.every(Boolean), 'Overflow or missing price tier columns: ' + columns)
    await screenshot(page, locale + '-tiers-' + width)
    await page.evaluate(() => window.scrollTo(0, 0))
    await setCurrency(localeConfig.alternateCurrency)
    assert.match(await headline.innerText(), localeConfig.alternateSymbol)
    await page.reload({ waitUntil: 'load' })
    await page.waitForFunction(v => document.documentElement.dataset.pageCurrency === v, localeConfig.alternateCurrency)
    await setCurrency(localeConfig.defaultCurrency)
    assert.equal(await headline.innerText(), defaultPriceText)
    await page.goto(base + '/products/' + encodeURIComponent(withheldSlug), { waitUntil: 'load' })
    await preferences()
    await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption(locale)
    await page.waitForURL(base + '/' + locale + '/products')
    assert.equal(await page.locator('html').getAttribute('lang'), locale)
    assert.deepEqual(errors, [])
    await context.close()
    console.log(`[${locale}] ` + width + 'px: header, tier columns, currency persistence and untranslated detail fallback passed.')
  }
} finally {
  await browser.close()
}
