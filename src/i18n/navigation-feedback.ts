export const navigationStart = 'storefront:navigation-start'

export type NavigationTarget = 'blog' | 'page'

// Lists, tool switchers and the footer can expose dozens of destinations at
// once. Leave those requests to an actual visit or an explicit intent signal.
export function deferStorefrontPrefetch(href: string) {
  return /^\/(?:(?:fr|es)\/)?(?:products|categories|blog|solutions|cases)(?:[/?#]|$)/.test(href) ||
    /^\/(?:(?:fr|es)\/)?tools\/[^/?#]/.test(href) || href.startsWith('#') || href.startsWith('/#')
}

export function navigationTarget(href: string, current: URL): NavigationTarget | null {
  const next = new URL(href, current)
  if (next.origin !== current.origin || /^\/(?:admin|api)(?:\/|$)/.test(next.pathname)) return null
  if (next.pathname === current.pathname && next.search === current.search) return null
  return /^\/(?:(?:fr|es)\/)?blog\/?$/.test(next.pathname) ? 'blog' : 'page'
}
