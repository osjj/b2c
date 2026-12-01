import { getToolCopy, localizeToolMetadata } from '@/lib/tool-copy'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata, getStorefrontBaseUrl } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'
import { buildPageTitle } from '@/lib/seo-title'

export const generateMetadata = createPageMetadata('/tools/ai-quote', locale => localizeToolMetadata(locale, {
  title: {
    absolute: buildPageTitle(getToolCopy(locale).text('AI Quote Generator | PPE & Safety Equipment Procurement Tool')),
  },
  description:
    'Describe your workforce, job site, and hazards — our AI instantly generates a customized PPE procurement quote matched to your real product catalog. Export to PDF or Excel in seconds.',
  keywords: [
    'PPE quote generator',
    'safety equipment procurement',
    'AI quote tool',
    'personal protective equipment',
    'industrial safety',
    'workplace safety gear',
    'bulk PPE order',
    'safety equipment quote',
  ],
  openGraph: {
    title: 'AI Quote Generator | PPE & Safety Equipment Procurement',
    description:
      'Instantly generate a customized safety equipment quote from a natural language description of your workforce and job site hazards.',
    type: 'website',
    images: [
      {
        url: '/og-image-main.webp',
        width: 1200,
        height: 630,
        alt: 'AI Quote Generator — free PPE procurement tool',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AI Quote Generator | PPE Procurement Tool',
    description:
      'Describe your workforce and job site — get a customized PPE procurement quote in seconds.',
    images: ['/og-image-main.webp'],
  },
  robots: {
    index: true,
    follow: true,
  },
}))

export default async function AiQuoteLayout({ children, params }: LocalePageProps & { children: React.ReactNode }) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)

  const siteUrl = getStorefrontBaseUrl(locale)

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'Tools', item: `${siteUrl}/tools` },
      {
        '@type': 'ListItem',
        position: 3,
        name: 'AI Quote',
        item: `${siteUrl}/tools/ai-quote`,
      },
    ],
  }

  const appJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'AI Quote Generator',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any',
    url: `${siteUrl}/tools/ai-quote`,
    description:
      'Describe your workforce and hazards to instantly generate a customized PPE procurement quote matched to the live product catalog.',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localizeToolMetadata(locale, breadcrumbJsonLd)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localizeToolMetadata(locale, appJsonLd)) }}
      />
      {children}
    </>
  )
}
