import { useLocale, useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import type { CopyTranslator } from '@/i18n/messages'
import Image from "next/image"
import { Link } from "@/i18n/navigation"
import { PriceDisplay } from "@/components/currency/PriceDisplay"
import type { AppLocale } from "@/i18n/routing"
import { getPublishedFrPaths } from "@/lib/published-fr-paths"
import { getNavigationCategories } from "../lib/navigation-data"
import { ViewportImage } from "@/components/ui/viewport-image"
import { buildCategoryPagePath } from "@/lib/category-pagination"
import { StorefrontPhoneList } from "@/components/store/storefront-phone-list"
import { storefrontEmails } from "@/lib/storefront-contacts"
import { Suspense, type CSSProperties, type ReactNode } from "react"
import { ArrowDown, CheckCircle2, Clock3, Globe, Mail, MapPin, Monitor, MoveRight, Shield } from "lucide-react"
import { getHomeFeaturedProducts, getHomeSolutions } from "../lib/home-data"
import { formatUsageSceneLabel, USAGE_SCENES, type UsageScene } from "@/types/solution"
import { ASSET_BASE, getCatalogProofProducts, getProtectionCards, getFacilityImages, getTestimonials, type CategoryCard } from "./data"
import { BackToTop } from "./BackToTop"
import { DeferredBackgroundSection } from "./DeferredBackgroundSection"
import { FactoryTourDialog } from "./FactoryTourDialog"
import { HeroBackground } from "./HeroBackground"
import { HomeLogoPreviewStrip } from "./HomeLogoPreviewStrip"
import { HomeMotion } from "./HomeMotion"
import { StorefrontNav } from "./StorefrontNav"
import { PagePathsProvider } from "./PageAlternatePaths"
import { QuoteDrawer, QuoteRequestForm } from "./QuoteRequestForm"
import { SectionHeader } from "./SectionHeader"
import styles from "./home-new.module.css"
import editorial from "./home-catalog-editorial.module.css"
import industrial from "./industrial-home.module.css"
import manufacturing from "./home-manufacturing.module.css"
import footer from "./storefront-footer.module.css"
import quality from "./home-quality.module.css"
import motionStyles from "./home-motion.module.css"

type FeaturedProductsData = NonNullable<Awaited<ReturnType<typeof getHomeFeaturedProducts>>>
type FeaturedProduct = FeaturedProductsData["products"][number]
type HomeSolutionsData = NonNullable<Awaited<ReturnType<typeof getHomeSolutions>>>
type HomeSolution = HomeSolutionsData["solutions"][number]

const CATEGORY_CARD_ASSETS = `${ASSET_BASE}/category-cards`
// Native lazy loading can request both rows of cards while the hero is still loading.
const CATEGORY_IMAGE_MARGIN = "80px 0px"
const STOREFRONT_TOP_ID = "storefront-top"

async function FeaturedProducts({ locale }: { locale: AppLocale }) {
  const data = await getHomeFeaturedProducts(locale)
  return <FeaturedProductsSection data={data} />
}

async function HomeSolutions({ locale }: { locale: AppLocale }) {
  const [data, paths] = await Promise.all([getHomeSolutions(locale), locale === 'fr' ? getPublishedFrPaths() : null])
  return <IndustriesSection data={data} publishedPaths={paths} />
}

function HomeSectionPlaceholder({ section }: { section: "products" | "solutions" }) {
  const t = useTranslations('Home')

  return (
    <div
      className={section === "products" ? styles.productsPlaceholder : styles.solutionsPlaceholder}
      role="status"
      aria-label={section === "products" ? t('loadingFeaturedProducts') : t('loadingIndustrySolutions')}
    />
  )
}

function getProductTag(product: FeaturedProduct, index: number) {
  if (product.sku) return product.sku

  const slugToken = product.slug.split("-").at(-1)
  return slugToken ? slugToken.toUpperCase().slice(0, 10) : `SKU ${index + 1}`
}

function isUsageScene(scene: string): scene is UsageScene {
  return (USAGE_SCENES as readonly string[]).includes(scene)
}

function getSolutionSceneLabel(solution: HomeSolution, locale: AppLocale, fallback: string) {
  const scene = solution.usageScenes[0]
  return scene && isUsageScene(scene) ? formatUsageSceneLabel(scene, locale) : fallback
}

export function NewHomePage({ locale }: { locale: AppLocale }) {
  const t = useTranslations('Home')

  const categoryData = getNavigationCategories(locale)

  return (
    <NewHomeShell>
      <StorefrontNav locale={locale} categoryData={categoryData} />
      <main className={industrial.home}>
        <HomeMotion />
        <HeroSection />
        <div className={industrial.container}>
          <div className={motionStyles.hazardTapeWrap} data-motion-tape-wrap="true">
            <div className={motionStyles.hazardTape} aria-hidden="true" />
            <ul
              className={`${industrial.capabilities} ${motionStyles.capabilitiesStriped}`}
              aria-label={t('ppeSourcingCapabilities')}
            >
              <li>{t('productSourcing')}</li>
              <li>{t('oemBranding')}</li>
              <li>{t('qualityDocumentation')}</li>
              <li>{t('exportCoordination')}</li>
            </ul>
            <div className={`${motionStyles.hazardTape} ${motionStyles.hazardTapeReverse}`} aria-hidden="true" />
          </div>
        </div>
        <CategorySection locale={locale} categoryData={categoryData} />
        <FactoryProcurementSection />
        <HomeBuyerProof />
        <TrustStrip />
        <WhyUsSection />
        <OemOdmSection locale={locale} />
        <Suspense fallback={<HomeSectionPlaceholder section="products" />}>
          <FeaturedProducts locale={locale} />
        </Suspense>
        <FactoryFullSection />
        <HowToOrderSection />
        <Suspense fallback={<HomeSectionPlaceholder section="solutions" />}>
          <HomeSolutions locale={locale} />
        </Suspense>
        <CertificationsSection />
        <FacilitySection />
        <TestimonialsSection />
        <QuoteBand />
        <QuoteSection />
      </main>
      <NewHomeFooter />
    </NewHomeShell>
  )
}

export function NewHomeShell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.page} id={STOREFRONT_TOP_ID} tabIndex={-1}>
      <noscript>
        <style>{`.${styles.deferredBackground} { --home-section-image: var(--home-section-background); }`}</style>
      </noscript>
      <PagePathsProvider>{children}</PagePathsProvider>
      <BackToTop focusTargetId={STOREFRONT_TOP_ID} />
    </div>
  )
}

function HeroSection() {
  const t = useTranslations('Home')

  const heroImages = [
    "https://shop.laifappe.com/homepage/hero/hero01-63d4a5b25b.webp",
    "https://shop.laifappe.com/homepage/hero/hero02-85c45b29a2.webp",
    "https://shop.laifappe.com/homepage/hero/hero03-348c52a45c.webp",
    "https://shop.laifappe.com/homepage/hero/hero04-e302dc0bc7.webp",
  ]
  const heroAssetBase = "https://shop.laifappe.com/homepage/hero/"
  const firstSlide = {
    src: `${heroAssetBase}hero01-1280w-5421d264eef5.webp`,
    srcSet: [
      `${heroAssetBase}hero01-640w-a976e924a971.webp 640w`,
      `${heroAssetBase}hero01-828w-43cb19a05ca3.webp 828w`,
      `${heroAssetBase}hero01-1280w-5421d264eef5.webp 1280w`,
      `${heroAssetBase}hero01-1672w-9e191427d07d.webp 1672w`,
    ].join(", "),
  }

  return (
    <section className={industrial.hero} aria-labelledby="home-title">
      <div className={`${industrial.heroPhoto} ${motionStyles.heroPhotoMotion}`}>
        <HeroBackground images={heroImages} firstSlide={firstSlide} />
      </div>
      <div className={`${industrial.container} ${industrial.heroInner}`}>
        <div className={industrial.heroCopy}>
          <span className={`${industrial.heroMark} ${motionStyles.heroMarkMotion}`} aria-hidden="true">
            <span /><span /><span />
          </span>
          <h1 id="home-title">
            <span className={motionStyles.heroLine}>
              <span className={motionStyles.heroLineText}>{t('ppeBuilt')}</span>
            </span>{" "}
            <br />
            <span className={`${motionStyles.heroLine} ${motionStyles.heroLineSecond}`}>
              <span className={motionStyles.heroLineText}>{t('forWork')}</span>
            </span>
          </h1>
          <p className={motionStyles.heroSubMotion}>{t('ppeManufacturerAndOemOdmSupplierForIndustrialBuyersSourcing')}</p>
          <div className={`${industrial.heroActions} ${motionStyles.heroActionsMotion}`}>
            <Link className={`${industrial.action} ${industrial.actionSolid} ${motionStyles.actionSheen}`} href="/products">{t('browseProducts')}{' '}<MoveRight aria-hidden="true" size={18} />
            </Link>
            <QuoteDrawer
              source="Hero Get Instant Quote"
              trigger={
                <button className={`${industrial.action} ${motionStyles.actionSheen}`} type="button">{t('requestQuote')}{' '}<MoveRight aria-hidden="true" size={18} />
                </button>
              }
            />
          </div>
        </div>
      </div>
    </section>
  )
}

function HomeBuyerProof() {
  const t = useTranslations('Home')

  return (
    <section className={`${industrial.container} ${manufacturing.section}`} aria-labelledby="home-buyer-proof">
      <header className={`${manufacturing.heading} ${motionStyles.headingReveal}`} data-motion-reveal="true">
        <p className={`${manufacturing.kicker} ${motionStyles.kickerBar}`}>{t('trustedBy500BuyersAcross50Countries')}</p>
        <h2 id="home-buyer-proof">{t('professionalPpeManufacturingSolutions')}</h2>
      </header>
      <div className={manufacturing.buyerBody}>
        <div className={manufacturing.proofPanel}>
          <p className={manufacturing.intro}>
            <strong>{t('leadingManufacturerOfPersonalProtectiveEquipmentForExtremeEnvironments')}</strong>{" "}{t('safetyGlovesFootwearWorkwearAndMoreWithGlobalCertifications')}</p>
          <div className={manufacturing.certifications}>
            <span className={manufacturing.kicker}>{t('certified')}</span>
            <ul>
              {[t('ceEn'), "ISO 9001:2015", "ANSI/ISEA", "EN 388", t('bsci')].map((cert) => (
                <li key={cert}>{cert}</li>
              ))}
            </ul>
          </div>
          <ul className={manufacturing.proofProducts} aria-label={t('currentCatalogProductExamples')}>
            {getCatalogProofProducts(t).map((product) => (
              <li className={manufacturing.proofItem} key={`${product.certification}-${product.name}`}>
                <span className={manufacturing.proofImage}>
                  <Image src={product.image} alt="" fill sizes="54px" />
                </span>
                <span>
                  <small>{product.certification}</small>
                  <strong>{product.name}</strong>
                </span>
              </li>
            ))}
          </ul>
          <a
            className={industrial.action}
            href="https://shop.laifappe.com/LAIFA_PPE_catalog.pdf"
            rel="noopener noreferrer"
            target="_blank"
          >
            <span aria-hidden="true">&darr;</span>{t('downloadCatalog')}</a>
        </div>
        <QuoteRequestForm className={`${industrial.buyerForm} ${manufacturing.form}`} compact source="Hero FAST RFQ" />
      </div>
      <dl className={`${manufacturing.metrics} ${motionStyles.gaugeMetrics}`} data-motion-reveal="true">
        {[
          { value: "20+", unit: t('yearsUnit'), label: t('yearsExperience'), gauge: 0.82 },
          { value: "50+", label: t('exportCountries'), gauge: 0.74 },
          { value: t('1m'), label: t('unitsYear'), gauge: 0.96 },
          { value: "100+", label: t('skilledWorkers'), gauge: 0.68 },
          { value: "24", unit: "h", label: t('quoteResponse'), gauge: 1 },
        ].map(({ value, unit, label, gauge }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}{unit ? <span>&nbsp;{unit}</span> : null}</dd>
            <span className={motionStyles.gaugeTrack} aria-hidden="true">
              <span
                className={motionStyles.gaugeFill}
                style={{ "--gauge-value": gauge } as CSSProperties}
              />
            </span>
          </div>
        ))}
      </dl>
    </section>
  )
}

function TrustStrip() {
  const t = useTranslations('Home')

  const items = [
    { icon: Shield, label: t('ceCertifiedEnStandards') },
    { icon: CheckCircle2, label: t('isoQualityManagement') },
    { icon: Monitor, label: t('oemOdmCustomSolutions') },
    { icon: Clock3, label: t('quoteIn24Hours') },
    { icon: MoveRight, label: t('globalShippingOnTime') },
  ]

  return (
    <section className={`${industrial.container} ${manufacturing.trustSection}`} aria-label={t('laifappeTrustHighlights')}>
      <ul className={manufacturing.trustList}>
        {items.map(({ icon: Icon, label }) => (
          <li key={label}>
            <Icon aria-hidden="true" size={19} strokeWidth={1.8} />
            <span>{label}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

type StorefrontCategory = Awaited<ReturnType<typeof getNavigationCategories>>[number]

function ProtectionCard({ category, activeSubcategories }: {
  category: CategoryCard
  activeSubcategories: StorefrontCategory["children"]
}) {
  const t = useTranslations('Home')

  const preferredSlugs = category.preferredSubcategories ?? []
  const subcategories = [
    ...preferredSlugs.flatMap((slug) => activeSubcategories.filter((subcategory) => subcategory.slug === slug)),
    ...activeSubcategories.filter((subcategory) => !preferredSlugs.includes(subcategory.slug)),
  ].slice(0, 3)

  return (
    <article className={`${industrial.category} ${motionStyles.hazardCard}`}>
      <ViewportImage
        frameClassName={industrial.categoryImage}
        rootMargin={CATEGORY_IMAGE_MARGIN}
        src={`${CATEGORY_CARD_ASSETS}/${category.slug}.webp`}
        alt=""
        fill
        unoptimized
        fetchPriority="low"
      />
      <h3 className={industrial.categoryTitle}>
        <Link className={industrial.categoryTitleLink} href={buildCategoryPagePath(category.slug)} prefetch={false}>
          {category.name}
        </Link>
      </h3>
      {subcategories.length > 0 && (
        <ul className={industrial.categoryChoices} aria-label={t('categoryChildren', { category: category.name })}>
          {subcategories.map((subcategory) => (
            <li key={subcategory.id}>
              <Link className={industrial.categoryRow} href={buildCategoryPagePath(subcategory.slug, category.slug)} prefetch={false}>
                {subcategory.slug === "rainwear" ? t('rainwear') : subcategory.name}
                <MoveRight size={18} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}

async function CategorySection({ categoryData, locale }: { locale: AppLocale; categoryData: ReturnType<typeof getNavigationCategories> }) {
  const t = await getTranslations('Home')

  const storefrontCategories = await categoryData.catch(() => [])
  const roots = new Map(
    storefrontCategories.filter((category) => category.parentId === null).map((category) => [category.slug, category]),
  )

  const visible = getProtectionCards(t).filter(category => locale === 'en' || roots.has(category.slug))
  if (!visible.length) return null

  return (
    <section className={industrial.categories} aria-labelledby="home-protection-heading">
      <div className={industrial.container}>
        <div id="shop-by-protection" className={industrial.categoriesHeading}>
          <h2 id="home-protection-heading">{t('shopByProtection')}</h2>
          <p>{t('chooseAProtectionCategoryOrJumpStraightToTheProduct')}</p>
        </div>
        <div className={industrial.categoryGrid}>
          {visible.map((category) => (
            <ProtectionCard
              key={category.slug}
              category={locale === 'fr' ? { ...category, name: roots.get(category.slug)?.name ?? category.name } : category}
              activeSubcategories={roots.get(category.slug)?.children ?? []}
            />
          ))}
          <Link className={`${industrial.category} ${motionStyles.hazardCard}`} href="/about#oem-odm">
            <ViewportImage
              frameClassName={`${industrial.categoryImage} ${industrial.categoryShowroom}`}
              rootMargin={CATEGORY_IMAGE_MARGIN}
              src={`${CATEGORY_CARD_ASSETS}/oem-odm.webp`}
              alt=""
              width={293}
              height={138}
              unoptimized
              fetchPriority="low"
            />
            <h3 className={industrial.categoryTitle}>{t('oemOdm')}</h3>
            <span className={industrial.categoryRow}>{t('learnMore')}{' '}<MoveRight size={18} aria-hidden="true" />
            </span>
          </Link>
        </div>
        <Link className={industrial.categoriesAll} href="/categories" aria-label={t('viewAllCategories')}>{t('viewAll')}{' '}<MoveRight size={18} aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}

const getProcurementLinks = (t: CopyTranslator<'Home'>) => ([
  { title: t('exploreOurFoshanPpeFactory'), href: "/about#factory" },
  { title: t('certificationsTestReports'), href: "/about#certifications" },
  { title: t('oemOdmCapabilities'), href: "/about#oem-odm" },
  { title: t('ppeProcurementCases'), href: "/cases" },
])

function FactoryProcurementSection() {
  const t = useTranslations('Home')

  return (
    <section className={`${industrial.container} ${industrial.editorialSection}`} aria-labelledby="home-factory-procurement">
      <div className={industrial.procurementLead}>
        <div className={`${industrial.editorialHeading} ${motionStyles.headingReveal}`} data-motion-reveal="true">
          <p className={`${industrial.editorialLabel} ${motionStyles.kickerBar}`}>{t('supplierOverview')}</p>
          <h2 id="home-factory-procurement">{t('factoryProcurement')}</h2>
          <p className={industrial.procurementIntro}>{t('exploreOurProductionFacilitiesComplianceDocumentsOemServicesAndCompleted')}</p>
        </div>
        <figure className={industrial.procurementPhoto}>
          <ViewportImage
            src="https://shop.laifappe.com/homepage/hero/hero04-e302dc0bc7.webp"
            alt={t('ppeProductionAndPackingLineAtLaifappeSFoshanFactory')}
            fill
            fetchPriority="low"
            sizes="(max-width: 760px) 100vw, (max-width: 1540px) 53vw, 795px"
          />
          <figcaption><MapPin size={14} aria-hidden="true" />{' '}{t('productionAndPackingFoshanChina')}</figcaption>
        </figure>
      </div>
      <ol className={industrial.procurementLinks}>
        {getProcurementLinks(t).map(({ title, href }, index) => (
          <li key={href}>
            <Link href={href}>
              <span className={industrial.linkNumber} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <span>{title}</span>
              <MoveRight size={20} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}

function WhyUsSection() {
  const t = useTranslations('Home')

  const reasons = [
    [t('factoryDirectPricing'), t('noTradersNoMarkupsOrderStraightFromA22Year')],
    [
      t('stableScalableSupply'),
      t('sevenProductionLinesAnd100TechniciansSupportRepeatOrdersOem'),
    ],
    [t('strictQualityInspection'), t('batchInspectionDocumentationSupportAndProductStandardsAlignedToBuyer')],
    [t('oemOdmFrom500Units'), t('customBrandingPackagingAndProductDevelopmentMinimum500PairsFor')],
    [t('fastGlobalDelivery'), t('ddpFobCifTo50CountriesLeadTime24')],
  ]

  return (
    <section className={`${industrial.container} ${manufacturing.section}`} aria-labelledby="home-manufacturing-advantages">
      <header className={`${manufacturing.heading} ${motionStyles.headingReveal}`} data-motion-reveal="true">
        <p className={manufacturing.kicker}>{"\u2014"}{' '}{t('whyGlobalBuyersWorkWithUs')}</p>
        <h2 id="home-manufacturing-advantages">{t.rich('directFromFactoryBuiltForProcurement', { em: chunks => <em>{chunks}</em> })}</h2>
      </header>
      <div className={manufacturing.advantages}>
        <figure className={manufacturing.advantageFigure}>
          <div className={manufacturing.advantageImage}>
            <Image
              src="https://shop.laifappe.com/homepage/baozhuang-a7e56df140.webp"
              alt={t('laifappePackagingArea')}
              fill
              sizes="(max-width: 760px) 94vw, 42vw"
            />
          </div>
          <figcaption>
            <p className={manufacturing.kicker}>{"\u2014"}{' '}{t('ourAdvantage')}</p>
            <h3>{t.rich('whyGlobalBuyersChooseLaifappe', { em: chunks => <em>{chunks}</em> })}</h3>
          </figcaption>
        </figure>
        <ol className={manufacturing.reasonList}>
          {reasons.map(([title, description], index) => (
            <li key={title}>
              <span className={manufacturing.index} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function FeaturedProductsSection({ data }: { data: FeaturedProductsData | null }) {
  const t = useTranslations('Home')

  if (!data || data.products.length === 0) {
    return null
  }

  return (
    <DeferredBackgroundSection className={`${editorial.section} ${editorial.productSection}`}>
      <div className={industrial.container}>
        <header className={`${editorial.header} ${motionStyles.headingReveal}`} data-motion-reveal="true">
          <div>
            <p className={editorial.eyebrow}>{"\u2014"} {data.collection.name}</p>
            <h2>{t.rich('bestSellingSkusShippingThisQuarter', { em: chunks => <em>{chunks}</em> })}</h2>
          </div>
          <Link className={editorial.headerLink} href="/products">{t('viewAllProducts')}{' '}<MoveRight aria-hidden="true" size={20} />
          </Link>
        </header>
        <div className={editorial.productSheets}>
          {data.products.map((product, index) => (
            <Link className={`${editorial.productSheet} ${motionStyles.hazardCard}`} href={`/products/${product.slug}`} key={product.id}>
              <div className={editorial.productVisual}>
                <span className={editorial.productTag}>{getProductTag(product, index)}</span>
                <div className={editorial.productPhoto}>
                  {product.image ? (
                    <Image src={product.image} alt={product.name} fill sizes="(max-width: 620px) 33vw, 155px" />
                  ) : (
                    <span>{t('noImage')}</span>
                  )}
                </div>
              </div>
              <div className={editorial.productInfo}>
                <small>{product.sku ?? data.collection.name}</small>
                <h3>{product.name}</h3>
                {product.description ? <p>{product.description}</p> : null}
                <div className={editorial.productMeta}>
                  <strong>
                    {product.lowestTierPrice !== null && `${t('priceFrom')} `}
                    <PriceDisplay amountUsd={product.lowestTierPrice ?? product.price} />
                  </strong>
                  <span>{t('askPrice')}{' '}<MoveRight aria-hidden="true" size={17} /></span>
                </div>
              </div>
            </Link>
          ))}
          <Link className={`${editorial.productSheet} ${motionStyles.hazardCard}`} href="/products">
            <div className={editorial.catalogStamp}>
              <strong>{t('all')}</strong>
              <span>{t('products2')}</span>
            </div>
            <div className={editorial.productInfo}>
              <small>{"\u2014"}{' '}{t('fullCatalog')}</small>
              <h3>{t('browseAllProductsAcross7Categories')}</h3>
              <div className={editorial.productMeta}>
                <span>{t('viewAll2')}{' '}<MoveRight aria-hidden="true" size={17} /></span>
              </div>
            </div>
          </Link>
        </div>
      </div>
    </DeferredBackgroundSection>
  )
}

function FactoryFullSection() {
  const t = useTranslations('Home')

  return (
    <section className={`${industrial.container} ${manufacturing.section}`} aria-labelledby="home-factory-tour">
      <div className={manufacturing.factoryPanel}>
        <div className={manufacturing.factoryBody}>
          <div className={`${manufacturing.factoryImage} ${motionStyles.scanFrame}`} data-motion-reveal="true">
            <Image
              src="https://shop.laifappe.com/homepage/productionfloor-6e9249f950.webp"
              alt={t('laifappeProductionFloor')}
              fill
              sizes="(max-width: 760px) 94vw, 49vw"
            />
            <span className={motionStyles.scanGrid} aria-hidden="true" />
            <span className={motionStyles.scanLaser} aria-hidden="true" />
            <span className={`${motionStyles.scanCorner} ${motionStyles.scanCornerTL}`} aria-hidden="true" />
            <span className={`${motionStyles.scanCorner} ${motionStyles.scanCornerTR}`} aria-hidden="true" />
            <span className={`${motionStyles.scanCorner} ${motionStyles.scanCornerBL}`} aria-hidden="true" />
            <span className={`${motionStyles.scanCorner} ${motionStyles.scanCornerBR}`} aria-hidden="true" />
            <span className={motionStyles.scanBadge} aria-hidden="true">{t('qcPass')}</span>
          </div>
          <div className={`${manufacturing.factoryContent} ${motionStyles.headingReveal}`} data-motion-reveal="true">
            <p className={`${manufacturing.kicker} ${motionStyles.kickerBar}`}>{t('ourFactoryFoshanChina')}</p>
            <h2 id="home-factory-tour">{t.rich('factoryBackedPpeSupplyOrganizedForRepeatOrders', { em: chunks => <em>{chunks}</em> })}</h2>
            <p className={manufacturing.intro}>{t('walkThroughOurProductionPackingAndInspectionWorkflowBeforePlacing')}</p>
            <div className={manufacturing.factoryAction}>
              <FactoryTourDialog />
            </div>
          </div>
        </div>
        <dl className={`${manufacturing.metrics} ${motionStyles.gaugeMetrics}`} data-motion-reveal="true">
          {[
            { value: "7", label: t('productionLines'), gauge: 0.78 },
            { value: "500+", label: t('oemMoq'), gauge: 0.66 },
            { value: "100+", label: t('technicians'), gauge: 0.84 },
            { value: t('22Yr'), label: t('inOperation'), gauge: 0.94 },
          ].map(({ value, label, gauge }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
              <span className={`${motionStyles.gaugeTrack} ${motionStyles.gaugeTrackDark}`} aria-hidden="true">
                <span
                  className={motionStyles.gaugeFill}
                  style={{ "--gauge-value": gauge } as CSSProperties}
                />
              </span>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

function HowToOrderSection() {
  const t = useTranslations('Home')

  const steps = [
    {
      step: t('step01'),
      title: (
        <>{t('inquiry')}{' '}<em>{t('received')}</em>
        </>
      ),
      description: t('shareProductTypeCertificationQuantityPackagingNeedsAndDestination'),
    },
    {
      step: t('step02'),
      title: (
        <>{t('specsQuote')}{' '}<em>{t('confirmed')}</em>
        </>
      ),
      description: t('weConfirmMoqLeadTimeComplianceDocumentsAndShippingMethod'),
    },
    {
      step: t('step03'),
      title: (
        <>{t('productionGlobal')}{' '}<em>{t('delivery')}</em>
        </>
      ),
      description: t('qcCheckedOrdersShipFromChinaToYourDestinationBy'),
    },
  ]

  return (
    <DeferredBackgroundSection className={`${editorial.section} ${editorial.orderSection}`}>
      <div className={industrial.container}>
        <header className={`${editorial.header} ${motionStyles.headingReveal}`} data-motion-reveal="true">
          <div>
            <p className={editorial.eyebrow}>{t('howToOrder')}</p>
            <h2>{t.rich('fromInquiryToDeliveryThreeClearSteps', { em: chunks => <em>{chunks}</em> })}</h2>
          </div>
          <Link className={editorial.headerLink} href="/contact">{t('contactUs')}{' '}<MoveRight aria-hidden="true" size={20} />
          </Link>
        </header>
        <div data-motion-order="true">
          <div className={motionStyles.orderPipeline} aria-hidden="true">
            <div className={motionStyles.orderRail}>
              <div className={motionStyles.orderRailFill} />
            </div>
            <div className={motionStyles.orderCargoTrack}>
              <div className={motionStyles.orderCargo} />
            </div>
          </div>
          <ol className={editorial.orderStations}>
            {steps.map(({ step, title, description }) => (
              <li key={step} className={motionStyles.orderStationMotion} data-motion-station="true">
                <small>{step}</small>
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className={editorial.shippingPanel}>
          <div className={editorial.mapFrame}>
            <OrderWorldMap />
          </div>
          <dl className={editorial.mapFacts}>
            {[
              [t('exportRoutes'), t('50Countries')],
              [t('response'), t('within24Hours')],
              [t('qcStandard'), t('beforeShipment')],
              [t('delivery'), t('seaAirExpress')],
            ].map(([key, value]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </DeferredBackgroundSection>
  )
}

function OrderWorldMap() {
  return (
    <picture className={editorial.worldMap}>
      <source media="(prefers-reduced-motion: reduce)" srcSet={`${ASSET_BASE}/order-world-map-static.svg`} />
      <Image src={`${ASSET_BASE}/order-world-map.svg`} alt="" fill sizes="(max-width: 720px) 100vw, 68vw" unoptimized />
    </picture>
  )
}

function IndustriesSection({ data, publishedPaths }: { data: HomeSolutionsData | null; publishedPaths: ReadonlySet<string> | null }) {
  const locale = useLocale()
  const t = useTranslations('Home')

  const [featuredSolution, ...regularSolutions] = data?.solutions ?? []

  return (
    <section className={`${editorial.section} ${editorial.directory}`}>
      <div className={industrial.container}>
        <header className={`${editorial.header} ${motionStyles.headingReveal}`} data-motion-reveal="true">
          <div>
            <p className={editorial.eyebrow}>{"\u2014"}{' '}{t('industrySolutions')}</p>
            <h2>{t.rich('findYourIndustrySolution', { em: chunks => <em>{chunks}</em> })}</h2>
            <p>{t('eachSolutionIncludesHazardAnalysisRecommendedEquipmentAndComplianceGuidance')}</p>
          </div>
          <Link className={editorial.headerLink} href="/blog#industry-solutions">{t('viewAllSolutions')}{' '}<MoveRight aria-hidden="true" size={20} />
          </Link>
        </header>
        <PriorityHubSpotlights publishedPaths={publishedPaths} />
        {featuredSolution ? (
          <>
            <Link className={editorial.featuredSolution} href={`/solutions/${featuredSolution.slug}`}>
              <div className={editorial.featuredPhoto}>
                {featuredSolution.coverImage ? (
                  <Image
                    src={featuredSolution.coverImage}
                    alt={featuredSolution.title}
                    fill
                    sizes="(max-width: 720px) 100vw, 53vw"
                  />
                ) : (
                  <div className={editorial.photoFallback}>
                    <Shield aria-hidden="true" />
                  </div>
                )}
                <span>{getSolutionSceneLabel(featuredSolution, locale, t('generalIndustry'))}</span>
              </div>
              <div className={editorial.featuredCopy}>
                <small>{"\u2014"}{' '}{t('featuredSolution')}</small>
                <h3>{featuredSolution.title}</h3>
                {featuredSolution.excerpt ? <p>{featuredSolution.excerpt}</p> : null}
                <ul className={editorial.solutionChecks}>
                  {[t('hazardAnalysis'), t('equipmentGuide'), t('standardsInfo'), t('productLinks')].map((item) => (
                    <li key={item}>
                      <CheckCircle2 aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <span className={editorial.solutionAction}>{t('exploreSolution')}{' '}<MoveRight aria-hidden="true" size={18} />
                </span>
              </div>
            </Link>
            {regularSolutions.length > 0 ? (
              <ol className={editorial.solutionRows} start={2}>
                {regularSolutions.map((solution, index) => (
                  <li key={solution.id}>
                    <Link className={editorial.solutionRow} href={`/solutions/${solution.slug}`}>
                      <span className={editorial.solutionNumber}>#{String(index + 2).padStart(2, "0")}</span>
                      <div className={editorial.rowPhoto}>
                        {solution.coverImage ? (
                          <Image
                            src={solution.coverImage}
                            alt={solution.title}
                            fill
                            sizes="(max-width: 520px) 84px, 168px"
                          />
                        ) : (
                          <div className={editorial.photoFallback}>
                            <Shield aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <div className={editorial.rowCopy}>
                        <small>{getSolutionSceneLabel(solution, locale, t('generalIndustry'))}</small>
                        <h3>{solution.title}</h3>
                        {solution.excerpt ? <p>{solution.excerpt}</p> : null}
                      </div>
                      <div className={editorial.rowActions}>
                        <span><CheckCircle2 aria-hidden="true" size={16} />{' '}{t('certified')}</span>
                        <strong className={editorial.solutionAction}>{t('details')}{' '}<MoveRight aria-hidden="true" size={18} />
                        </strong>
                      </div>
                    </Link>
                  </li>
                ))}
              </ol>
            ) : null}
          </>
        ) : (
          <div className={editorial.directoryEmpty}>
            <Shield aria-hidden="true" />
            <h3>{t('solutionsAreBeingPrepared')}</h3>
            <p>{t('browseIndustryPpePlansAndProcurementGuidesInTheBlog')}</p>
            <Link className={editorial.headerLink} href="/blog#industry-solutions">{t('browseSolutions')}{' '}<MoveRight aria-hidden="true" size={20} />
            </Link>
          </div>
        )}
      </div>
    </section>
  )
}

function PriorityHubSpotlights({ publishedPaths }: { publishedPaths: ReadonlySet<string> | null }) {
  const t = useTranslations('Home')

  const hubs = [
    {
      href: "/solutions/construction-site-ppe-solution",
      title: t('constructionPpeHub'),
      description:
        t('aSingleEntryForConstructionHazardsEquipmentCategoriesDownloadablePlanning'),
      image: "https://shop.laifappe.com/products/1770285316377-hz4oib.webp",
      imageAlt: t('constructionPpeKitWithHelmetEyewearGlovesFootwearAndHigh'),
      highlights: [t('siteWidePpeMap'), t('taskChecklists'), t('productPaths'), t('quotePlanning')],
    },
    {
      href: "/solutions/ppe-safety-equipment-for-mining-quarrying",
      title: t('miningQuarryingPpeHub'),
      description:
        t('aTaskBasedEntryForMineAndQuarryHazardsExposure'),
      image: "https://shop.laifappe.com/solutions/ppe-safety-equipment-for-mining-quarrying-cover-1772443454027.webp",
      imageAlt: t('miningAndQuarryPpeForDrillingCrushingHaulRoadsAnd'),
      highlights: [t('taskHazardMap'), t('exposureControls'), t('productPaths'), t('bulkRfqPlanning')],
    },
  ].filter(hub => !publishedPaths || publishedPaths.has(hub.href))
  if (!hubs.length) return null

  return (
    <div className={editorial.priorityHubs}>
      {hubs.map((hub) => (
        <Link
          className={editorial.priorityHub}
          href={hub.href}
          aria-label={t('openHub', { name: hub.title })}
          key={hub.href}
        >
          <div className={editorial.hubPhoto}>
            <Image src={hub.image} alt={hub.imageAlt} fill sizes="(max-width: 520px) 100vw, 210px" />
          </div>
          <div className={editorial.hubCopy}>
            <small>{"\u2014"}{' '}{t('priorityHub')}</small>
            <h3>{hub.title}</h3>
            <p>{hub.description}</p>
            <ul className={editorial.solutionChecks}>
              {hub.highlights.map((item) => (
                <li key={item}>
                  <CheckCircle2 aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            <span className={editorial.solutionAction}>{t('openHub', { name: hub.title })}{' '}<MoveRight aria-hidden="true" size={18} />
            </span>
          </div>
        </Link>
      ))}
    </div>
  )
}

function CertificationsSection() {
  const t = useTranslations('Home')

  return (
    <section className={quality.certifications} aria-labelledby="home-certifications-title">
      <div className={industrial.container}>
        <header className={`${quality.heading} ${motionStyles.headingReveal}`} data-motion-reveal="true">
          <p className={quality.kicker}>{"\u2014"}{' '}{t('certifications')}</p>
          <h2 id="home-certifications-title">{t.rich('ourProductsMeetInternationalStandards', { em: chunks => <em>{chunks}</em> })}</h2>
        </header>
        <div className={quality.certificationDossier}>
          <figure className={quality.certificate}>
            <div className={quality.certificatePhoto}>
              <Image
                src="https://shop.laifappe.com/homepage/renzheng-b99b1ab149.webp"
                alt={t('laifappeCertificationDocuments')}
                fill
                sizes="(max-width: 760px) 100vw, (max-width: 1540px) 48vw, 720px"
              />
            </div>
            <figcaption>
              <p className={quality.kicker}>{"\u2014"}{' '}{t('testedVerified')}</p>
              <h3>{t.rich('certificationsYourBuyersCanRelyOn', { em: chunks => <em>{chunks}</em> })}</h3>
            </figcaption>
          </figure>
          <dl className={quality.standardsLedger} aria-label={t('certificationAndStandardsSummary')}>
            {[
              [t('ce'), t('enStandards')],
              [t('iso'), "9001:2015"],
              [t('ansi'), t('isea')],
              [t('en'), "388 / 397"],
              [t('bsci'), t('audited')],
            ].map(([cert, label], index) => (
              <div key={cert}>
                <dt>
                  <span className={quality.index} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                  {cert}
                </dt>
                <dd>{label}</dd>
              </div>
            ))}
          </dl>
        </div>
        <ul
          className={motionStyles.certSeals}
          data-motion-reveal="true"
          aria-label={t('verifiedInternationalCertificationSeals')}
        >
          {[
            [t('ce'), t('enStd')],
            [t('iso'), "9001:2015"],
            [t('ansi'), t('isea')],
            [t('en'), "388 / 397"],
            [t('bsci'), t('audited')],
          ].map(([code, sub]) => (
            <li className={motionStyles.certSeal} key={code}>
              <strong>{code}</strong>
              <span>{sub}</span>
            </li>
          ))}
        </ul>
        <dl className={`${quality.metrics} ${motionStyles.gaugeMetrics}`} data-motion-reveal="true">
          {[
            { value: "20+", unit: t('yearsUnit'), label: t('experience'), gauge: 0.84 },
            { value: "50+", unit: "", label: t('countries'), gauge: 0.76 },
            { value: t('1m'), unit: "", label: t('unitsYear'), gauge: 0.96 },
            { value: "100+", unit: "", label: t('technicians'), gauge: 0.72 },
          ].map(({ value, unit, label, gauge }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                {value}
                {unit ? <em>&nbsp;{unit}</em> : null}
              </dd>
              <span className={`${motionStyles.gaugeTrack} ${motionStyles.gaugeTrackDark} ${motionStyles.gaugeTrackReverse}`} aria-hidden="true">
                <span
                  className={motionStyles.gaugeFill}
                  style={{ "--gauge-value": gauge } as CSSProperties}
                />
              </span>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

function FacilitySection() {
  const t = useTranslations('Home')

  return (
    <DeferredBackgroundSection className={`${styles.facilitySection} ${quality.facility}`}>
      <div className={industrial.container}>
        <header className={`${quality.heading} ${motionStyles.headingReveal}`} data-motion-reveal="true">
          <p className={quality.kicker}>{"\u2014"}{' '}{t('insideOurFacility')}</p>
          <div className={quality.headingRow}>
            <h2>{t.rich('seeTheProductionFloorYourself', { em: chunks => <em>{chunks}</em> })}</h2>
            <Link className={quality.tourLink} href="/about">{t('virtualFactoryTour')}{' '}<MoveRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </header>
        <div className={quality.contactSheet}>
          {getFacilityImages(t).map((item, index) => (
            <figure className={quality.frame} key={item.image}>
              <div className={quality.framePhoto}>
                <Image
                  src={item.image}
                  alt={item.alt}
                  fill
                  sizes="(max-width: 560px) 100vw, (max-width: 1000px) 50vw, 26vw"
                />
              </div>
              <figcaption>
                <span className={quality.frameNumber} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <span>
                  <small>{"\u2014"} {item.tag}</small>
                  <strong>{item.caption}</strong>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </DeferredBackgroundSection>
  )
}

function TestimonialsSection() {
  const t = useTranslations('Home')

  const testimonialStats = [
    ["500+", t('globalClients')],
    ["98%", t('satisfactionRate')],
    ["4.9/5", t('averageRating')],
    ["85%", t('repeatOrders')],
  ]

  return (
    <section className={`${industrial.container} ${industrial.partners}`}>
      <div className={industrial.partnersHeader}>
        <div className={industrial.partnersTitle}>
          <SectionHeader dark eyebrow={t('globalPartners')} title={t('trustedByIndustryLeaders')} />
        </div>
        <div className={industrial.partnersPhoto}>
          <Image src="/company/f1.webp" alt="" fill sizes="(max-width: 760px) 100vw, 38vw" aria-hidden="true" />
        </div>
      </div>
      <div className={industrial.partnerGrid}>
        {getTestimonials(t).map((testimonial) => (
          <article key={testimonial.name}>
            <blockquote><p>{testimonial.quote}</p></blockquote>
            <footer>
              <span>
                <strong>{testimonial.name}</strong>
                <small>{testimonial.role}</small>
              </span>
              <b>
                {testimonial.logo}
                <small>{testimonial.logo === "BUILDCORP" ? t('intl') : testimonial.logo === "SAFETYFIRST" ? t('distribution') : t('energy')}</small>
              </b>
            </footer>
          </article>
        ))}
      </div>
      <div className={industrial.partnerStats}>
        {testimonialStats.map(([value, label]) => (
          <span key={label}>
            <strong>{value}</strong>
            <small>{label}</small>
          </span>
        ))}
      </div>
    </section>
  )
}

function QuoteBand() {
  const t = useTranslations('Home')

  return (
    <section
      className={`${industrial.quoteBand} ${motionStyles.quoteBandMotion}`}
      data-motion-continuous="true"
      aria-labelledby="home-quote-title"
    >
      <span className={motionStyles.quoteBandBelt} aria-hidden="true" />
      <div className={`${industrial.container} ${industrial.quoteBandInner}`}>
        <h2 id="home-quote-title">{t('bulkOrdersOemInquiries')}</h2>
        <div className={industrial.quoteBandActions}>
          <a
            className={`${industrial.action} ${industrial.quoteBandPrimary} ${motionStyles.actionSheen}`}
            href="#home-quote-form"
          >{t('requestAQuote')}{' '}<MoveRight aria-hidden="true" size={18} />
          </a>
          <a
            className={`${industrial.action} ${industrial.quoteBandSecondary} ${motionStyles.actionSheen}`}
            href="https://shop.laifappe.com/LAIFA_PPE_catalog.pdf"
            rel="noopener noreferrer"
            target="_blank"
          >
            <ArrowDown aria-hidden="true" size={18} />{' '}{t('downloadCatalog')}</a>
        </div>
      </div>
    </section>
  )
}

function QuoteSection() {
  const t = useTranslations('Home')

  return (
    <section className={`${industrial.container} ${industrial.quoteDossier}`} aria-labelledby="home-quote-details">
      <div className={industrial.quoteDetails}>
        <div className={`${industrial.quoteDetailsCopy} ${motionStyles.headingReveal}`} data-motion-reveal="true">
          <p className={industrial.editorialLabel}>{"\u2014"}{' '}{t('requestAQuote2')}</p>
          <h2 id="home-quote-details">{t.rich('readyToSourceQualityPpe', { em: chunks => <em>{chunks}</em> })}</h2>
          <p>{t('emailOurTeamForProductInquiriesCustomOrdersOrA')}</p>
          <div className={industrial.quotePromises}>
            {[
              ["\u2014 01", t('itemizedQuotation'), t('unitPricePackagingShippingAndDutiesAllLineItemed')],
              ["\u2014 02", t('freeProductSamples'), t('verifiedBuyersReceiveFreeSamplesWithin5BusinessDays')],
              ["\u2014 03", t('dedicatedAccountManager'), t('onePointOfContactFromQuoteThroughToDelivery')],
            ].map(([number, title, description]) => (
              <div key={number}>
                <small>{number}</small>
                <span>
                  <strong>{title}</strong>
                  <em>{description}</em>
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className={industrial.quotePhoto}>
          <Image
            src="https://shop.laifappe.com/homepage/email-99d53a9f4a.webp"
            alt={t('requestAPpeQuotation')}
            fill
            sizes="(max-width: 850px) 100vw, 46vw"
          />
        </div>
      </div>
      <div id="home-quote-form" className={industrial.quoteFormTarget} tabIndex={-1}>
        <QuoteRequestForm
          className={industrial.footerQuoteForm}
          eyebrow={t('getAQuote')}
          source="Quote section form"
        />
      </div>
    </section>
  )
}

function OemOdmSection({ locale }: { locale: AppLocale }) {
  const t = useTranslations('Home')

  const capabilities = [
    {
      number: "01",
      label: t('materialOptions'),
      title: t('materialPerformanceSelection'),
      description: t('chooseFabricWeightCoatingLeatherOutsoleShellLensAndReflective'),
    },
    {
      number: "02",
      label: t('productSpec'),
      title: t('fitFunctionAndStandardMatching'),
      description: t('refineSizeGradingGripProtectionLevelColorComfortAndCompliance'),
    },
    {
      number: "03",
      label: t('privateLabel'),
      title: t('brandingPackagingDevelopment'),
      description: t('supportLogoApplicationHangTagsBarcodeLabelsColorBoxesPolybags'),
    },
    {
      number: "04",
      label: t('sampleApproval'),
      title: t('prototypeReviewBeforeBulkOrder'),
      description: t('confirmSamplesForMaterialWorkmanshipColorPackagingAndDocumentationBefore'),
    },
  ]

  return (
    <section className={`${industrial.container} ${manufacturing.section}`} aria-labelledby="home-oem-capabilities">
      <header className={`${manufacturing.heading} ${motionStyles.headingReveal}`} data-motion-reveal="true">
        <p className={manufacturing.kicker}>{"\u2014"}{' '}{t('oemOdmCapabilities')}</p>
        <h2 id="home-oem-capabilities">{t.rich('customPpeProgramsBuiltAroundYourMarket', { em: chunks => <em>{chunks}</em> })}</h2>
        <p className={manufacturing.intro}>{t('fromProductSpecificationToBrandedPackagingOurTeamSupportsDistributors')}</p>
      </header>
      <div className={manufacturing.oemPanel}>
        <div className={manufacturing.oemImage}>
          <ViewportImage
            src="/homepage/custom-ppe-workwear-workflow-hd.webp"
            alt={t('customWorkwearProgramMaterialOptionsProductSpecificationPrivateLabelPackaging')}
            fill
            quality={90}
            sizes="(max-width: 760px) 94vw, 55vw"
          />
        </div>
        <ol className={manufacturing.oemStages}>
          {capabilities.map((item) => (
            <li key={item.number}>
              <span className={manufacturing.index} aria-hidden="true">{item.number}</span>
              <div>
                <span className={manufacturing.kicker}>{item.label}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <ul className={manufacturing.oemProof}>
        <li>{t('brandingSamplesAvailable')}</li>
        <li>{t('packagingMockupsSupported')}</li>
        <li>{t('pilotOrdersAccepted')}</li>
        <li>{t('repeatProgramsManaged')}</li>
      </ul>
      <HomeLogoPreviewStrip locale={locale} />
    </section>
  )
}

const FOOTER_BRAND_NAME = "粤来发劳保"

export function NewHomeFooter() {
  const t = useTranslations('Home')

  return (
    <footer className={footer.root}>
      <div className={footer.wrap}>
        <div className={footer.masthead}>
          <div className={footer.brand}>
            <Link className={footer.brandLink} href="/" aria-label={t('brandHome')}>
              <Image src="/favicon.ico" alt="" width={52} height={52} className={footer.logo} />
              <span>
                <strong>LAIFAPPE</strong>
                <small><span lang="zh-CN">{FOOTER_BRAND_NAME}</span>{' '}{t('est2003')}</small>
              </span>
            </Link>
            <p>{t('since2003')}{' '}<span lang="zh-CN">{FOOTER_BRAND_NAME}</span>{' '}{t('hasManufacturedCertifiedPersonalProtectiveEquipmentForGlobalBuyers')}</p>
            <ul className={footer.badges}>
              {[t('ceEn'), "ISO 9001", t('ansi'), t('bsci')].map((badge) => (
                <li key={badge}>{badge}</li>
              ))}
            </ul>
          </div>
          <div className={footer.inquiry}>
            <p className={footer.eyebrow}>{t('bulkOrdersOemOdm')}</p>
            <h2>{t('sourcingPpeInBulk')}</h2>
            <Link className={footer.quote} href="/quote">{t('requestAQuote')}{' '}<MoveRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className={footer.directory}>
          <nav className={footer.group} aria-label={t('footerProducts')}>
            <h3>{t('products')}</h3>
            <Link href="/categories/head-protection" prefetch={false}>{t('headProtection2')}</Link>
            <Link href="/categories/hand-protection" prefetch={false}>{t('handProtection2')}</Link>
            <Link href="/categories/foot-protection" prefetch={false}>{t('footProtection2')}</Link>
            <Link href="/categories/body-protection" prefetch={false}>{t('workwear')}</Link>
            <Link href="/categories/eye-protection" prefetch={false}>{t('eyeProtection2')}</Link>
            <Link href="/categories/fall-protection" prefetch={false}>{t('fallProtection2')}</Link>
          </nav>
          <nav className={footer.group} aria-label={t('footerIndustryGuides')}>
            <h3>{t('industryGuides')}</h3>
            <Link href="/blog#industry-solutions">{t('allIndustryGuides')}</Link>
            <Link href="/solutions/construction-site-ppe-solution">{t('construction')}</Link>
            <Link href="/solutions/ppe-for-metal-fabrication-and-welding-workshops">{t('metalFabrication')}</Link>
            <Link href="/solutions/fall-protection-construction">{t('fallProtection2')}</Link>
            <Link href="/solutions/ppe-safety-equipment-for-warehouse-logistics">{t('logistics')}</Link>
            <Link href="/solutions/ppe-safety-equipment-for-mining-quarrying">{t('mining')}</Link>
            <Link href="/solutions/ppe-for-scaffolding-and-elevated-platforms">{t('scaffolding')}</Link>
          </nav>
          <nav className={footer.group} aria-label={t('footerCompany')}>
            <h3>{t('company')}</h3>
            <Link href="/about">{t('aboutUs')}</Link>
            <Link href="/about#factory">{t('ourFactory')}</Link>
            <Link href="/about#certifications">{t('certifications')}</Link>
            <Link href="/about#oem-odm">{t('oemOdm')}</Link>
            <Link href="/cases">{t('procurementCases')}</Link>
            <Link href="/blog">{t('newsBlog')}</Link>
          </nav>
          <div className={footer.group}>
            <h3>{t('contactUs')}</h3>
            <StorefrontPhoneList />
            <ul className={footer.contact}>
              {storefrontEmails.map(email => (
                <li key={email}>
                  <a href={`mailto:${email}`}>
                    <Mail size={15} aria-hidden="true" /> {email}
                  </a>
                </li>
              ))}
              <li>
                <a href="https://www.laifappe.com" rel="noopener noreferrer" target="_blank">
                  <Globe size={15} aria-hidden="true" />{' '}{t('wwwLaifappeCom')}</a>
              </li>
              <li><MapPin size={15} aria-hidden="true" />{' '}{t('foshanGuangdongChina')}</li>
            </ul>
          </div>
        </div>
        <div className={footer.bottom}>
          <span>&copy; 2026 <span lang="zh-CN">{FOOTER_BRAND_NAME}</span>. {t('allRightsReserved')}</span>
          <nav aria-label={t('footerLegal')}>
            <Link href="/privacy">{t('privacyPolicy')}</Link>
            <Link href="/terms">{t('termsOfUse')}</Link>
            <a href="/sitemap.xml">{t('sitemap')}</a>
          </nav>
        </div>
      </div>
    </footer>
  )
}
