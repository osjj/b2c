import { getLocaleParams } from '@/i18n/params'
import { getPageAlternates, getStorefrontBaseUrl } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { PageAlternatePaths } from '@/modules/home-new/components/PageAlternatePaths'
import { Metadata } from 'next'
import { Link } from '@/i18n/navigation'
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
import { prisma } from '@/lib/prisma'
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

const TRUST_PROOF_ITEMS = [
  {
    title: 'Standards',
    description: 'CE, EN, ANSI/ISEA and buyer-specific standard checks can be mapped before quoting.',
    icon: ShieldCheck,
  },
  {
    title: 'Certification',
    description: 'Certificate samples and product compliance files are available for qualified bulk buyers.',
    icon: Award,
  },
  {
    title: 'Sample docs',
    description: 'Use sample sheets, RFQ templates, and size standards before finalizing order quantities.',
    icon: FileCheck,
  },
  {
    title: 'Factory proof',
    description: 'Direct factory supply with OEM/ODM support, inspection workflow, and repeat order handling.',
    icon: Factory,
  },
]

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

const DEFAULT_PROCUREMENT_RESOURCES: ProcurementResources = {
  eyebrow: 'Related downloads',
  title: 'Turn this solution into a buying brief',
  description:
    'Download the checklist, RFQ template, and size sheet, then send quantities and standards through the quote form.',
  assets: [
    {
      id: 'construction-ppe-checklist',
      href: '/downloads/construction-ppe-checklist.pdf',
      label: 'Checklist PDF',
      description: 'Field-ready construction PPE checklist for site supervisors.',
      action: 'Download',
      isDownload: true,
    },
    {
      id: 'construction-ppe-rfq-template',
      href: '/downloads/construction-ppe-rfq-template',
      label: 'RFQ template',
      description: 'Open the template page before downloading or sending a quote request.',
      action: 'Open template',
      isDownload: false,
    },
    {
      id: 'ppe-size-standards-planning-sheet',
      href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
      label: 'Size sheet',
      description: 'Spreadsheet for sizing, standards, and replacement planning.',
      action: 'Download',
      isDownload: true,
    },
  ],
  relatedLinks: [
    { href: '/blog/construction-ppe-checklist', label: 'Checklist guide' },
    { href: '/blog/bulk-construction-ppe-procurement', label: 'Bulk buying' },
    { href: '/tools/ppe-calculator', label: 'PPE calculator' },
  ],
}

const MINING_PROCUREMENT_RESOURCES: ProcurementResources = {
  eyebrow: 'Mining resources',
  title: 'Turn this mining PPE guide into a buying brief',
  description:
    'Review task, footwear, silica, hearing, and work-area decisions, then send quantities, standards, and documentation requirements through the quote form.',
  assets: [
    {
      id: 'mining-ppe-checklist-by-task',
      href: '/blog/mining-ppe-checklist-by-task',
      label: 'Mining checklist',
      description: 'Task-based checks for drilling, blasting, crushing, haul roads, processing, and maintenance.',
      action: 'Open checklist',
      isDownload: false,
    },
    {
      id: 'mining-quarry-safety-boots-guide',
      href: '/blog/mining-quarry-safety-boots-guide',
      label: 'Safety boots guide',
      description: 'Compare protective toe, metatarsal, puncture, grip, wet-work, fit, and RFQ requirements.',
      action: 'Open guide',
      isDownload: false,
    },
    {
      id: 'mining-silica-dust-controls-respirator-selection',
      href: '/blog/mining-silica-dust-controls-respirator-selection',
      label: 'Silica controls',
      description: 'Exposure monitoring, engineering controls, APF selection, fit testing, and program checks.',
      action: 'Open guide',
      isDownload: false,
    },
    {
      id: 'mining-hearing-protection-guide',
      href: '/blog/mining-hearing-protection-guide',
      label: 'Hearing guide',
      description: 'Connect measured noise, controls, protector fit, compatibility, and replacement planning.',
      action: 'Open guide',
      isDownload: false,
    },
    {
      id: 'open-pit-vs-underground-mining-ppe',
      href: '/blog/open-pit-vs-underground-mining-ppe',
      label: 'Work-area guide',
      description: 'Compare PPE decisions for open-pit, underground, quarry, and processing work areas.',
      action: 'Open guide',
      isDownload: false,
    },
  ],
  relatedLinks: [
    { href: '/categories/head-protection/safety-helmets', label: 'Safety helmets' },
    { href: '/categories/respiratory-protection', label: 'Respiratory protection' },
    { href: '/categories/foot-protection/safety-boots', label: 'Safety boots' },
    { href: '/tools/ppe-calculator', label: 'PPE calculator' },
  ],
}

const WAREHOUSE_PROCUREMENT_RESOURCES: ProcurementResources = {
  eyebrow: 'Warehouse PPE resources',
  title: 'Prepare your warehouse PPE order and issue plan',
  quoteHref: '/contact',
  description:
    'Record task-specific PPE, approved models, sizes, issue quantities, and supplier documents before requesting a warehouse or logistics quote.',
  assets: [
    {
      id: 'warehouse-ppe-checklist',
      href: '/downloads/warehouse-ppe-checklist.csv',
      label: 'Warehouse PPE checklist',
      description: 'Editable CSV for task selection, issue records, and product-document checks.',
      action: 'Download CSV',
      isDownload: true,
    },
    {
      id: 'ppe-size-standards-planning-sheet',
      href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
      label: 'Size and standards sheet',
      description: 'Record approved sizes, standards, and replacement requirements for each item.',
      action: 'Download spreadsheet',
      isDownload: true,
    },
    {
      id: 'ppe-calculator',
      href: '/tools/ppe-calculator',
      label: 'PPE quantity calculator',
      description: 'Estimate quantities, then check the assumptions against your site issue and replacement records.',
      action: 'Open calculator',
      isDownload: false,
    },
  ],
  relatedLinks: [
    { href: '/categories/hand-protection', label: 'Handling gloves' },
    { href: '/categories/foot-protection', label: 'Safety footwear' },
    { href: '/categories/body-protection', label: 'Workwear and visibility' },
    { href: '/tools/size-guide', label: 'Safety footwear sizing' },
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

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await getLocaleParams(params)
  setRequestLocale(locale)
  const solution = await getSolutionBySlug(slug)

  if (!solution) {
    return {
      title: 'Solution Not Found',
      description: 'The requested solution could not be found.',
    }
  }

  const alternates = getPageAlternates(`/solutions/${slug}`, locale)

  const usageScenesLabel = solution.usageScenes
    .slice(0, 2)
    .map((s: string) => formatUsageSceneLabel(s as UsageScene))
    .join(', ')

  const title = solution.seoTitle || solution.title
  const description =
    solution.seoDescription ||
    solution.excerpt ||
    `Discover PPE solutions for ${usageScenesLabel}. Safety equipment, standards, and products.`

  const keywords = solution.seoKeywords
    ? solution.seoKeywords.split(',').map((k: string) => k.trim())
    : [solution.title, usageScenesLabel, 'PPE', 'safety equipment', 'protective gear']

  return {
    title,
    description,
    keywords,
    openGraph: {
      locale: locale === 'en' ? 'en_US' : 'fr',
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
  const solution = await getSolutionBySlug(slug)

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

  if (recommendedSection) {
    if (recommendationMode === 'manual' && manualProductIds.length > 0) {
      const rawProducts = await prisma.product.findMany({
        where: {
          isActive: true,
          id: { in: manualProductIds },
        },
        include: {
          category: true,
          images: { orderBy: { sortOrder: 'asc' }, take: 1 },
          priceTiers: { orderBy: { sortOrder: 'asc' } },
        },
      })

      const productOrder = new Map(manualProductIds.map((id, index) => [id, index]))
      recommendedProducts = rawProducts
        .sort((a, b) => (productOrder.get(a.id) ?? 9999) - (productOrder.get(b.id) ?? 9999))
        .map((product) => ({
          ...product,
          price: Number(product.price),
          comparePrice: product.comparePrice ? Number(product.comparePrice) : null,
          priceTiers: product.priceTiers.map((tier) => ({
            ...tier,
            price: Number(tier.price),
          })),
        }))
    }

    if (recommendationMode === 'rule' && solution.usageScenes.length > 0) {
      const rawProducts = await prisma.product.findMany({
        where: {
          isActive: true,
          usageScenes: { hasSome: solution.usageScenes },
        },
        include: {
          category: true,
          images: { orderBy: { sortOrder: 'asc' }, take: 1 },
          priceTiers: { orderBy: { sortOrder: 'asc' } },
        },
        orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }],
        take: 6,
      })

      recommendedProducts = rawProducts.map((product) => ({
        ...product,
        price: Number(product.price),
        comparePrice: product.comparePrice ? Number(product.comparePrice) : null,
        priceTiers: product.priceTiers.map((tier) => ({
          ...tier,
          price: Number(tier.price),
        })),
      }))
    }
  }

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
  })
  const baseUrl = getStorefrontBaseUrl(locale)
  const solutionPath = `/solutions/${solution.slug}`
  const solutionUrl = `${baseUrl}${solutionPath}`
  const description =
    solution.seoDescription ||
    solution.excerpt ||
    `PPE solution guide for ${solution.title}.`
  const breadcrumbItems = [
    { name: 'Home', url: baseUrl },
    { name: 'Solutions', url: `${baseUrl}/solutions` },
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
    procurement = <ProcurementBrief kind="mining" />
  } else if (slug === DEMOLITION_SOLUTION_SLUG && recommendationMode === 'manual' && recommendedProducts.length > 0) {
    procurement = (
      <div className={styles.kitBrief}>
        <p>{solution.excerpt}</p>
        <Link className={styles.button} href={DEMOLITION_KIT_HREF} data-source={DEMOLITION_KIT_SOURCE}>
          Get a quote for all {recommendedProducts.length} models <ArrowRight size={17} aria-hidden="true" />
        </Link>
        <a href={`#${RECOMMENDED_PPE_BLOCK_KEY}`}>Review the models and specifications</a>
      </div>
    )
  }
  const solutionResourceSections = (
    <>
      <SolutionTrustProofSection />
      <SolutionProcurementDownloads source={solutionSource} solutionSlug={slug} />
      {relatedTools.length > 0 ? (
        <div className={styles.toolResources}>
          <ToolRecommendationsSection
            tools={relatedTools}
            title="Move from PPE guidance to order planning"
            description="These tools help buyers convert the solution into sizing checks, compliance review, quantity planning, and a faster quote request."
          />
        </div>
      ) : null}
    </>
  )

  return (
    <div className={styles.page}>
      <PageAlternatePaths alternatePaths={{ en: solutionPath }} />
      <ArticleJsonLd
        type="TechArticle"
        headline={solution.title}
        description={description}
        url={solutionUrl}
        image={solution.coverImage}
        datePublished={solution.createdAt}
        dateModified={solution.updatedAt}
        publisherLogoUrl={`${getSiteUrl()}/logo.png`}
      />
      <BreadcrumbJsonLd items={breadcrumbItems} />
      <FaqJsonLd items={faqItems} />
      <div className={styles.frame}>
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <ol>
            <li><Link href="/">Home</Link></li>
            <li><Link href="/solutions">Solutions</Link></li>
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
            label: 'Compare PPE kits by role',
          }}
        />

        <div className={styles.layout} data-has-toc={hasToc}>
          {hasToc ? (
            <aside className={styles.sidebar}>
              <TableOfContents items={tocItems} />
            </aside>
          ) : null}
          <div className={styles.article}>
            <SolutionSections sections={sections} productsBySectionKey={productsBySectionKey} />
            {solutionResourceSections}
          </div>
        </div>
      </div>
    </div>
  )
}

function SolutionTrustProofSection() {
  return (
    <section className={styles.proofPanel}>
      <div className={styles.proofCopy}>
        <div className={styles.proofTags}>
          <span className={styles.eyebrow}>Trust proof</span>
          <span className={styles.proofTag}>Standards ready</span>
        </div>
        <h2 className={styles.resourceTitle}>Verify standards before sending an RFQ</h2>
        <p className={styles.resourceCopy}>
          Review the required standards, certificate samples, document needs, and factory capability before confirming
          quantities, packaging, and delivery details.
        </p>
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
          alt="Laifappe PPE certification document sample"
          fill
          sizes="(max-width: 1120px) 90vw, 260px"
        />
      </div>
    </section>
  )
}

function SolutionProcurementDownloads({ source, solutionSlug }: { source: string; solutionSlug: string }) {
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
        >
          Request quote
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
      <div className={styles.downloadGrid} data-columns={assetGridColumns}>
        {resources.assets.map((asset) => {
          const ResourceLink = asset.isDownload ? 'a' : Link
          return (
            <ResourceLink
              key={asset.id}
              href={asset.href}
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
                {asset.action}
                <ArrowRight size={14} aria-hidden="true" />
              </span>
            </ResourceLink>
          )
        })}
      </div>
      <div className={styles.relatedLinks}>
        {resources.relatedLinks.map((item) => (
          <Link key={item.href} href={item.href}>
            <CheckCircle2 size={15} aria-hidden="true" />
            {item.label}
          </Link>
        ))}
      </div>
    </section>
  )
}
