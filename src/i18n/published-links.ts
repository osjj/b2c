const contentDetail = /^\/(?:products|categories|blog|solutions|cases)\/.+/

export function canShowStorefrontLink(href: string, published: ReadonlySet<string>) {
  if (!href.startsWith('/') || href.startsWith('//')) return true
  const url = new URL(href, 'https://storefront.invalid')
  const path = url.pathname.replace(/^\/(?:fr|es)(?=\/|$)/, '').replace(/\/$/, '')
  const page = Number(url.searchParams.get('page'))
  if (Number.isSafeInteger(page) && page > 1 && (path === '/products' || path === '/blog' || path.startsWith('/categories/'))) {
    return published.has(path + '?page=' + page)
  }
  return !contentDetail.test(path) || published.has(path)
}
