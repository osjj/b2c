import { localizedOpenGraph } from '@/lib/seo-alternates'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { isNonDefaultLocale } from '@/i18n/routing'
import { buildAlternatePaths } from '@/i18n/alternate-paths'
import { getPublishedLocalePaths } from '@/lib/published-fr-paths'
import { canShowStorefrontLink } from '@/i18n/published-links'
import { getLocaleParams } from '@/i18n/params'
import { getPageAlternates, getPageUrl } from '@/i18n/metadata'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PageAlternatePaths } from '@/modules/home-new/components/PageAlternatePaths'
import { CaseDetail } from '@/components/cases/case-detail'
import { serializeCaseJsonLd } from '@/components/cases/case-format'
import { cache } from 'react'
import { getPublishedCase as readPublishedCase } from '@/lib/cases/data'
import { COMPANY_NAME } from '@/lib/company'
import { getSiteUrl } from '@/lib/site-url'

export const dynamic = 'force-dynamic'
// Share metadata and body work only for this request. Every later visit
// must recheck approval, publication time and private media.
const getPublishedCase = cache(readPublishedCase)
type Props = { params: Promise<{ locale: string; slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await getLocaleParams(params)
  setRequestLocale(locale)
  const t = await getTranslations('Content')
  const caseStudy = await getPublishedCase(slug, locale)
  if (!caseStudy) return {
    title: t('procurementCaseNotFound'),
    description: t('thisProcurementCaseIsNotAvailable'),
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
    openGraph: { title: t('procurementCaseNotFound'), description: t('thisProcurementCaseIsNotAvailable'), images: [] },
    twitter: { title: t('procurementCaseNotFound'), description: t('thisProcurementCaseIsNotAvailable'), card: 'summary', images: [] },
  }
  const title = caseStudy.seoTitle || caseStudy.title
  const description = caseStudy.seoDescription || caseStudy.summary
  const alternates = getPageAlternates(`/cases/${caseStudy.slug}`, locale, caseStudy.availableLocales)
  return {
    title, description,
    alternates,
    openGraph: {
      ...localizedOpenGraph(locale, alternates.languages),
      title, description, type: 'article', url: alternates.canonical,
      publishedTime: caseStudy.publishedAt || undefined,
      modifiedTime: caseStudy.updatedAt,
      images: caseStudy.coverImage ? [{ url: caseStudy.coverImage, alt: caseStudy.coverAlt }] : [],
    },
    twitter: { card: caseStudy.coverImage ? 'summary_large_image' : 'summary', title, description, images: caseStudy.coverImage ? [caseStudy.coverImage] : [] },
  }
}

export default async function CasePage({ params }: Props) {
  const { locale, slug } = await getLocaleParams(params)
  setRequestLocale(locale)
  const t = await getTranslations('Content')
  const caseStudy = await getPublishedCase(slug, locale)
  if (!caseStudy) notFound()
  const publishedFrPaths = isNonDefaultLocale(locale) ? await getPublishedLocalePaths(locale) : undefined
  const visibleCase = publishedFrPaths ? {
    ...caseStudy,
    relatedLinks: caseStudy.relatedLinks.filter((link) => canShowStorefrontLink(link.href, publishedFrPaths)),
    procurement: caseStudy.procurement.map((item) =>
      item.href && !canShowStorefrontLink(item.href, publishedFrPaths) ? { ...item, href: undefined } : item),
  } : caseStudy
  const baseUrl = getSiteUrl()
  const casePath = `/cases/${caseStudy.slug}`
  const url = getPageUrl(casePath, locale)
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article', '@id': `${url}#article`,
        headline: caseStudy.title,
        description: caseStudy.seoDescription || caseStudy.summary,
        url, mainEntityOfPage: url,
        ...(caseStudy.coverImage ? { image: new URL(caseStudy.coverImage, baseUrl).href } : {}),
        ...(caseStudy.publishedAt ? { datePublished: caseStudy.publishedAt } : {}),
        dateModified: caseStudy.updatedAt,
        author: { '@type': 'Organization', name: COMPANY_NAME },
        publisher: { '@type': 'Organization', name: COMPANY_NAME, url: getPageUrl('/', locale) },
        inLanguage: locale,
      },
      {
        '@type': 'BreadcrumbList', inLanguage: locale,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: t('home'), item: getPageUrl('/', locale) },
          { '@type': 'ListItem', position: 2, name: t('procurementCases'), item: getPageUrl('/cases', locale) },
          { '@type': 'ListItem', position: 3, name: caseStudy.title, item: url },
        ],
      },
    ],
  }
  return (
    <>
      <PageAlternatePaths alternatePaths={buildAlternatePaths(casePath, caseStudy.availableLocales)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeCaseJsonLd(structuredData) }} />
      <CaseDetail caseStudy={visibleCase} />
    </>
  )
}
