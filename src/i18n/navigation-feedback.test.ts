import assert from 'node:assert/strict'
import test from 'node:test'
import { deferStorefrontPrefetch, navigationTarget } from './navigation-feedback'

const home = new URL('https://www.laifappe.com/')
const blog = new URL('/blog', home)

test('catalog grids, tools, pagination and fragments wait for intent without affecting other links', () => {
  for (const href of ['/products', '/products/glove', '/categories/body-protection/rainwear',
    '/fr/blog?page=2', '/es/products?a=b', '/es/tools/ppe-logo-preview', '/solutions?scene=construction', '/cases/contract', '/tools/size-guide',
    '/fr/tools/ppe-calculator#results', '#articles', '/#home-quote-form']) {
    assert.equal(deferStorefrontPrefetch(href), true, href)
  }
  for (const href of ['/tools', '/contact', '/about', '/blogger', 'https://example.com/products']) {
    assert.equal(deferStorefrontPrefetch(href), false, href)
  }
})

test('the Blog preview is scoped to the localized listing and pagination', () => {
  assert.equal(navigationTarget('/blog#industry-solutions', home), 'blog')
  assert.equal(navigationTarget('/fr/blog', home), 'blog')
  assert.equal(navigationTarget('/es/blog?page=2', home), 'blog')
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
