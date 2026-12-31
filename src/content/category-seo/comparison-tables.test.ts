import assert from 'node:assert/strict'
import test from 'node:test'
import { categorySeoPages as en } from './en'
import { categorySeoPages as fr } from './fr'
import { categorySeoPages as es } from './es'

const priorityChildren = [
  'welding-gloves', 'cut-resistant-gloves', 'nitrile-coated-gloves',
  'safety-shoes', 'safety-boots', 'safety-rain-boots', 'flame-resistant-coveralls', 'disposable-coveralls',
  'safety-harness', 'safety-vests', 'hi-vis-workwear', 'half-face-respirators',
]

test('safety rain boots have a localized header and a separate bulk quote entry point', () => {
  for (const pages of [en, fr, es]) {
    const boots = pages['safety-rain-boots']
    assert.ok(boots.headingTitle && boots.heroDescription && boots.topSummary)
    assert.match(boots.metaTitle, /PVC.+S4.+S5/)
    assert.equal(boots.topSummary.ctaHref, '/quote?source=category-safety-rain-boots')
  }
})

for (const slug of priorityChildren) {
  test(`${slug} has equivalent, localized purchasing comparisons and a distinct quote source`, () => {
    const english = en[slug].comparisonTable
    const french = fr[slug].comparisonTable
    const spanish = es[slug].comparisonTable
    assert.ok(english && french && spanish)
    for (const localized of [french, spanish]) {
      assert.notEqual(localized.title, english.title)
      assert.notEqual(localized.intro, english.intro)
      assert.notEqual(localized.ctaLabel, english.ctaLabel)
      assert.equal(localized.guideHref, english.guideHref)
      assert.equal(localized.headers.length, english.headers.length)
      assert.equal(localized.rows.length, english.rows.length)
    }

    for (const table of [english, french, spanish]) {
      assert.ok(table.headers.length >= 3)
      assert.ok(table.rows.length >= 4)
      assert.ok(table.ctaLabel?.trim())
      assert.equal(table.ctaHref, `/quote?source=category-${slug}-comparison`)
      // The renderer keys headers by text and rows by the first cell.
      assert.equal(new Set(table.headers).size, table.headers.length)
      assert.equal(new Set(table.rows.map(row => row[0])).size, table.rows.length)
      for (const row of table.rows) {
        assert.equal(row.length, table.headers.length)
        assert.ok(row.every(cell => cell.trim()))
      }
    }
  })
}
