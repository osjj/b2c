import assert from 'node:assert/strict'
import test from 'node:test'
import { navigationTarget } from './navigation-feedback'

const home = new URL('https://www.laifappe.com/')
const blog = new URL('/blog', home)

test('the Blog preview is scoped to the localized listing and pagination', () => {
  assert.equal(navigationTarget('/blog#industry-solutions', home), 'blog')
  assert.equal(navigationTarget('/fr/blog', home), 'blog')
  assert.equal(navigationTarget('?page=2', blog), 'blog')
  assert.equal(navigationTarget('/fr/blog/article', blog), 'page')
  assert.equal(navigationTarget('/categories/foot-protection', blog), 'page')
})

test('in-page, external and admin links do not display storefront navigation feedback', () => {
  for (const href of ['#articles', '/blog#industry-solutions', '/blog', 'mailto:info@example.com',
    'https://example.com/blog', '/admin/blog', '/api/example']) {
    assert.equal(navigationTarget(href, blog), null, href)
  }
})
