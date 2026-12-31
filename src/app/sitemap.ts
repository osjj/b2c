import { MetadataRoute } from 'next'
import { prisma } from '@/lib/prisma'
import { getSiteUrl } from '@/lib/site-url'
import { normalizeSitemapImageUrls } from '@/lib/sitemap-images'
import { isNonDefaultLocale, nonDefaultLocales, type NonDefaultLocale } from '@/i18n/routing'
import { listPublishedCases } from '@/lib/cases/data'
import { sitemapLanguageEntries, type SitemapLocaleDates } from '@/lib/sitemap-locales'
import { readAllLocaleCategoryVisibility } from '@/lib/catalog-locale'
import { publishedTranslations } from '@/lib/localized-content'

export const revalidate = 3600
export const dynamic = 'force-dynamic'

const TOOLS_HUB_LASTMOD = new Date('2026-10-31')
const AI_QUOTE_TOOL_LASTMOD = new Date('2026-04-20')
const PPE_CALCULATOR_TOOL_LASTMOD = new Date('2026-04-20')
const SIZE_GUIDE_TOOL_LASTMOD = new Date('2026-04-25')
const FOOTWEAR_ALLOCATION_TOOL_LASTMOD = new Date('2026-10-30')
const COMPLIANCE_TOOL_LASTMOD = new Date('2026-04-25')
const GLOVE_MARKING_TOOL_LASTMOD = new Date('2026-10-31')
const HARD_HAT_DECODER_TOOL_LASTMOD = new Date('2026-06-08')
const PPE_LOGO_PREVIEW_TOOL_LASTMOD = new Date('2026-12-13')
const CONSTRUCTION_PPE_RFQ_TEMPLATE_LASTMOD = new Date('2026-06-08')
const HOME_LASTMOD = new Date('2026-12-31')
const PRODUCTS_HUB_LASTMOD = new Date('2026-04-23')
const CATEGORIES_HUB_LASTMOD = new Date('2026-04-23')
const ABOUT_LASTMOD = new Date('2026-12-31')
const COMMERCIAL_PAGES_LASTMOD = new Date('2026-12-31')
const CASES_LASTMOD = new Date('2026-10-05')
const NEWS_LASTMOD = new Date('2026-04-20')
const SOLUTIONS_HUB_LASTMOD = new Date('2026-05-09')
const BLOG_HUB_LASTMOD = new Date('2026-05-09')
const EXCLUDED_SOLUTION_SLUGS = new Set(['ppe-safety-equipment-for-construction-sites'])

const translationDate = { where: publishedTranslations, select: { locale: true, updatedAt: true } }
type TranslationDates = { translations: { locale: string; updatedAt: Date }[] }

type SitemapProduct = TranslationDates & {
  slug: string
  updatedAt: Date
  images: Array<{
    url: string
  }>
}

type SitemapCategory = TranslationDates & {
  id: string
  slug: string
  updatedAt: Date
  image: string | null
  parent: {
    slug: string
    isActive: boolean
  } | null
}

type SitemapSolution = TranslationDates & {
  slug: string
  updatedAt: Date
  coverImage: string | null
}

type SitemapBlogPost = TranslationDates & {
  slug: string
  publishedAt: Date | null
  createdAt: Date
  updatedAt: Date
  coverImage: string | null
}

function buildImageSitemapField(
  baseUrl: string,
  candidates: ReadonlyArray<string | null | undefined>
) {
  const images = normalizeSitemapImageUrls(baseUrl, candidates)
  return images.length > 0 ? { images } : {}
}

function buildStaticPages(baseUrl: string): MetadataRoute.Sitemap {
  return [
    {
      url: baseUrl,
      lastModified: HOME_LASTMOD,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${baseUrl}/products`,
      lastModified: PRODUCTS_HUB_LASTMOD,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/categories`,
      lastModified: CATEGORIES_HUB_LASTMOD,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/wholesale-ppe`,
      lastModified: COMMERCIAL_PAGES_LASTMOD,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/oem-custom-ppe`,
      lastModified: COMMERCIAL_PAGES_LASTMOD,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/quality-certifications`,
      lastModified: COMMERCIAL_PAGES_LASTMOD,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: ABOUT_LASTMOD,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/cases`,
      lastModified: CASES_LASTMOD,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/news`,
      lastModified: NEWS_LASTMOD,
      changeFrequency: 'weekly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/solutions`,
      lastModified: SOLUTIONS_HUB_LASTMOD,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/blog`,
      lastModified: BLOG_HUB_LASTMOD,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/tools`,
      lastModified: TOOLS_HUB_LASTMOD,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/tools/ai-quote`,
      lastModified: AI_QUOTE_TOOL_LASTMOD,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/tools/ppe-calculator`,
      lastModified: PPE_CALCULATOR_TOOL_LASTMOD,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/tools/size-guide`,
      lastModified: SIZE_GUIDE_TOOL_LASTMOD,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/tools/footwear-size-allocation`,
      lastModified: FOOTWEAR_ALLOCATION_TOOL_LASTMOD,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/tools/compliance-checker`,
      lastModified: COMPLIANCE_TOOL_LASTMOD,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/tools/glove-marking-decoder`,
      lastModified: GLOVE_MARKING_TOOL_LASTMOD,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/tools/hard-hat-class-decoder`,
      lastModified: HARD_HAT_DECODER_TOOL_LASTMOD,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/tools/ppe-logo-preview`,
      lastModified: PPE_LOGO_PREVIEW_TOOL_LASTMOD,
      changeFrequency: 'monthly',
      priority: 0.8,
      ...buildImageSitemapField(baseUrl, [
        '/tools/logo-preview/helmet-preview.webp',
        '/tools/logo-preview/vest-preview.webp',
        '/tools/logo-preview/jacket-preview.webp',
        '/tools/logo-preview/gloves-preview.webp',
      ]),
    },
    {
      url: `${baseUrl}/downloads/construction-ppe-rfq-template`,
      lastModified: CONSTRUCTION_PPE_RFQ_TEMPLATE_LASTMOD,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
  ]
}

async function safeQuery<T>(query: Promise<T>, fallback: T): Promise<T> {
  try {
    return await query
  } catch {
    return fallback
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl()
  const staticPages = [
    ...buildStaticPages(baseUrl),
    ...['/contact', '/faq', '/quote'].map(path => ({ url: baseUrl + path })),
  ]

  const [products, categories, solutions, blogPosts, cases, categoryVisibility] = await Promise.all([
    safeQuery<SitemapProduct[]>(
      prisma.product.findMany({
        where: { isActive: true },
        select: {
          slug: true,
          updatedAt: true,
          translations: translationDate,
          images: {
            orderBy: [
              { sortOrder: 'asc' },
              { createdAt: 'asc' },
              { id: 'asc' },
            ],
            select: { url: true },
          },
        },
      }),
      [],
    ),
    safeQuery<SitemapCategory[]>(
      prisma.category.findMany({
        where: { isActive: true },
        select: {
          id: true, slug: true,
          updatedAt: true,
          translations: translationDate,
          image: true,
          parent: { select: { slug: true, isActive: true } },
        },
      }),
      [],
    ),
    safeQuery<SitemapSolution[]>(
      prisma.solution.findMany({
        where: { isActive: true },
        select: { slug: true, updatedAt: true, coverImage: true, translations: translationDate },
      }),
      [],
    ),
    safeQuery<SitemapBlogPost[]>(
      prisma.blogPost.findMany({
        where: { isPublished: true },
        select: {
          slug: true,
          publishedAt: true,
          createdAt: true,
          updatedAt: true,
          translations: translationDate,
          coverImage: true,
        },
      }),
      [],
    ),
    safeQuery(listPublishedCases(), []),
    safeQuery(
      readAllLocaleCategoryVisibility().then(all => Object.fromEntries(
        nonDefaultLocales.map(locale => [locale, all[locale].visibleIds]),
      ) as Record<NonDefaultLocale, Set<string>>),
      Object.fromEntries(nonDefaultLocales.map(locale => [locale, new Set<string>()])) as Record<NonDefaultLocale, Set<string>>,
    ),
  ])

  const productPages: MetadataRoute.Sitemap = products.map((product) => ({
    url: `${baseUrl}/products/${product.slug}`,
    lastModified: product.updatedAt,
    changeFrequency: 'weekly' as const,
    priority: 0.8,
    ...buildImageSitemapField(
      baseUrl,
      product.images.map((image) => image.url)
    ),
  }))

  const categoryPages: MetadataRoute.Sitemap = categories
    .filter((category) => !category.parent || category.parent.isActive)
    .map((category) => ({
      url: category.parent
        ? `${baseUrl}/categories/${category.parent.slug}/${category.slug}`
        : `${baseUrl}/categories/${category.slug}`,
      lastModified: category.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: category.parent ? 0.6 : 0.7,
      ...buildImageSitemapField(baseUrl, [category.image]),
    }))

  const solutionPages: MetadataRoute.Sitemap = solutions
    .map((solution) => ({
      url: `${baseUrl}/solutions/${solution.slug}`,
      lastModified: solution.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
      ...buildImageSitemapField(baseUrl, [solution.coverImage]),
    }))
    .filter((solution) => {
      const slug = solution.url.split('/').pop()
      return slug ? !EXCLUDED_SOLUTION_SLUGS.has(slug) : true
    })

  const blogPostPages: MetadataRoute.Sitemap = blogPosts.map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: post.updatedAt,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
    ...buildImageSitemapField(baseUrl, [post.coverImage]),
  }))

  const casePages: MetadataRoute.Sitemap = cases.map((caseStudy) => ({
    url: `${baseUrl}/cases/${caseStudy.slug}`,
    lastModified: new Date(caseStudy.updatedAt),
    changeFrequency: 'monthly' as const,
    priority: 0.7,
    ...buildImageSitemapField(baseUrl, [caseStudy.coverImage]),
  }))

  const translations = new Map<string, SitemapLocaleDates>()
  const setLocaleDate = (path: string, locale: NonDefaultLocale, updatedAt: Date | undefined) => {
    const existing = translations.get(path) ?? {}
    existing[locale] = updatedAt
    translations.set(path, existing)
  }
  for (const [section, rows] of [
    ['products', products], ['blog', blogPosts], ['solutions', solutions],
  ] as const) {
    for (const row of rows) {
      for (const translation of row.translations) {
        if (isNonDefaultLocale(translation.locale)) {
          setLocaleDate('/' + section + '/' + row.slug, translation.locale, translation.updatedAt)
        }
      }
    }
  }
  for (const category of categories) {
    const segments = [category.parent?.slug, category.slug].filter(Boolean)
    const path = '/categories/' + segments.join('/')
    for (const locale of nonDefaultLocales) {
      if (categoryVisibility[locale].has(category.id)) {
        const translation = category.translations.find(item => item.locale === locale)
        setLocaleDate(path, locale, translation?.updatedAt)
      }
    }
  }
  for (const record of cases) {
    for (const locale of nonDefaultLocales) {
      if (record.availableLocales.includes(locale)) {
        setLocaleDate('/cases/' + record.slug, locale, record.localeUpdatedAt?.[locale])
      }
    }
  }

  const allStaticLocales: SitemapLocaleDates = Object.fromEntries(
    nonDefaultLocales.map(locale => [locale, undefined]),
  )
  const dynamicPages = [...productPages, ...categoryPages, ...solutionPages, ...blogPostPages, ...casePages]
  return [
    ...staticPages.flatMap(entry => sitemapLanguageEntries(entry, baseUrl, allStaticLocales)),
    ...dynamicPages.flatMap(entry => {
      const path = new URL(entry.url).pathname
      return sitemapLanguageEntries(entry, baseUrl, translations.get(path) ?? {})
    }),
  ]
}
