export const navigationStart = 'storefront:navigation-start'

export type NavigationTarget = 'blog' | 'page'

export function navigationTarget(href: string, current: URL): NavigationTarget | null {
  const next = new URL(href, current)
  if (next.origin !== current.origin || /^\/(?:admin|api)(?:\/|$)/.test(next.pathname)) return null
  if (next.pathname === current.pathname && next.search === current.search) return null
  return /^\/(?:fr\/)?blog\/?$/.test(next.pathname) ? 'blog' : 'page'
}
