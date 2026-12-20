import { getDefaultCurrency } from '@/lib/currency/config'
import { JsonLd } from '@/components/seo/json-ld'
import { getToolCopy, localizeToolMetadata, type ToolMessageKey } from '@/lib/tool-copy'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata, getStorefrontBaseUrl } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import Image from 'next/image'
import { ArrowRight, CircleCheck } from 'lucide-react'
import styles from './tools.module.css'
import { TOOLS_HUB_RELATED_GUIDES } from '@/lib/tool-related-guides'

// Refresh the shared company identity along with this otherwise static page.
export const revalidate = 3600

const HUB_TITLE =
  'Free PPE Tools - Quantity Planning, Size Allocation, Quotes and Label Decoders'
const HUB_DESCRIPTION =
  'Free PPE procurement tools: quantity and budget planning, bulk footwear size allocation, boot size conversion, glove and footwear marking decoders, hard hat guidance, and AI quote generation. No signup.'

export const generateMetadata = createPageMetadata('/tools', locale => localizeToolMetadata(locale, {
  title: HUB_TITLE,
  description: HUB_DESCRIPTION,
  keywords: [
    'PPE tools',
    'PPE procurement tools',
    'safety equipment calculator',
    'safety boot size chart',
    'bulk footwear size allocation',
    'ASTM F2413 decoder',
    'EN ISO 20345 decoder',
    'EN388 glove marking decoder',
    'EN407 glove marking decoder',
    'hard hat class decoder',
    'ANSI Z89.1 hard hat classes',
    'free PPE calculator',
    'AI PPE quote',
  ],
  openGraph: {
    title: HUB_TITLE,
    description: HUB_DESCRIPTION,
    type: 'website',
    images: [{ url: '/og-image-main.webp', width: 1200, height: 630, alt: HUB_TITLE }],
  },
  twitter: {
    card: 'summary_large_image',
    title: HUB_TITLE,
    description: HUB_DESCRIPTION,
    images: ['/og-image-main.webp'],
  },
}))

interface ToolEntry {
  slug: string
  title: string
  description: string
  cardTitle: ToolMessageKey
  summary: ToolMessageKey
  action: ToolMessageKey
}

const TOOLS: ToolEntry[] = [
  {
    slug: 'ppe-logo-preview',
    title: 'PPE Custom Logo Preview',
    description:
      'Preview your company logo or text on safety helmets, hi-vis vests, reflective jackets, and coated work gloves locally in your browser before requesting an OEM quote.',
    cardTitle: 'hubLogoTitle',
    summary: 'hubLogoSummary',
    action: 'hubLogoAction',
  },
  {
    slug: 'ppe-calculator',
    title: 'PPE Quantity Calculator',
    description:
      'Estimate monthly PPE consumption by role, headcount and shift rotation. Plan replenishment with confidence.',
    cardTitle: 'hubPlannerTitle',
    summary: 'hubPlannerSummary',
    action: 'hubPlannerAction',
  },
  {
    slug: 'footwear-size-allocation',
    title: 'Safety Footwear Bulk Size Allocator',
    description:
      'Combine size counts by model and color, add spare pairs, adjust final quantities, and export Excel or prepare an RFQ.',
    cardTitle: 'hubAllocationTitle',
    summary: 'hubAllocationSummary',
    action: 'hubAllocationAction',
  },
  {
    slug: 'compliance-checker',
    title: 'Compliance Label Decoder',
    description:
      'Paste a footwear label with its standard and year to interpret supported markings and flag conflicts or unknown codes.',
    cardTitle: 'hubFootwearTitle',
    summary: 'hubFootwearSummary',
    action: 'hubFootwearAction',
  },
  {
    slug: 'glove-marking-decoder',
    title: 'Glove Marking Decoder',
    description:
      'Interpret supported EN388 and EN407 glove markings, check edition context, and keep unresolved text visible in a complete report.',
    cardTitle: 'gloveMarkings',
    summary: 'hubGlovesSummary',
    action: 'hubGlovesAction',
  },
  {
    slug: 'size-guide',
    title: 'Safety Boot Size Guide',
    description:
      'Convert between US / EU / UK / China footwear sizing and match width fittings to your fleet.',
    cardTitle: 'hubBootTitle',
    summary: 'hubBootSummary',
    action: 'hubBootAction',
  },
  {
    slug: 'hard-hat-class-decoder',
    title: 'Hard Hat Class Decoder',
    description:
      'Decode Type I vs Type II and Class G, Class E, and Class C before adding head protection to an RFQ.',
    cardTitle: 'hubHelmetTitle',
    summary: 'hubHelmetSummary',
    action: 'hubHelmetAction',
  },
  {
    slug: 'ai-quote',
    title: 'AI Quote Generator',
    description:
      'Describe your workforce, job site and hazards — get a customised PPE procurement quote in seconds, exportable to PDF and Excel.',
    cardTitle: 'aiQuoteGenerator2',
    summary: 'hubQuoteSummary',
    action: 'hubQuoteAction',
  },
]

export default async function ToolsIndexPage({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)
  const { labels, text } = getToolCopy(locale)

  const siteUrl = getStorefrontBaseUrl(locale)

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    inLanguage: locale,
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'Tools', item: `${siteUrl}/tools` },
    ],
  }

  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    inLanguage: locale,
    name: 'PPE Procurement Tools',
    description: 'Free toolkit for PPE procurement, sizing, compliance decoding and consumption planning.',
    url: `${siteUrl}/tools`,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: TOOLS.length,
      itemListElement: TOOLS.map((tool, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'WebApplication',
          inLanguage: locale,
          name: tool.title,
          description: tool.description,
          url: `${siteUrl}/tools/${tool.slug}`,
          applicationCategory: 'BusinessApplication',
          offers: { '@type': 'Offer', price: '0', priceCurrency: getDefaultCurrency(locale) },
        },
      })),
    },
  }

  const toolCount = String(TOOLS.length).padStart(2, '0')

  return (
    <>
      <JsonLd data={localizeToolMetadata(locale, breadcrumbJsonLd)} />
      <JsonLd data={localizeToolMetadata(locale, collectionJsonLd)} />
      <div className={styles.workbench}>
        <div className={styles.shell}>
          <header className={styles.intro} data-tool-hero>
            <div>
              <h1 id="tool-directory-title">{labels.hubHeading} <span>{labels.hubHeadingAccent}</span></h1>
              <p>{labels.hubIntro}</p>
            </div>
            <div className={styles.access}>
              <span><CircleCheck size={17} aria-hidden="true" />{labels.freeToUse}</span>
              <span><CircleCheck size={17} aria-hidden="true" />{labels.noSignup}</span>
            </div>
          </header>

          <section aria-labelledby="tool-directory-title">
            <div className={styles.toolGrid}>
              {TOOLS.map((tool, index) => (
                <Link
                  key={tool.slug}
                  href={`/tools/${tool.slug}`}
                  className={styles.tool}
                  data-tool={tool.slug}
                  data-tool-entry={index + 1}
                >
                  <div className={styles.art}>
                    <span className={styles.number} aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                    <Image
                      src={`/tools/directory/${tool.slug}.webp`}
                      alt=""
                      fill
                      unoptimized
                      loading={index < 2 ? 'eager' : 'lazy'}
                    />
                  </div>
                  <div className={styles.toolBody}>
                    <h2>{labels[tool.cardTitle]}</h2>
                    <p>{labels[tool.summary]}</p>
                    <span className={styles.toolAction}>
                      {labels[tool.action]}<ArrowRight size={17} aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
            <p className={styles.directoryNote}>{labels.aPlanningStartingPointConfirmFitSiteRequirements}</p>
          </section>

          <section className={styles.guides} aria-labelledby="buying-guides-title" data-tool-reading>
            <div className={styles.guideIntro}>
              <span className={styles.smallLabel}>{labels.fieldNotes} <span aria-hidden="true">/</span> {labels.buyingGuides}</span>
              <h2 id="buying-guides-title">{labels.theDetailBehind}<br className={styles.desktopBreak} /> {labels.theDecision}</h2>
              <p>{labels.practicalReadingForSpecificationsFitAndTheQuestions}</p>
              <span className={styles.guideCount}>{text(String(TOOLS_HUB_RELATED_GUIDES.length).padStart(2, '0'))} <span>{labels.guidesForYourNextOrder}</span></span>
            </div>
            <div className={styles.guideList}>
              {TOOLS_HUB_RELATED_GUIDES.map((guide, index) => (
                <Link href={guide.href} key={guide.href} className={styles.guide}>
                  <span className={styles.guideNumber}>{text(String(index + 1).padStart(2, '0'))}</span>
                  <div><span className={styles.guideEyebrow}>{text(guide.eyebrow)}</span><h3>{text(guide.title)}</h3><p>{text(guide.description)}</p></div>
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>

          <aside className={styles.request} aria-labelledby="tool-request-title" data-tool-reading>
            <div><span className={styles.smallLabel}>{labels.helpShapeTheWorkbench}</span><h2 id="tool-request-title">{labels.whatWouldMakeYourNextOrderEasier}</h2><p>{labels.tellUsWhichPurchasingTaskCouldUseA}</p></div>
            <Link href="/contact">{labels.suggestATool}<ArrowRight size={18} aria-hidden="true" /></Link>
          </aside>
          <div className={styles.colophon} aria-hidden="true"><span>{labels.laifappeProcurementResources}</span><span>{labels.endOfDirectory} {text(toolCount)} {labels.toolUpper}</span></div>
        </div>
      </div>
    </>
  )
}
