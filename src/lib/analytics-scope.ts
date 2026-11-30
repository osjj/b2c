function isAdminPath(pathname: string) {
  return pathname === '/admin' || pathname.startsWith('/admin/')
}

export function isAnalyticsExcludedLocation({
  pathname,
  search,
  origin,
}: Pick<URL, 'pathname' | 'search' | 'origin'>): boolean {
  if (isAdminPath(pathname)) return true
  if (pathname !== '/login' && pathname !== '/login/') return false

  const callback = new URLSearchParams(search).get('callbackUrl')
  if (!callback) return false

  try {
    const destination = new URL(callback, origin)
    return destination.origin === origin && isAdminPath(destination.pathname)
  } catch {
    return false
  }
}
