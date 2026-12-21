import { createHash, timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import { refreshLocalePublicationPaths } from '@/lib/french-publication'
import { invalidateHomeCache } from '@/lib/home-cache'

const sections = { product: 'products', category: 'categories', blog: 'blog', solution: 'solutions', case: 'cases' }
const payload = z.strictObject({
  locale: z.enum(['fr', 'es']).optional(),
  kind: z.enum(['product', 'category', 'blog', 'solution', 'case', 'collection']),
  paths: z.array(z.string().max(1000)).min(1).max(2000),
}).refine(({ kind, paths }) => paths.every(path => {
  if (kind === 'collection') return path === '/'
  // Product publication can add or remove a whole category and its paginated URLs.
  const [root, section, ...slugs] = path.split('/')
  if (root || (section !== sections[kind] && !(kind === 'product' && section === 'categories'))) return false
  const parts = section === 'categories' ? path.split('?')[0].split('/').slice(2) : slugs
  if (!parts.length || parts.length > (section === 'categories' ? 2 : 1)) return false
  if (!parts.every(slug => /^[\p{L}\p{N}][\p{L}\p{N}_-]*$/u.test(slug))) return false
  return !path.includes('?') || (section === 'categories' && /\?page=[1-9]\d*$/.test(path) && path.indexOf('?') === path.lastIndexOf('?'))
}))

function digest(value: string) {
  return createHash('sha256').update(value).digest()
}

export async function POST(request: Request) {
  const secret = process.env.I18N_REVALIDATION_SECRET || process.env.FR_REVALIDATION_SECRET
  const auth = request.headers.get('authorization') ?? ''
  if (!secret || !timingSafeEqual(digest(auth), digest('Bearer ' + secret))) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const parsed = payload.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: 'Invalid publication paths' }, { status: 400 })
  const { kind, paths, locale = 'fr' } = parsed.data
  if (kind === 'collection') invalidateHomeCache('products')
  else await refreshLocalePublicationPaths(kind, [...new Set(paths)], {}, locale)
  return Response.json({ refreshed: true, locale })
}
