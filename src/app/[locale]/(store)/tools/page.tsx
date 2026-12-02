import { getDefaultCurrency } from '@/lib/currency/config'
import { JsonLd } from '@/components/seo/json-ld'
import { getToolCopy, localizeToolMetadata } from '@/lib/tool-copy'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata, getStorefrontBaseUrl } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { ArrowRight, Calculator, Check, ChevronRight, Hand, HardHat, Ruler, ScanLine, Sparkles, TableProperties } from 'lucide-react'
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
  href: string
  title: string
  description: string
}

const TOOLS: ToolEntry[] = [
  {
    href: '/tools/ai-quote',
    title: 'AI Quote Generator',
    description:
      'Describe your workforce, job site and hazards — get a customised PPE procurement quote in seconds, exportable to PDF and Excel.',
  },
  {
    href: '/tools/ppe-calculator',
    title: 'PPE Quantity Calculator',
    description:
      'Estimate monthly PPE consumption by role, headcount and shift rotation. Plan replenishment with confidence.',
  },
  {
    href: '/tools/size-guide',
    title: 'Safety Boot Size Guide',
    description:
      'Convert between US / EU / UK / China footwear sizing and match width fittings to your fleet.',
  },
  {
    href: '/tools/compliance-checker',
    title: 'Compliance Label Decoder',
    description:
      'Paste a footwear label with its standard and year to interpret supported markings and flag conflicts or unknown codes.',
  },
  {
    href: '/tools/hard-hat-class-decoder',
    title: 'Hard Hat Class Decoder',
    description:
      'Decode Type I vs Type II and Class G, Class E, and Class C before adding head protection to an RFQ.',
  },
  {
    href: '/tools/footwear-size-allocation',
    title: 'Safety Footwear Bulk Size Allocator',
    description:
      'Combine size counts by model and color, add spare pairs, adjust final quantities, and export Excel or prepare an RFQ.',
  },
  {
    href: '/tools/glove-marking-decoder',
    title: 'Glove Marking Decoder',
    description:
      'Interpret supported EN388 and EN407 glove markings, check edition context, and keep unresolved text visible in a complete report.',
  },
]

const TASK_DETAILS: Record<string, { input: string; output: string; action: string }> = {
  '/tools/ai-quote': { input: 'Workforce, job site and hazards', output: 'PPE quote draft with PDF and Excel export', action: 'Open quote generator' },
  '/tools/ppe-calculator': { input: 'Workforce, usage rates and unit prices', output: 'Consumption, whole-unit purchase plan and CSV', action: 'Plan PPE quantities' },
  '/tools/size-guide': { input: 'Shoe size or foot measurements', output: 'Regional size equivalents and fit guidance', action: 'Convert boot sizes' },
  '/tools/compliance-checker': { input: 'Footwear label, standard and edition year', output: 'Code meanings, edition conflicts and unknown tokens', action: 'Decode footwear labels' },
  '/tools/hard-hat-class-decoder': { input: 'Hard hat type and electrical class', output: 'Impact coverage, class limits and buyer checks', action: 'Compare hard hat classes' },
  '/tools/footwear-size-allocation': { input: 'Size counts by model, color and size system', output: 'Final size allocation, Excel and editable RFQ', action: 'Build a bulk size order' },
  '/tools/glove-marking-decoder': { input: 'EN388 or EN407 glove markings and edition', output: 'Position-by-position meanings, warnings and report', action: 'Decode glove markings' },
}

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
          url: `${siteUrl}${tool.href}`,
          applicationCategory: 'BusinessApplication',
          offers: { '@type': 'Offer', price: '0', priceCurrency: getDefaultCurrency(locale) },
        },
      })),
    },
  }

  const taskOrder = [TOOLS[1], TOOLS[5], TOOLS[3], TOOLS[6], TOOLS[2], TOOLS[4], TOOLS[0]]
  const displayTitles = ['Quantity & budget planner', 'Bulk footwear size allocator', 'Footwear label decoder', 'Glove marking decoder', 'Boot size converter', 'Hard hat class decoder', 'AI quote generator']
  const disciplines = ['Planning / CSV', 'Bulk sizing / Excel', 'Standards / Footwear', 'Standards / Gloves', 'Sizing / Footwear', 'Standards / Head protection', 'Quoting / AI-assisted']
  const icons = [Calculator, TableProperties, ScanLine, Hand, Ruler, HardHat, Sparkles]
  const toolCount = String(TOOLS.length).padStart(2, '0')

  return (
    <>
      <JsonLd data={localizeToolMetadata(locale, breadcrumbJsonLd)} />
      <JsonLd data={localizeToolMetadata(locale, collectionJsonLd)} />
      <div className={styles.workbench}>
        <div className={styles.shell}>
          <nav aria-label={labels.breadcrumb} className={styles.breadcrumb}>
            <Link href="/">{labels.home}</Link><ChevronRight size={12} aria-hidden="true" /><span aria-current="page">{labels.tools}</span>
          </nav>
          <header className={styles.intro} data-tool-hero>
            <div>
              <p className={styles.kicker}><span aria-hidden="true" />{labels.procurementWorkbench}</p>
              <h1>{labels.knowWhat}<br /> {labels.toOrder}<span>{labels.knowOrder}</span></h1>
              <p className={styles.introCopy}>{labels.workOutQuantitiesCheckTheSpecificationGetThe}<br className={styles.desktopBreak} /> {labels.practicalPpeToolsForTheDecisionsBeforeAn}</p>
              <Link href="/tools#tool-directory-title" className={styles.explore}>{labels.findYourTool}<ArrowRight size={17} aria-hidden="true" /></Link>
            </div>
            <div className={styles.introNote}>
              <div className={styles.deskGraphic} aria-hidden="true">
                <div className={styles.graphicSheet}><span>{labels.orderPlanning}</span><div className={styles.graphicBars}><i /><i /><i /><i /><i /></div><div className={styles.graphicRule} /><div className={styles.graphicRule} /></div>
                <span className={styles.graphicCheck}><Check size={24} /></span>
                <span className={styles.graphicRuler}><Ruler size={28} /></span>
                <span className={styles.graphicScan}><ScanLine size={24} /></span>
              </div>
              <span className={styles.smallLabel}>{labels.builtForTheBuyingDesk}</span>
              <p>{labels.fromWorkforceNumbers}<br />{labels.toAClearerSupplierBrief}</p>
              <span className={styles.access}>{labels.freeToUse} <span aria-hidden="true">/</span> {labels.noSignup}</span>
            </div>
          </header>

          <section aria-labelledby="tool-directory-title" className={styles.directory}>
            <div className={styles.sectionLine}>
              <h2 id="tool-directory-title">{labels.chooseYourTask}</h2>
              <span className={styles.smallLabel}>01—{text(toolCount)} <span aria-hidden="true">/</span> {labels.tools}</span>
            </div>
            <div className={styles.toolGrid}>
              {taskOrder.map((tool, index) => {
                const Icon = icons[index]
                return (
                <Link key={tool.href} href={tool.href} data-tool-entry={index + 1} className={[styles.tool, index === 0 ? styles.featured : ''].join(' ')}>
                  <div className={styles.toolMeta}><span className={styles.number}>{text(String(index + 1).padStart(2, '0'))}</span><span>{text(disciplines[index])}</span><ArrowRight size={19} aria-hidden="true" /></div>
                  <span className={styles.toolIcon}><Icon size={24} strokeWidth={1.7} aria-hidden="true" /></span>
                  <h3>{text(displayTitles[index])}</h3>
                  <dl className={styles.toolDetails}>
                    <div><dt>{labels.bring}</dt><dd>{text(TASK_DETAILS[tool.href].input)}</dd></div>
                    <div><dt>{labels.get}</dt><dd>{text(TASK_DETAILS[tool.href].output)}</dd></div>
                  </dl>
                  {index === 0 && <svg className={styles.planDrawing} viewBox="0 0 144 90" fill="none" aria-hidden="true"><path d="M5 80H140M5 10V80" stroke="currentColor" strokeWidth="1" /><path d="M22 79V51H39V79M56 79V30H73V79M90 79V9H107V79" stroke="currentColor" strokeWidth="1.5" /><path d="M31 43L64 21L100 1" stroke="currentColor" strokeDasharray="3 4" /><path d="M118 79V48H134V79" fill="currentColor" /></svg>}
                  <span className={styles.toolAction}>{text(TASK_DETAILS[tool.href].action)}<ArrowRight size={16} aria-hidden="true" /></span>
                </Link>
              )})}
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
            <Link href="/contact?topic=tools">{labels.suggestATool}<ArrowRight size={18} aria-hidden="true" /></Link>
          </aside>
          <div className={styles.colophon} aria-hidden="true"><span>{labels.laifappeProcurementResources}</span><span>{labels.endOfDirectory} {text(toolCount)} {labels.toolUpper}</span></div>
        </div>
      </div>
    </>
  )
}
