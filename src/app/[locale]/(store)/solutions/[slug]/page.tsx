import { localizedOpenGraph } from '@/lib/seo-alternates'
import { useLocale, useTranslations } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { getLocaleParams } from '@/i18n/params'
import { getPageAlternates, getStorefrontBaseUrl } from '@/i18n/metadata'
import { notFound } from 'next/navigation'
import { PageAlternatePaths } from '@/modules/home-new/components/PageAlternatePaths'
import { Metadata } from 'next'
import { getPathname, Link } from '@/i18n/navigation'
import Image from 'next/image'
import {
  ArrowRight,
  Award,
  BadgeCheck,
  CheckCircle2,
  Download,
  Factory,
  FileCheck,
  ShieldCheck,
} from 'lucide-react'
import { getSolutionBySlug } from '@/actions/solutions'
import { formatUsageSceneLabel, type UsageScene } from '@/lib/usage-scenes'
import { SolutionHero, SolutionSections } from '@/components/store/solution-detail'
import { ProcurementBrief } from '@/components/store/procurement-brief'
import { DEMOLITION_KIT_HREF, DEMOLITION_KIT_SOURCE, DEMOLITION_SOLUTION_SLUG } from '@/lib/demolition-kit'
import { TableOfContents } from '@/components/store/solution-detail/table-of-contents'
import { ToolRecommendationsSection } from '@/components/store/tool-recommendations-section'
import type { SolutionSectionItem } from '@/types/solution'
import type { SectionFaqData } from '@/types/solution'
import { getProducts } from '@/actions/products'
import { getPublishedFrPaths } from '@/lib/published-fr-paths'
import { canShowStorefrontLink } from '@/i18n/published-links'
import {
  RECOMMENDED_PPE_BLOCK_KEY,
  resolveRecommendationMode,
} from '@/lib/solution-recommendations'
import { getToolRecommendationsForSolution } from '@/lib/tool-recommendations'
import type { ProductImage, Category } from '@prisma/client'
import { getSiteUrl } from '@/lib/site-url'
import { ArticleJsonLd, BreadcrumbJsonLd, FaqJsonLd } from '@/components/seo'
import styles from '@/components/store/solution-detail/solution-detail.module.css'

type Props = {
  params: Promise<{ locale: string; slug: string }>
}

export const revalidate = 3600
export const dynamic = 'force-static'

type RecommendedProduct = {
  id: string
  name: string
  slug: string
  description: string | null
  price: number
  comparePrice: number | null
  stock: number
  isActive: boolean
  isFeatured: boolean
  images: ProductImage[]
  category: Category | null
  priceTiers?: Array<{
    id: string
    minQuantity: number
    maxQuantity: number | null
    price: number
    sortOrder: number
  }>
}

type ProcurementResource = {
  id: string
  href: string
  label: string
  description: string
  action: string
  isDownload: boolean
}

type ProcurementResources = {
  eyebrow: string
  title: string
  description: string
  quoteHref?: string
  assets: ProcurementResource[]
  relatedLinks: Array<{
    href: string
    label: string
  }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await getLocaleParams(params)
  setRequestLocale(locale)
  const t = await getTranslations('Content')
  const solution = await getSolutionBySlug(slug, locale)

  if (!solution) {
    return {
      title: t('solutionNotFound'),
      description: t('theRequestedSolutionCouldNotBeFound'),
    }
  }

  const alternates = getPageAlternates(`/solutions/${slug}`, locale, solution.availableLocales)

  const usageScenesLabel = solution.usageScenes
    .slice(0, 2)
    .map((s: string) => formatUsageSceneLabel(s as UsageScene, locale))
    .join(', ')

  const title = solution.seoTitle || solution.title
  const description =
    solution.seoDescription ||
    solution.excerpt ||
    t('discoverPPESolutionsForArg1SafetyEquipmentStandards', { arg1: usageScenesLabel })

  const keywords = solution.seoKeywords
    ? solution.seoKeywords.split(',').map((k: string) => k.trim())
    : [solution.title, usageScenesLabel, 'PPE', t('safetyEquipment'), t('protectiveGear')]

  return {
    title,
    description,
    keywords,
    openGraph: {
      ...localizedOpenGraph(locale, alternates.languages),
      title,
      description,
      url: alternates.canonical,
      siteName: 'Laifappe',
      images: solution.coverImage
        ? [
            {
              url: solution.coverImage,
              width: 1200,
              height: 630,
              alt: solution.title,
            },
          ]
        : [],
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: solution.coverImage ? [solution.coverImage] : [],
    },
    alternates,
  }
}

export default async function SolutionDetailPage({ params }: Props) {
  const { locale, slug } = await getLocaleParams(params)
  setRequestLocale(locale)
  const t = await getTranslations('Content')
  const solution = await getSolutionBySlug(slug, locale)

  if (!solution) {
    notFound()
  }

  const sections = ((solution.sections || []) as unknown as SolutionSectionItem[])
    .filter((section) => section.enabled)
    .sort((a, b) => a.sort - b.sort)

  const warehouseKitSection = slug === 'ppe-safety-equipment-for-warehouse-logistics'
    ? sections.find((section) => section.key === 'task-based-ppe' && section.type === 'table')
    : undefined

  const recommendedSection = sections.find((section) => section.key === RECOMMENDED_PPE_BLOCK_KEY)
  const recommendationMode = resolveRecommendationMode(
    (recommendedSection?.data as { mode?: unknown } | undefined)?.mode
  )
  const manualProductIds = (solution.productLinks || [])
    .filter((link) => link.blockKey === RECOMMENDED_PPE_BLOCK_KEY)
    .sort((a, b) => a.sort - b.sort)
    .map((link) => link.productId)

  let recommendedProducts: RecommendedProduct[] = []
  if (recommendedSection && recommendationMode === 'manual' && manualProductIds.length) {
    const { products } = await getProducts({ ids: manualProductIds, activeOnly: true, limit: manualProductIds.length }, locale)
    const byId = new Map(products.map((product) => [product.id, product]))
    recommendedProducts = manualProductIds.flatMap((id) => byId.get(id) ?? [])
  } else if (recommendedSection && recommendationMode === 'rule' && solution.usageScenes.length) {
    const { products } = await getProducts({
      usageScenes: solution.usageScenes, activeOnly: true, orderBy: 'featured', limit: 6,
    }, locale)
    recommendedProducts = products
  }

  const publishedFrPaths = locale === 'fr' ? await getPublishedFrPaths() : undefined
  const productsBySectionKey =
    recommendedSection && recommendedProducts.length > 0
      ? { [recommendedSection.key]: recommendedProducts }
      : {}

  const tocItems = sections
    .filter((section) => section.title)
    .map((section) => ({ id: section.key, title: section.title as string }))
  const hasToc = tocItems.length > 0
  const relatedTools = getToolRecommendationsForSolution({
    slug,
    title: solution.title,
    excerpt: solution.excerpt,
    usageScenes: solution.usageScenes,
  }, locale)
  const baseUrl = getStorefrontBaseUrl(locale)
  const solutionPath = `/solutions/${solution.slug}`
  const solutionUrl = `${baseUrl}${solutionPath}`
  const description =
    solution.seoDescription ||
    solution.excerpt ||
    t('pPESolutionGuideForArg1', { arg1: solution.title })
  const breadcrumbItems = [
    { name: t('home'), url: baseUrl },
    { name: t('solutions'), url: `${baseUrl}/solutions` },
    { name: solution.title, url: solutionUrl },
  ]
  const faqItems = sections.flatMap((section) => {
    if (section.type !== 'faq') {
      return []
    }

    const data = section.data as SectionFaqData
    return Array.isArray(data.items)
      ? data.items
          .filter((item) => item.q && item.a)
          .map((item) => ({ question: item.q, answer: item.a }))
      : []
  })
  const solutionSource = `solution-${slug}`
  let procurement
  if (slug === 'ppe-safety-equipment-for-mining-quarrying') {
    procurement = <ProcurementBrief kind="mining" locale={locale} publishedFrPaths={publishedFrPaths} />
  } else if (slug === DEMOLITION_SOLUTION_SLUG && recommendationMode === 'manual' && recommendedProducts.length > 0) {
    procurement = (
      <div className={styles.kitBrief}>
        <p>{solution.excerpt}</p>
        <Link className={styles.button} href={DEMOLITION_KIT_HREF} data-source={DEMOLITION_KIT_SOURCE}>{t('getAQuoteForAll')} {recommendedProducts.length} {t('models')} <ArrowRight size={17} aria-hidden="true" />
        </Link>
        <a href={`#${RECOMMENDED_PPE_BLOCK_KEY}`}>{t('reviewTheModelsAndSpecifications')}</a>
      </div>
    )
  }
  const solutionResourceSections = (
    <>
      <SolutionTrustProofSection />
      <SolutionProcurementDownloads source={solutionSource} solutionSlug={slug} publishedFrPaths={publishedFrPaths} />
      {relatedTools.length > 0 ? (
        <div className={styles.toolResources}>
          <ToolRecommendationsSection
            tools={relatedTools}
            title={t('moveFromPPEGuidanceToOrderPlanning')}
            description={t('theseToolsHelpBuyersConvertTheSolutionInto')}
          />
        </div>
      ) : null}
    </>
  )

  return (
    <div className={styles.page}>
      <PageAlternatePaths alternatePaths={{ en: solutionPath, fr: solution.availableLocales.includes('fr') ? solutionPath : null }} />
      <ArticleJsonLd
        locale={locale}
        type="TechArticle"
        headline={solution.title}
        description={description}
        url={solutionUrl}
        image={solution.coverImage}
        datePublished={solution.createdAt}
        dateModified={solution.updatedAt}
        publisherLogoUrl={`${getSiteUrl()}/logo.png`}
      />
      <BreadcrumbJsonLd locale={locale} items={breadcrumbItems} />
      <FaqJsonLd locale={locale} items={faqItems} />
      <div className={styles.frame}>
        <nav className={styles.breadcrumb} aria-label={t('breadcrumb')}>
          <ol>
            <li><Link href="/">{t('home')}</Link></li>
            <li><Link href="/solutions">{t('solutions')}</Link></li>
            <li aria-current="page">{solution.title}</li>
          </ol>
        </nav>

        <SolutionHero
          procurement={procurement}
          coverQuality={slug === 'ppe-safety-equipment-for-mining-quarrying' ? 60 : undefined}
          title={solution.title}
          excerpt={solution.excerpt}
          usageScenes={solution.usageScenes}
          coverImage={solution.coverImage}
          sectionLink={warehouseKitSection && {
            href: `#${warehouseKitSection.key}`,
            label: t('comparePPEKitsByRole'),
          }}
        />

        <div className={styles.layout} data-has-toc={hasToc}>
          {hasToc ? (
            <aside className={styles.sidebar}>
              <TableOfContents items={tocItems} />
            </aside>
          ) : null}
          <div className={styles.article}>
            <SolutionSections sections={sections} productsBySectionKey={productsBySectionKey} publishedFrPaths={publishedFrPaths} />
            {solutionResourceSections}
          </div>
        </div>
      </div>
    </div>
  )
}

function SolutionTrustProofSection() {
  const t = useTranslations('Content')
  const TRUST_PROOF_ITEMS = [
    {
      title: t('standards'),
      description: t('cEENANSIISEAAndBuyerSpecificStandard'),
      icon: ShieldCheck,
    },
    {
      title: t('certification'),
      description: t('certificateSamplesAndProductComplianceFilesAreAvailable'),
      icon: Award,
    },
    {
      title: t('sampleDocs'),
      description: t('useSampleSheetsRFQTemplatesAndSizeStandards'),
      icon: FileCheck,
    },
    {
      title: t('factoryProof'),
      description: t('directFactorySupplyWithOEMODMSupportInspection'),
      icon: Factory,
    },
  ]
  return (
    <section className={styles.proofPanel}>
      <div className={styles.proofCopy}>
        <div className={styles.proofTags}>
          <span className={styles.eyebrow}>{t('trustProof')}</span>
          <span className={styles.proofTag}>{t('standardsReady')}</span>
        </div>
        <h2 className={styles.resourceTitle}>{t('verifyStandardsBeforeSendingAnRFQ')}</h2>
        <p className={styles.resourceCopy}>{t('reviewTheRequiredStandardsCertificateSamplesDocumentNeeds')}</p>
        <div className={styles.proofItems}>
          {TRUST_PROOF_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <article key={item.title} className={styles.subCard}>
                <h3 className={styles.resourceLabel}>
                  <Icon size={16} aria-hidden="true" />
                  {item.title}
                </h3>
                <p>{item.description}</p>
              </article>
            )
          })}
        </div>
      </div>
      <div className={styles.proofImage}>
        <Image
          src="/newpage/xuanchuan/zhengshu02.png"
          alt={t('laifappePPECertificationDocumentSample')}
          fill
          sizes="(max-width: 1120px) 90vw, 260px"
        />
      </div>
    </section>
  )
}

function SolutionProcurementDownloads({ source, solutionSlug, publishedFrPaths }: {
  source: string; solutionSlug: string; publishedFrPaths?: ReadonlySet<string>
}) {
  const t = useTranslations('Content')
  const locale = useLocale()
  const DEFAULT_PROCUREMENT_RESOURCES: ProcurementResources = {
    eyebrow: t('relatedDownloads'),
    title: t('turnThisSolutionIntoABuyingBrief'),
    description:
      t('downloadTheChecklistRFQTemplateAndSizeSheet'),
    assets: [
      {
        id: 'construction-ppe-checklist',
        href: '/downloads/construction-ppe-checklist.pdf',
        label: t('checklistPDF'),
        description: t('fieldReadyConstructionPPEChecklistForSiteSupervisors'),
        action: t('downloadFile'),
        isDownload: true,
      },
      {
        id: 'construction-ppe-rfq-template',
        href: '/downloads/construction-ppe-rfq-template',
        label: t('rFQTemplate'),
        description: t('openTheTemplatePageBeforeDownloadingOrSending'),
        action: t('openTemplate'),
        isDownload: false,
      },
      {
        id: 'ppe-size-standards-planning-sheet',
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: t('sizeSheet'),
        description: t('spreadsheetForSizingStandardsAndReplacementPlanning'),
        action: t('downloadFile'),
        isDownload: true,
      },
    ],
    relatedLinks: [
      { href: '/blog/construction-ppe-checklist', label: t('checklistGuide') },
      { href: '/blog/bulk-construction-ppe-procurement', label: t('bulkBuying') },
      { href: '/tools/ppe-calculator', label: t('pPECalculator') },
    ],
  }

  const MINING_PROCUREMENT_RESOURCES: ProcurementResources = {
    eyebrow: t('miningResources'),
    title: t('turnThisMiningPPEGuideIntoABuying'),
    description:
      t('reviewTaskFootwearSilicaHearingAndWorkArea'),
    assets: [
      {
        id: 'mining-ppe-checklist-by-task',
        href: '/blog/mining-ppe-checklist-by-task',
        label: t('miningChecklist'),
        description: t('taskBasedChecksForDrillingBlastingCrushingHaul'),
        action: t('openChecklist'),
        isDownload: false,
      },
      {
        id: 'mining-quarry-safety-boots-guide',
        href: '/blog/mining-quarry-safety-boots-guide',
        label: t('safetyBootsGuide'),
        description: t('compareProtectiveToeMetatarsalPunctureGripWetWork'),
        action: t('openGuide'),
        isDownload: false,
      },
      {
        id: 'mining-silica-dust-controls-respirator-selection',
        href: '/blog/mining-silica-dust-controls-respirator-selection',
        label: t('silicaControls'),
        description: t('exposureMonitoringEngineeringControlsAPFSelectionFitTesting'),
        action: t('openGuide'),
        isDownload: false,
      },
      {
        id: 'mining-hearing-protection-guide',
        href: '/blog/mining-hearing-protection-guide',
        label: t('hearingGuide'),
        description: t('connectMeasuredNoiseControlsProtectorFitCompatibilityAnd'),
        action: t('openGuide'),
        isDownload: false,
      },
      {
        id: 'open-pit-vs-underground-mining-ppe',
        href: '/blog/open-pit-vs-underground-mining-ppe',
        label: t('workAreaGuide'),
        description: t('comparePPEDecisionsForOpenPitUndergroundQuarry'),
        action: t('openGuide'),
        isDownload: false,
      },
    ],
    relatedLinks: [
      { href: '/categories/head-protection/safety-helmets', label: t('safetyHelmets') },
      { href: '/categories/respiratory-protection', label: t('respiratoryProtection') },
      { href: '/categories/foot-protection/safety-boots', label: t('safetyBoots') },
      { href: '/tools/ppe-calculator', label: t('pPECalculator') },
    ],
  }

  const WAREHOUSE_PROCUREMENT_RESOURCES: ProcurementResources = {
    eyebrow: t('warehousePPEResources'),
    title: t('prepareYourWarehousePPEOrderAndIssuePlan'),
    quoteHref: '/contact',
    description:
      t('recordTaskSpecificPPEApprovedModelsSizesIssue'),
    assets: [
      {
        id: 'warehouse-ppe-checklist',
        href: '/downloads/warehouse-ppe-checklist.csv',
        label: t('warehousePPEChecklist'),
        description: t('editableCSVForTaskSelectionIssueRecordsAnd'),
        action: t('downloadCsv'),
        isDownload: true,
      },
      {
        id: 'ppe-size-standards-planning-sheet',
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: t('sizeAndStandardsSheet'),
        description: t('recordApprovedSizesStandardsAndReplacementRequirementsFor'),
        action: t('downloadSpreadsheet'),
        isDownload: true,
      },
      {
        id: 'ppe-calculator',
        href: '/tools/ppe-calculator',
        label: t('pPEQuantityCalculator'),
        description: t('estimateQuantitiesThenCheckTheAssumptionsAgainstYour'),
        action: t('openCalculator'),
        isDownload: false,
      },
    ],
    relatedLinks: [
      { href: '/categories/hand-protection', label: t('handlingGloves') },
      { href: '/categories/foot-protection', label: t('safetyFootwear') },
      { href: '/categories/body-protection', label: t('workwearAndVisibility') },
      { href: '/tools/size-guide', label: t('safetyFootwearSizing') },
    ],
  }

  function getProcurementResources(solutionSlug: string): ProcurementResources {
    if (solutionSlug === 'ppe-safety-equipment-for-warehouse-logistics') {
      return WAREHOUSE_PROCUREMENT_RESOURCES
    }

    return solutionSlug === 'ppe-safety-equipment-for-mining-quarrying'
      ? MINING_PROCUREMENT_RESOURCES
      : DEFAULT_PROCUREMENT_RESOURCES
  }
  const resources = getProcurementResources(solutionSlug)
  const assetGridColumns =
    solutionSlug === 'ppe-safety-equipment-for-mining-quarrying' ? 'two' : 'three'

  return (
    <section className={styles.downloads}>
      <div className={styles.downloadsHeading}>
        <div>
          <p className={styles.eyebrow}>{resources.eyebrow}</p>
          <h2 className={styles.resourceTitle}>{resources.title}</h2>
          <p className={styles.resourceCopy}>{resources.description}</p>
        </div>
        <Link
          href={resources.quoteHref ?? '/quote'}
          data-source={source}
          className={styles.button}
          data-variant="outline"
        >{t('requestQuote')}<ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
      <div className={styles.downloadGrid} data-columns={assetGridColumns}>
        {resources.assets.filter((asset) => !publishedFrPaths || canShowStorefrontLink(asset.href, publishedFrPaths)).map((asset) => {
          const downloadRoute = asset.href.startsWith('/downloads/')
          const ResourceLink = downloadRoute ? 'a' : Link
          const href = downloadRoute && !asset.isDownload ? getPathname({ href: asset.href, locale }) : asset.href
          return (
            <ResourceLink
              key={asset.id}
              href={href}
              data-source={source}
              download={asset.isDownload ? true : undefined}
              data-download-asset={asset.isDownload ? asset.id : undefined}
              data-download-source={asset.isDownload ? source : undefined}
              className={styles.downloadCard}
            >
              {asset.isDownload ? <Download size={17} aria-hidden="true" /> : <BadgeCheck size={17} aria-hidden="true" />}
              <strong>{asset.label}</strong>
              <p>{asset.description}</p>
              <span className={styles.downloadAction}>
                {asset.action}{asset.isDownload && locale === 'fr' && ' (EN)'}
                <ArrowRight size={14} aria-hidden="true" />
              </span>
            </ResourceLink>
          )
        })}
      </div>
      <div className={styles.relatedLinks}>
        {resources.relatedLinks.filter((item) => !publishedFrPaths || canShowStorefrontLink(item.href, publishedFrPaths)).map((item) => (
          <Link key={item.href} href={item.href}>
            <CheckCircle2 size={15} aria-hidden="true" />
            {item.label}
          </Link>
        ))}
      </div>
    </section>
  )
}
