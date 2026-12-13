import { JsonLd } from '@/components/seo/json-ld'
import { getToolCopy, localizeToolMetadata } from '@/lib/tool-copy'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata, getStorefrontBaseUrl } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { ArrowRight } from 'lucide-react'
import { ToolRelatedGuidesSection } from '@/components/store/tool-related-guides-section'
import { TOOL_RELATED_GUIDES } from '@/lib/tool-related-guides'
import theme from '../tools-theme.module.css'
import { ToolIntro } from '../tool-intro'
import styles from './allocation.module.css'
import { AllocationWorkbench } from './allocation-workbench'

const TITLE = 'Safety Footwear Bulk Size Allocator | Excel Order Plan'
const DESCRIPTION = 'Turn safety footwear size counts into a bulk order plan. Group model, color and size, add spare pairs, adjust final quantities and export Excel or prepare an RFQ.'
const PATH = '/tools/footwear-size-allocation'

export const generateMetadata = createPageMetadata('/tools/footwear-size-allocation', locale => localizeToolMetadata(locale, {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: 'website',
    images: [{ url: '/og-image-main.webp', width: 1200, height: 630, alt: 'Safety footwear bulk size allocation workbench' }],
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: ['/og-image-main.webp'] },
}))

export default async function FootwearSizeAllocationPage({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)
  const { labels } = getToolCopy(locale)

  const siteUrl = getStorefrontBaseUrl(locale)
  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    inLanguage: locale,
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'Tools', item: `${siteUrl}/tools` },
      { '@type': 'ListItem', position: 3, name: 'Footwear size allocator', item: `${siteUrl}${PATH}` },
    ],
  }

  return (
    <div className={`${theme.page} ${styles.page}`}>
      <JsonLd data={localizeToolMetadata(locale, breadcrumb)} />
      <ToolIntro slug="footwear-size-allocation" locale={locale} />

      <div className={styles.container}>
        <AllocationWorkbench />
        <section data-tool-reading className={styles.reading} aria-labelledby="allocation-method-title">
          <div>
            <p className={styles.eyebrow}>{labels.beforePlacingAnOrder}</p>
            <h2 id="allocation-method-title">{labels.aSizePlanStartsWithConfirmedFit}</h2>
            <p>{labels.thisToolOrganizesTheCountsYouProvideKeep}</p>
            <Link href="/tools/size-guide">{labels.openTheSafetyBootSizeGuide} <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <ol className={styles.methodList}>
            <li><strong>{labels.groupFirst}</strong> {labels.matchingModelColorSizeSystemAndSizeAre}</li>
            <li><strong>{labels.roundSparePairsUp}</strong> {labels.at10AGroupedDemandOf15Pairs}</li>
            <li><strong>{labels.confirmTheFinalOrder}</strong> {labels.adjustAnyRecommendedQuantityToAWholeNumber}</li>
          </ol>
        </section>

        <section data-tool-reading className={styles.related}>
          <ToolRelatedGuidesSection
            title={labels.prepareYourFootwearOrderWithConfidence}
            description={labels.reviewModelSelectionSampleApprovalAndBulkPurchasing}
            guides={TOOL_RELATED_GUIDES['footwear-size-allocation']}
          />
        </section>
      </div>
    </div>
  )
}
