const contentDetail = /^\/(?:products|categories|blog|solutions|cases)\/.+/

export function canShowStorefrontLink(href: string, published: ReadonlySet<string>) {
  const path = href.split(/[?#]/, 1)[0].replace(/^\/fr(?=\/|$)/, '').replace(/\/$/, '')
  return !contentDetail.test(path) || published.has(path)
}
