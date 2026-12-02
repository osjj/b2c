import { getDefaultCurrency } from '@/lib/currency/config'
import { JsonLd } from '@/components/seo/json-ld'
import { getToolCopy, localizeToolMetadata } from '@/lib/tool-copy'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata, getStorefrontBaseUrl } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { ArrowRight, BookOpen, ChevronRight, Home, ListChecks } from 'lucide-react'
import { ToolRelatedGuidesSection } from '@/components/store/tool-related-guides-section'
import { TOOL_RELATED_GUIDES } from '@/lib/tool-related-guides'
import { GLOVE_BUYER_CHECKS, GLOVE_EDITIONS, GLOVE_REFERENCE_CHECKED, GLOVE_REFERENCE_SOURCES } from '@/lib/glove-marking-reference'
import theme from '../tools-theme.module.css'
import styles from './decoder.module.css'
import { GloveMarkingDecoder } from './decoder-client'

const TITLE = 'Glove Marking Decoder | EN 388 & EN 407 Codes Explained'
const DESCRIPTION = 'Read EN 388 and EN 407 glove performance markings by standard and edition. Explain individual fields, retain unresolved details and copy a complete interpretation for procurement.'
const PATH = '/tools/glove-marking-decoder'

export const generateMetadata = createPageMetadata('/tools/glove-marking-decoder', locale => localizeToolMetadata(locale, {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: 'website',
    images: [{ url: '/og-image-main.webp', width: 1200, height: 630, alt: 'EN 388 and EN 407 glove marking decoder' }],
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: ['/og-image-main.webp'] },
}))

export default async function GloveMarkingDecoderPage({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)
  const { labels, text } = getToolCopy(locale)

  const siteUrl = getStorefrontBaseUrl(locale)
  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      inLanguage: locale,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: 'Tools', item: `${siteUrl}/tools` },
        { '@type': 'ListItem', position: 3, name: 'Glove marking decoder', item: `${siteUrl}${PATH}` },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      inLanguage: locale,
      name: 'Glove Marking Decoder',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Any',
      url: `${siteUrl}${PATH}`,
      description: DESCRIPTION,
      offers: { '@type': 'Offer', price: '0', priceCurrency: getDefaultCurrency(locale) },
    },
  ]

  return (
    <div className={`${theme.page} ${styles.page}`}>
      <JsonLd data={localizeToolMetadata(locale, structuredData)} />
      <nav className={styles.breadcrumb} aria-label={labels.breadcrumb}><ol>
        <li><Link href="/" aria-label={labels.home}><Home size={14} aria-hidden="true" /></Link></li>
        <li aria-hidden="true"><ChevronRight size={12} /></li>
        <li><Link href="/tools">{labels.tools}</Link></li>
        <li aria-hidden="true"><ChevronRight size={12} /></li>
        <li aria-current="page">{labels.gloveMarkingDecoder}</li>
      </ol></nav>

      <header data-tool-hero className={`${theme.hero} ${styles.hero}`}>
        <p>{labels.gloveMarkingsFreeReferenceTool}</p>
        <h1>{labels.readTheCode}<br className={styles.mobileBreak} /> {labels.keepTheContext}</h1>
        <p>{labels.decodeEn388AndEn407GloveMarkings}</p>
        <div className={styles.heroFacts}><span>{labels.mechanicalAmpThermalMarkings}</span><span>{labels.editionSpecificInterpretation}</span><span>{labels.processedInYourBrowser}</span></div>
      </header>

      <div className={styles.container}>
        <GloveMarkingDecoder />

        <section data-tool-reading className={styles.readingGrid} aria-labelledby="glove-buying-checks">
          <div className={styles.checksPanel}>
            <p className={styles.eyebrow}><ListChecks size={15} aria-hidden="true" /> {labels.beforeABulkOrder}</p>
            <h2 id="glove-buying-checks">{labels.takeTheInterpretationBackToTheProduct}</h2>
            <p>{labels.aPerformanceMarkingIsOnePartOfSelecting}</p>
            <ol className={styles.checkList}>{GLOVE_BUYER_CHECKS.map((check, index) => <li key={index}>{text(check)}</li>)}</ol>
            <div className={styles.readingLinks}><Link href="/categories/hand-protection">{labels.browseHandProtection} <ArrowRight size={15} aria-hidden="true" /></Link><Link href="/tools/compliance-checker">{labels.readSafetyFootwearLabels} <ArrowRight size={15} aria-hidden="true" /></Link></div>
          </div>
          <div className={styles.coveragePanel}>
            <p className={styles.eyebrow}><BookOpen size={15} aria-hidden="true" /> {labels.referenceCoverage}</p>
            <h2>{labels.useTheExactEditionShown}</h2>
            <dl className={styles.coverageList}>
              <div><dt>{labels.en388}</dt><dd>{GLOVE_EDITIONS.EN388.map(edition => <span key={edition.value}>{text(edition.label)}</span>)}</dd></div>
              <div><dt>{labels.en407}</dt><dd>{GLOVE_EDITIONS.EN407.map(edition => <span key={edition.value}>{text(edition.label)}</span>)}</dd></div>
            </dl>
            <p>{labels.missingYearsUnsupportedEditionsAndAmendmentsRemainUnresolved}</p>
            <p className={styles.checkedDate}>{labels.sourcesChecked} <time dateTime={GLOVE_REFERENCE_CHECKED}>{text(GLOVE_REFERENCE_CHECKED)}</time></p>
          </div>
        </section>

        <section data-tool-reading className={styles.sourcePanel} aria-labelledby="glove-reference-sources">
          <div><p className={styles.eyebrow}>{labels.readTheSourceContext}</p><h2 id="glove-reference-sources">{labels.primaryReferenceSources}</h2><p>{labels.theSummariesExplainSelectedMarkingFieldsConfirmFull}</p></div>
          <ul className={styles.sourceList}>{GLOVE_REFERENCE_SOURCES.map(source => <li key={source.href}><a href={source.href} target="_blank" rel="noopener noreferrer"><span>{text(source.title)}</span><ArrowRight size={15} aria-hidden="true" /><span className={styles.srOnly}> {labels.opensInANewTab}</span></a><p>{text(source.description)}</p></li>)}</ul>
        </section>

        <section data-tool-reading className={styles.related}><ToolRelatedGuidesSection title={labels.putTheMarkingInItsBuyingContext} description={labels.useTheseGuidesToConnectTheLabelThe} guides={TOOL_RELATED_GUIDES['glove-marking-decoder']} /></section>
      </div>
    </div>
  )
}
