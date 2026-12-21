import createMiddleware from 'next-intl/middleware'
import type { NextAuthRequest } from 'next-auth'
import type { NextFetchEvent, NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { routing } from './i18n/routing'
import { auth } from './lib/auth'

const PRIMARY_HOST = 'www.laifappe.com'
const LEGACY_HOSTS = new Set(['laifappe.com'])
const localize = createMiddleware(routing)
const reserved = /^\/(?:admin|api|_next|downloads|fonts|homepage)(?:\/|$)/
const staticFile = /\/[^/]+\.[^/]+$/
const gone = new Set([
  '/us', '/us/cases', '/us/news', '/us/store', '/sustainability', '/shipping', '/$',
  '/products/wireless-keyboard-touch-id-numeric-keypad',
])

const nonDefaultPrefixPattern = /^\/(fr|es)(?=\/|$)/
const localizedAccountPattern = /^\/(?:(?:fr|es)\/)?(?:account(?:\/|$)|login$|register$)/

// Select Auth.js's proxy overload, which receives a fetch event rather than route params.
type AccountProxy = (request: NextAuthRequest, event: NextFetchEvent) => NextResponse
function localizeAccount(request: NextRequest, event: NextFetchEvent) {
  // Auth.js replaces the callback request origin with AUTH_URL. Locale rewrites
  // must use the original request so they stay internal behind a reverse proxy.
  const routeAccount: AccountProxy = ({ auth: session }) => {
    const url = new URL(request.url)
    const matchedPrefix = url.pathname.match(nonDefaultPrefixPattern)
    const prefix = matchedPrefix ? `/${matchedPrefix[1]}` : ''
    const path = url.pathname.slice(prefix.length)
    if (!session && (path === '/account' || path.startsWith('/account/'))) {
      const login = new URL(prefix + '/login', url)
      login.searchParams.set('callbackUrl', url.pathname + url.search)
      return NextResponse.redirect(login)
    }
    if (session && (path === '/login' || path === '/register')) {
      const callback = url.searchParams.get('callbackUrl')
      if (callback && callback.startsWith('/') && !callback.startsWith('//') && !callback.includes('\\')) {
        return NextResponse.redirect(new URL(callback, url))
      }
      return NextResponse.redirect(new URL(prefix || '/', url))
    }
    return localize(request)
  }
  return auth(routeAccount)(request, event)
}

export function proxy(request: NextRequest, event: NextFetchEvent) {
  const hostname = request.headers.get('host')?.split(':')[0].toLowerCase() ?? request.nextUrl.hostname

  if (LEGACY_HOSTS.has(hostname)) {
    const redirectUrl = request.nextUrl.clone()
    redirectUrl.hostname = PRIMARY_HOST
    redirectUrl.protocol = 'https'
    redirectUrl.port = ''

    return NextResponse.redirect(redirectUrl, 301)
  }

  const { pathname } = request.nextUrl
  if (reserved.test(pathname) || pathname === '/64ed91cec851465284885c31057269f1.txt' || staticFile.test(pathname)) {
    return NextResponse.next()
  }

  if (pathname === '/en' || pathname.startsWith('/en/')) {
    const url = new URL(request.url)
    url.pathname = pathname.slice(3) || '/'
    return NextResponse.redirect(url, 301)
  }

  if (gone.has(pathname)) {
    return new NextResponse('<!doctype html><html lang="en"><head><meta name="robots" content="noindex"><title>410 Gone</title></head><body><h1>410 Gone</h1><p>This page has been permanently removed.</p></body></html>', {
      status: 410, headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex' },
    })
  }
  if (localizedAccountPattern.test(pathname)) {
    return localizeAccount(request, event)
  }
  return localize(request)
}

export const config = {
  // Next clones matched bodies up to 10 MiB. Let only this authenticated endpoint
  // stream and enforce its own multipart limit, leaving all other paths unchanged.
  matcher: '/((?!api/admin/certificates/?$).*)',
}
