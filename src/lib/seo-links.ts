import { isNonDefaultLocale, type Locale } from '@/i18n/routing'
import { storefrontStaticPaths } from './storefront-static-paths'

const INTERNAL_URL_BASE = 'https://internal.laifappe'
const MAX_ATTRIBUTION_SOURCE_LENGTH = 80
const ATTRIBUTION_MAX_AGE_MS = 30 * 60 * 1000

export const ATTRIBUTION_STORAGE_KEY = 'laifappe:last-internal-attribution'

export type InternalAttributionLink = {
  href: string
  source?: string
}

type StoredAttribution = {
  source: string
  capturedAt: number
}

export function normalizeAttributionSource(source?: string | null): string | undefined {
  if (!source) return undefined

  const normalized = source
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9._:-]/g, '')
    .slice(0, MAX_ATTRIBUTION_SOURCE_LENGTH)

  return normalized || undefined
}

function parseInternalHref(href: string): URL | undefined {
  const path = href.trim()
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) return
  try {
    const url = new URL(path.replace(/&amp;/gi, '&'), INTERNAL_URL_BASE)
    return url.origin === INTERNAL_URL_BASE ? url : undefined
  } catch {
    return undefined
  }
}

export function normalizeInternalAttributionLink(
  href: string,
  fallbackSource?: string,
): InternalAttributionLink {
  const parsed = parseInternalHref(href)
  if (!parsed) return { href }

  const source = normalizeAttributionSource(parsed.searchParams.get('source')) ?? normalizeAttributionSource(fallbackSource)
  if (parsed.searchParams.has('source')) parsed.searchParams.delete('source')
  return { href: parsed.pathname + parsed.search + parsed.hash, ...(source ? { source } : {}) }
}

export interface RichTextLinkContext {
  locale?: Locale
  publishedFrPaths?: ReadonlySet<string>
  publishedLocalePaths?: ReadonlySet<string>
}

export function localizeRichTextLink(href: string, { locale = 'en', publishedFrPaths, publishedLocalePaths }: RichTextLinkContext) {
  const link = normalizeInternalAttributionLink(href)
  const url = parseInternalHref(link.href)
  if (!isNonDefaultLocale(locale) || !url) return link
  const publishedPaths = publishedLocalePaths ?? publishedFrPaths
  const path = url.pathname.replace(/^\/(?:en|fr|es)(?=\/|$)/, '') || '/'
  const logical = path.replace(/\/$/, '') || '/'
  const suffix = (link.href.match(/[?#][\s\S]*$/) ?? [''])[0]
  // Files and infrastructural namespaces always use their original root.
  if (/^\/(?:api|admin|_next|fonts|homepage)(?:\/|$)/.test(path) || /\/[^/]+\.[a-z0-9]+$/i.test(path)) {
    return { ...link, href: path + suffix }
  }
  // A published first page does not imply that the translated collection has a second page.
  const page = url.searchParams.get('page')
  const pagePath = (logical === '/products' || logical === '/blog' || logical.startsWith('/categories/')) && page && /^\d+$/.test(page) && Number(page) > 1
    ? logical + '?page=' + Number(page)
    : undefined
  const available = pagePath
    ? publishedPaths?.has(pagePath)
    : storefrontStaticPaths.has(logical) || publishedPaths?.has(logical)
  if (available) {
    return { ...link, href: (path === '/' ? `/${locale}` : `/${locale}` + path) + suffix }
  }
  const fallbackLocale = pagePath || /^\/(?:products|categories|blog|solutions|cases)\/.+/.test(logical) ? 'en' as const : undefined
  return { ...link, href: path + suffix, fallbackLocale }
}

const htmlTokens = /<!--[\s\S]*?-->|<(script|style|textarea|title)\b(?:"[^"]*"|'[^']*'|[^'">])*>[\s\S]*?<\/\1\s*>|<[A-Za-z][\w:-]*(?:"[^"]*"|'[^']*'|[^'">])*>/gi
const anchorAttribute = /\s+([^\s"'=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g

function decodeAttribute(value: string) {
  return value.replace(/&(amp|quot|apos|lt|gt|#\d+|#x[\da-f]+);/gi, (entity, name: string) => {
    const named: Record<string, string> = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' }
    if (!name.startsWith('#')) return named[name.toLowerCase()] ?? entity
    const hex = name[1]?.toLowerCase() === 'x'
    const point = parseInt(name.slice(hex ? 2 : 1), hex ? 16 : 10)
    return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : entity
  })
}

export function rewriteInternalAttributionLinksInHtml(
  html: string,
  locale: Locale = 'en',
  publishedLocalePaths?: ReadonlySet<string>,
  sectionLinks?: ReadonlyMap<string, string>,
): string {
  const isLocalized = isNonDefaultLocale(locale)
  return html.replace(htmlTokens, tag => {
    if (!/^<a(?=[\s/>])/i.test(tag)) return tag
    const attrs = Array.from(tag.matchAll(anchorAttribute))
    const hrefAttr = attrs.find(attr => attr[1].toLowerCase() === 'href')
    if (!hrefAttr) return tag
    const href = decodeAttribute(hrefAttr[2] ?? hrefAttr[3] ?? hrefAttr[4] ?? '')
    const quote = hrefAttr[3] !== undefined ? "'" : '"'
    const updates = new Map<string, string | null>()
    const section = href.startsWith('#') ? sectionLinks?.get(href.slice(1)) : undefined
    if (section) {
      updates.set('href', '#' + section)
    } else if (href === 'https://shop.laifappe.com/products/20260816-9009v-module-b-certificate-annex-99fc105f.png') {
      updates.set('href', '/downloads/9009v-module-b-certificate-annex.png')
      updates.set('download', '')
    } else {
      if (!parseInternalHref(href)) return tag
      const link = localizeRichTextLink(href, { locale, publishedLocalePaths })
      if (link.source) updates.set('data-source', link.source)
      if (isLocalized || link.source || /[?&]source=/.test(href)) updates.set('href', link.href)
      const fallback = 'fallbackLocale' in link && link.fallbackLocale === 'en'
      if (fallback) {
        updates.set('hreflang', 'en')
        updates.set('data-fallback-locale', 'en')
      } else if (isLocalized && attrs.some(attr => attr[1].toLowerCase() === 'data-fallback-locale')) {
        updates.set('hreflang', null)
        updates.set('data-fallback-locale', null)
      }
    }
    if (!updates.size) return tag
    const written = new Set<string>()
    function attribute(name: string) {
      const value = updates.get(name)
      if (value == null || written.has(name)) return ''
      written.add(name)
      return value === '' && name === 'download' ? ' download' : ' ' + name + '=' + quote + escapeHtmlAttribute(value) + quote
    }
    const rewritten = tag.replace(anchorAttribute, (original, name: string) => updates.has(name.toLowerCase()) ? attribute(name.toLowerCase()) : original)
    const extra = [...updates.keys()].map(attribute).join('')
    return extra ? rewritten.replace(/\/?>(?=$)/, ending => extra + ending) : rewritten
  })
}

export function parseStoredAttributionSource(
  value: string | null,
  now = Date.now(),
): string | undefined {
  if (!value) return undefined

  try {
    const parsed: unknown = JSON.parse(value)
    if (!isStoredAttribution(parsed)) return undefined

    const source = normalizeAttributionSource(parsed.source)
    const age = now - parsed.capturedAt
    if (!source || age < 0 || age > ATTRIBUTION_MAX_AGE_MS) return undefined

    return source
  } catch {
    return undefined
  }
}

export function storeRecentAttributionSource(source: string): void {
  if (typeof window === 'undefined') return

  const normalized = normalizeAttributionSource(source)
  if (!normalized) return

  const value: StoredAttribution = {
    source: normalized,
    capturedAt: Date.now(),
  }

  try {
    window.sessionStorage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(value))
  } catch {
    // Attribution must never block navigation when storage is unavailable.
  }
}

export function readRecentAttributionSource(): string | undefined {
  if (typeof window === 'undefined') return undefined

  try {
    return parseStoredAttributionSource(
      window.sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY),
    )
  } catch {
    return undefined
  }
}

export function clearRecentAttributionSource(): void {
  if (typeof window === 'undefined') return

  try {
    window.sessionStorage.removeItem(ATTRIBUTION_STORAGE_KEY)
  } catch {
    // Attribution cleanup must not affect a successful form submission.
  }
}

function isStoredAttribution(value: unknown): value is StoredAttribution {
  if (!value || typeof value !== 'object') return false

  const candidate = value as Record<string, unknown>
  return typeof candidate.source === 'string' && typeof candidate.capturedAt === 'number'
}

function escapeHtmlAttribute(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}
