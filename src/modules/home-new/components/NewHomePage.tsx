import Image from "next/image"
import { Link } from "@/i18n/navigation"
import { PriceDisplay } from "@/components/currency/PriceDisplay"
import type { AppLocale } from "@/i18n/routing"
import { getPublishedFrPaths } from "@/lib/published-fr-paths"
import { getCategories } from "@/actions/categories"
import { ViewportImage } from "@/components/ui/viewport-image"
import { buildCategoryPagePath } from "@/lib/category-pagination"
import { Suspense, type CSSProperties, type ReactNode } from "react"
import { ArrowDown, CheckCircle2, Clock3, Globe, Mail, MapPin, Monitor, MoveRight, Phone, Shield } from "lucide-react"
import { getHomeFeaturedProducts, getHomeSolutions } from "../lib/home-data"
import { formatUsageSceneLabel, USAGE_SCENES, type UsageScene } from "@/types/solution"
import { ASSET_BASE, catalogProofProducts, categories, facilityImages, testimonials, type CategoryCard } from "./data"
import { BackToTop } from "./BackToTop"
import { DeferredBackgroundSection } from "./DeferredBackgroundSection"
import { FactoryTourDialog } from "./FactoryTourDialog"
import { HeroBackground } from "./HeroBackground"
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
  return (
    <div
      className={section === "products" ? styles.productsPlaceholder : styles.solutionsPlaceholder}
      role="status"
      aria-label={section === "products" ? "Loading featured products" : "Loading industry solutions"}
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

function getSolutionSceneLabel(solution: HomeSolution) {
  const scene = solution.usageScenes[0]
  return scene && isUsageScene(scene) ? formatUsageSceneLabel(scene) : "General"
}

export function NewHomePage({ locale }: { locale: AppLocale }) {
  const categoryData = getCategories({}, locale)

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
              aria-label="PPE sourcing capabilities"
            >
              <li>Product sourcing</li>
              <li>OEM &amp; branding</li>
              <li>Quality documentation</li>
              <li>Export coordination</li>
            </ul>
            <div className={`${motionStyles.hazardTape} ${motionStyles.hazardTapeReverse}`} aria-hidden="true" />
          </div>
        </div>
        <CategorySection locale={locale} categoryData={categoryData} />
        <FactoryProcurementSection />
        <HomeBuyerProof />
        <TrustStrip />
        <WhyUsSection />
        <OemOdmSection />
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
              <span className={motionStyles.heroLineText}>PPE Built</span>
            </span>{" "}
            <br />
            <span className={`${motionStyles.heroLine} ${motionStyles.heroLineSecond}`}>
              <span className={motionStyles.heroLineText}>for Work</span>
            </span>
          </h1>
          <p className={motionStyles.heroSubMotion}>
            PPE manufacturer and OEM/ODM supplier for industrial buyers sourcing safety equipment in bulk.
          </p>
          <div className={`${industrial.heroActions} ${motionStyles.heroActionsMotion}`}>
            <Link className={`${industrial.action} ${industrial.actionSolid} ${motionStyles.actionSheen}`} href="/products">
              Browse Products <MoveRight aria-hidden="true" size={18} />
            </Link>
            <QuoteDrawer
              source="Hero Get Instant Quote"
              trigger={
                <button className={`${industrial.action} ${motionStyles.actionSheen}`} type="button">
                  Request Quote <MoveRight aria-hidden="true" size={18} />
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
  return (
    <section className={`${industrial.container} ${manufacturing.section}`} aria-labelledby="home-buyer-proof">
      <header className={`${manufacturing.heading} ${motionStyles.headingReveal}`} data-motion-reveal="true">
        <p className={`${manufacturing.kicker} ${motionStyles.kickerBar}`}>Trusted by 500+ buyers across 50+ countries</p>
        <h2 id="home-buyer-proof">Professional PPE Manufacturing Solutions</h2>
      </header>
      <div className={manufacturing.buyerBody}>
        <div className={manufacturing.proofPanel}>
          <p className={manufacturing.intro}>
            <strong>Leading manufacturer of personal protective equipment for extreme environments.</strong>{" "}
            Safety gloves, footwear, workwear and more with global certifications.
          </p>
          <div className={manufacturing.certifications}>
            <span className={manufacturing.kicker}>Certified</span>
            <ul>
              {["CE EN", "ISO 9001:2015", "ANSI/ISEA", "EN 388", "BSCI"].map((cert) => (
                <li key={cert}>{cert}</li>
              ))}
            </ul>
          </div>
          <ul className={manufacturing.proofProducts} aria-label="Current catalog product examples">
            {catalogProofProducts.map((product) => (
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
          <Link
            className={industrial.action}
            href="https://shop.laifappe.com/LAIFA_PPE_catalog.pdf"
            rel="noopener noreferrer"
            target="_blank"
          >
            <span aria-hidden="true">&darr;</span>
            Download Catalog
          </Link>
        </div>
        <QuoteRequestForm className={`${industrial.buyerForm} ${manufacturing.form}`} compact source="Hero FAST RFQ" />
      </div>
      <dl className={`${manufacturing.metrics} ${motionStyles.gaugeMetrics}`} data-motion-reveal="true">
        {[
          { value: "20+", unit: "yr", label: "Years Experience", gauge: 0.82 },
          { value: "50+", label: "Export Countries", gauge: 0.74 },
          { value: "1M+", label: "Units / Year", gauge: 0.96 },
          { value: "100+", label: "Skilled Workers", gauge: 0.68 },
          { value: "24", unit: "h", label: "Quote Response", gauge: 1 },
        ].map(({ value, unit, label, gauge }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}{unit ? <span>{unit}</span> : null}</dd>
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
  const items = [
    { icon: Shield, label: "CE Certified · EN Standards" },
    { icon: CheckCircle2, label: "ISO 9001 · Quality Management" },
    { icon: Monitor, label: "OEM/ODM · Custom Solutions" },
    { icon: Clock3, label: "Quote in 24 Hours" },
    { icon: MoveRight, label: "Global Shipping · On-Time" },
  ]

  return (
    <section className={`${industrial.container} ${manufacturing.trustSection}`} aria-label="Laifappe trust highlights">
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

type StorefrontCategory = Awaited<ReturnType<typeof getCategories>>[number]

function ProtectionCard({ category, activeSubcategories }: {
  category: CategoryCard
  activeSubcategories: StorefrontCategory["children"]
}) {
  const preferredSlugs = category.preferredSubcategories ?? []
  const subcategories = [
    ...preferredSlugs.flatMap((slug) => activeSubcategories.filter((subcategory) => subcategory.slug === slug)),
    ...activeSubcategories.filter((subcategory) => !preferredSlugs.includes(subcategory.slug)),
  ].slice(0, 3)

  return (
    <article className={`${industrial.category} ${motionStyles.hazardCard}`}>
      <div className={industrial.categoryImage}>
        <Image src={`${CATEGORY_CARD_ASSETS}/${category.slug}.webp`} alt="" fill loading="lazy" unoptimized />
      </div>
      <h3 className={industrial.categoryTitle}>
        <Link className={industrial.categoryTitleLink} href={buildCategoryPagePath(category.slug)}>
          {category.name}
        </Link>
      </h3>
      {subcategories.length > 0 && (
        <ul className={industrial.categoryChoices} aria-label={`${category.name} subcategories`}>
          {subcategories.map((subcategory) => (
            <li key={subcategory.id}>
              <Link className={industrial.categoryRow} href={buildCategoryPagePath(subcategory.slug, category.slug)} prefetch={false}>
                {subcategory.slug === "rainwear" ? "Rainwear" : subcategory.name}
                <MoveRight size={18} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}

async function CategorySection({ categoryData, locale }: { locale: AppLocale; categoryData: ReturnType<typeof getCategories> }) {
  const storefrontCategories = await categoryData.catch(() => [])
  const roots = new Map(
    storefrontCategories.filter((category) => category.parentId === null).map((category) => [category.slug, category]),
  )

  const visible = categories.filter(category => locale === 'en' || roots.has(category.slug))
  if (!visible.length) return null

  return (
    <section className={industrial.categories} aria-labelledby="home-protection-heading">
      <div className={industrial.container}>
        <div id="shop-by-protection" className={industrial.categoriesHeading}>
          <h2 id="home-protection-heading">Shop by Protection</h2>
          <p>Choose a protection category or jump straight to the product type you need.</p>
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
            <div className={`${industrial.categoryImage} ${industrial.categoryShowroom}`}>
              <Image
                src={`${CATEGORY_CARD_ASSETS}/oem-odm.webp`}
                alt=""
                width={293}
                height={138}
                loading="lazy"
                unoptimized
              />
            </div>
            <h3 className={industrial.categoryTitle}>OEM / ODM</h3>
            <span className={industrial.categoryRow}>
              Learn more <MoveRight size={18} aria-hidden="true" />
            </span>
          </Link>
        </div>
        <Link className={industrial.categoriesAll} href="/categories" aria-label="View all categories">
          View all <MoveRight size={18} aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}

const PROCUREMENT_LINKS = [
  { title: "Explore Our Foshan PPE Factory", href: "/about#factory" },
  { title: "Certifications & Test Reports", href: "/about#certifications" },
  { title: "OEM / ODM Capabilities", href: "/about#oem-odm" },
  { title: "PPE Procurement Cases", href: "/cases" },
]

function FactoryProcurementSection() {
  return (
    <section className={`${industrial.container} ${industrial.editorialSection}`} aria-labelledby="home-factory-procurement">
      <div className={industrial.procurementLead}>
        <div className={`${industrial.editorialHeading} ${motionStyles.headingReveal}`} data-motion-reveal="true">
          <p className={`${industrial.editorialLabel} ${motionStyles.kickerBar}`}>Supplier overview</p>
          <h2 id="home-factory-procurement">Factory &amp; Procurement</h2>
          <p className={industrial.procurementIntro}>
            Explore our production facilities, compliance documents, OEM services, and completed sourcing projects.
          </p>
        </div>
        <figure className={industrial.procurementPhoto}>
          <Image
            src="https://shop.laifappe.com/homepage/hero/hero04-e302dc0bc7.webp"
            alt="PPE production and packing line at Laifappe’s Foshan factory"
            fill
            sizes="(max-width: 760px) 100vw, (max-width: 1540px) 53vw, 795px"
          />
          <figcaption><MapPin size={14} aria-hidden="true" /> Production and packing · Foshan, China</figcaption>
        </figure>
      </div>
      <ol className={industrial.procurementLinks}>
        {PROCUREMENT_LINKS.map(({ title, href }, index) => (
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
  const reasons = [
    ["Factory Direct Pricing", "No traders, no markups. Order straight from a 22-year manufacturer in Foshan with full price transparency."],
    [
      "Stable, Scalable Supply",
      "Seven production lines and 100+ technicians support repeat orders, OEM packaging, and cross-category PPE programs.",
    ],
    ["Strict Quality Inspection", "Batch inspection, documentation support, and product standards aligned to buyer requirements before shipment."],
    ["OEM / ODM from 500 units", "Custom branding, packaging, and product development. Minimum 500 pairs for OEM with in-house design support."],
    ["Fast Global Delivery", "DDP, FOB, CIF to 50+ countries. Lead time 2-4 weeks from confirmed order."],
  ]

  return (
    <section className={`${industrial.container} ${manufacturing.section}`} aria-labelledby="home-manufacturing-advantages">
      <header className={`${manufacturing.heading} ${motionStyles.headingReveal}`} data-motion-reveal="true">
        <p className={manufacturing.kicker}>{"\u2014"} Why global buyers work with us</p>
        <h2 id="home-manufacturing-advantages">Direct from factory. <em>Built for procurement.</em></h2>
      </header>
      <div className={manufacturing.advantages}>
        <figure className={manufacturing.advantageFigure}>
          <div className={manufacturing.advantageImage}>
            <Image
              src="https://shop.laifappe.com/homepage/baozhuang-a7e56df140.webp"
              alt="Laifappe packaging area"
              fill
              sizes="(max-width: 760px) 94vw, 42vw"
            />
          </div>
          <figcaption>
            <p className={manufacturing.kicker}>{"\u2014"} Our advantage</p>
            <h3>Why global buyers choose <em>Laifappe.</em></h3>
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
  if (!data || data.products.length === 0) {
    return null
  }

  return (
    <DeferredBackgroundSection className={`${editorial.section} ${editorial.productSection}`}>
      <div className={industrial.container}>
        <header className={`${editorial.header} ${motionStyles.headingReveal}`} data-motion-reveal="true">
          <div>
            <p className={editorial.eyebrow}>{"\u2014"} {data.collection.name}</p>
            <h2>Best-selling SKUs <em>shipping</em> this quarter.</h2>
          </div>
          <Link className={editorial.headerLink} href="/products">
            View All Products <MoveRight aria-hidden="true" size={20} />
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
                    <span>No Image</span>
                  )}
                </div>
              </div>
              <div className={editorial.productInfo}>
                <small>{product.sku ?? data.collection.name}</small>
                <h3>{product.name}</h3>
                {product.description ? <p>{product.description}</p> : null}
                <div className={editorial.productMeta}>
                  <strong>
                    {product.lowestTierPrice !== null && "From "}
                    <PriceDisplay amountUsd={product.lowestTierPrice ?? product.price} />
                  </strong>
                  <span>Ask Price <MoveRight aria-hidden="true" size={17} /></span>
                </div>
              </div>
            </Link>
          ))}
          <Link className={`${editorial.productSheet} ${motionStyles.hazardCard}`} href="/products">
            <div className={editorial.catalogStamp}>
              <strong>ALL</strong>
              <span>PRODUCTS</span>
            </div>
            <div className={editorial.productInfo}>
              <small>{"\u2014"} FULL CATALOG</small>
              <h3>Browse all products across 7 categories.</h3>
              <div className={editorial.productMeta}>
                <span>View All <MoveRight aria-hidden="true" size={17} /></span>
              </div>
            </div>
          </Link>
        </div>
      </div>
    </DeferredBackgroundSection>
  )
}

function FactoryFullSection() {
  return (
    <section className={`${industrial.container} ${manufacturing.section}`} aria-labelledby="home-factory-tour">
      <div className={manufacturing.factoryPanel}>
        <div className={manufacturing.factoryBody}>
          <div className={`${manufacturing.factoryImage} ${motionStyles.scanFrame}`} data-motion-reveal="true">
            <Image
              src="https://shop.laifappe.com/homepage/productionfloor-6e9249f950.webp"
              alt="Laifappe production floor"
              fill
              sizes="(max-width: 760px) 94vw, 49vw"
            />
            <span className={motionStyles.scanGrid} aria-hidden="true" />
            <span className={motionStyles.scanLaser} aria-hidden="true" />
            <span className={`${motionStyles.scanCorner} ${motionStyles.scanCornerTL}`} aria-hidden="true" />
            <span className={`${motionStyles.scanCorner} ${motionStyles.scanCornerTR}`} aria-hidden="true" />
            <span className={`${motionStyles.scanCorner} ${motionStyles.scanCornerBL}`} aria-hidden="true" />
            <span className={`${motionStyles.scanCorner} ${motionStyles.scanCornerBR}`} aria-hidden="true" />
            <span className={motionStyles.scanBadge} aria-hidden="true">QC PASS &#10003;</span>
          </div>
          <div className={`${manufacturing.factoryContent} ${motionStyles.headingReveal}`} data-motion-reveal="true">
            <p className={`${manufacturing.kicker} ${motionStyles.kickerBar}`}>Our factory - Foshan, China</p>
            <h2 id="home-factory-tour">
              Factory-backed PPE supply, <em>organized for repeat orders.</em>
            </h2>
            <p className={manufacturing.intro}>
              Walk through our production, packing, and inspection workflow before placing bulk PPE orders.
            </p>
            <div className={manufacturing.factoryAction}>
              <FactoryTourDialog />
            </div>
          </div>
        </div>
        <dl className={`${manufacturing.metrics} ${motionStyles.gaugeMetrics}`} data-motion-reveal="true">
          {[
            { value: "7", label: "Production Lines", gauge: 0.78 },
            { value: "500+", label: "OEM MOQ", gauge: 0.66 },
            { value: "100+", label: "Technicians", gauge: 0.84 },
            { value: "22 yr", label: "In Operation", gauge: 0.94 },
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
  const steps = [
    {
      step: "Step 01",
      title: (
        <>
          Inquiry <em>Received</em>
        </>
      ),
      description: "Share product type, certification, quantity, packaging needs, and destination.",
    },
    {
      step: "Step 02",
      title: (
        <>
          Specs & Quote <em>Confirmed</em>
        </>
      ),
      description: "We confirm MOQ, lead time, compliance documents, and shipping method.",
    },
    {
      step: "Step 03",
      title: (
        <>
          Production & Global <em>Delivery</em>
        </>
      ),
      description: "QC checked orders ship from China to your destination by sea, air, or express.",
    },
  ]

  return (
    <DeferredBackgroundSection className={`${editorial.section} ${editorial.orderSection}`}>
      <div className={industrial.container}>
        <header className={`${editorial.header} ${motionStyles.headingReveal}`} data-motion-reveal="true">
          <div>
            <p className={editorial.eyebrow}>- How to order</p>
            <h2>From inquiry to delivery, <em>three clear steps.</em></h2>
          </div>
          <Link className={editorial.headerLink} href="/contact">
            Contact Us <MoveRight aria-hidden="true" size={20} />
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
              ["Export Routes", "50+ Countries"],
              ["Response", "Within 24 Hours"],
              ["QC Standard", "Before Shipment"],
              ["Delivery", "Sea / Air / Express"],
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
  const [featuredSolution, ...regularSolutions] = data?.solutions ?? []

  return (
    <section className={`${editorial.section} ${editorial.directory}`}>
      <div className={industrial.container}>
        <header className={`${editorial.header} ${motionStyles.headingReveal}`} data-motion-reveal="true">
          <div>
            <p className={editorial.eyebrow}>{"\u2014"} Industry solutions</p>
            <h2>Find your <em>industry</em> solution.</h2>
            <p>Each solution includes hazard analysis, recommended equipment, and compliance guidance.</p>
          </div>
          <Link className={editorial.headerLink} href="/blog#industry-solutions">
            View All Solutions <MoveRight aria-hidden="true" size={20} />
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
                <span>{getSolutionSceneLabel(featuredSolution)}</span>
              </div>
              <div className={editorial.featuredCopy}>
                <small>{"\u2014"} Featured Solution</small>
                <h3>{featuredSolution.title}</h3>
                {featuredSolution.excerpt ? <p>{featuredSolution.excerpt}</p> : null}
                <ul className={editorial.solutionChecks}>
                  {["Hazard Analysis", "Equipment Guide", "Standards Info", "Product Links"].map((item) => (
                    <li key={item}>
                      <CheckCircle2 aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <span className={editorial.solutionAction}>
                  Explore Solution <MoveRight aria-hidden="true" size={18} />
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
                        <small>{getSolutionSceneLabel(solution)}</small>
                        <h3>{solution.title}</h3>
                        {solution.excerpt ? <p>{solution.excerpt}</p> : null}
                      </div>
                      <div className={editorial.rowActions}>
                        <span><CheckCircle2 aria-hidden="true" size={16} /> Certified</span>
                        <strong className={editorial.solutionAction}>
                          Details <MoveRight aria-hidden="true" size={18} />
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
            <h3>Solutions are being prepared</h3>
            <p>Browse industry PPE plans and procurement guides in the blog.</p>
            <Link className={editorial.headerLink} href="/blog#industry-solutions">
              Browse Solutions <MoveRight aria-hidden="true" size={20} />
            </Link>
          </div>
        )}
      </div>
    </section>
  )
}

function PriorityHubSpotlights({ publishedPaths }: { publishedPaths: ReadonlySet<string> | null }) {
  const hubs = [
    {
      href: "/solutions/construction-site-ppe-solution",
      title: "Construction PPE hub",
      description:
        "A single entry for construction hazards, equipment categories, downloadable planning files, and quote-ready procurement paths.",
      image: "https://shop.laifappe.com/products/1770285316377-hz4oib.webp",
      imageAlt: "Construction PPE kit with helmet, eyewear, gloves, footwear, and high visibility protection",
      highlights: ["Site-wide PPE map", "Task checklists", "Product paths", "Quote planning"],
    },
    {
      href: "/solutions/ppe-safety-equipment-for-mining-quarrying",
      title: "Mining & Quarrying PPE hub",
      description:
        "A task-based entry for mine and quarry hazards, exposure controls, PPE category paths, documentation, and bulk RFQ planning.",
      image: "https://shop.laifappe.com/solutions/ppe-safety-equipment-for-mining-quarrying-cover-1772443454027.webp",
      imageAlt: "Mining and quarry PPE for drilling, crushing, haul roads, and processing work",
      highlights: ["Task hazard map", "Exposure controls", "Product paths", "Bulk RFQ planning"],
    },
  ].filter(hub => !publishedPaths || publishedPaths.has(hub.href))
  if (!hubs.length) return null

  return (
    <div className={editorial.priorityHubs}>
      {hubs.map((hub) => (
        <Link
          className={editorial.priorityHub}
          href={hub.href}
          aria-label={`Open the ${hub.title}`}
          key={hub.href}
        >
          <div className={editorial.hubPhoto}>
            <Image src={hub.image} alt={hub.imageAlt} fill sizes="(max-width: 520px) 100vw, 210px" />
          </div>
          <div className={editorial.hubCopy}>
            <small>{"\u2014"} Priority hub</small>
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
            <span className={editorial.solutionAction}>
              Open hub <MoveRight aria-hidden="true" size={18} />
            </span>
          </div>
        </Link>
      ))}
    </div>
  )
}

function CertificationsSection() {
  return (
    <section className={quality.certifications} aria-labelledby="home-certifications-title">
      <div className={industrial.container}>
        <header className={`${quality.heading} ${motionStyles.headingReveal}`} data-motion-reveal="true">
          <p className={quality.kicker}>{"\u2014"} Certifications</p>
          <h2 id="home-certifications-title">
            Our products meet <em>international</em> standards.
          </h2>
        </header>
        <div className={quality.certificationDossier}>
          <figure className={quality.certificate}>
            <div className={quality.certificatePhoto}>
              <Image
                src="https://shop.laifappe.com/homepage/renzheng-b99b1ab149.webp"
                alt="Laifappe certification documents"
                fill
                sizes="(max-width: 760px) 100vw, (max-width: 1540px) 48vw, 720px"
              />
            </div>
            <figcaption>
              <p className={quality.kicker}>{"\u2014"} TESTED &amp; VERIFIED</p>
              <h3>Certifications your buyers can <em>rely on.</em></h3>
            </figcaption>
          </figure>
          <dl className={quality.standardsLedger} aria-label="Certification and standards summary">
            {[
              ["CE", "EN STANDARDS"],
              ["ISO", "9001:2015"],
              ["ANSI", "ISEA"],
              ["EN", "388 / 397"],
              ["BSCI", "AUDITED"],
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
          aria-label="Verified international certification seals"
        >
          {[
            ["CE", "EN STD"],
            ["ISO", "9001:2015"],
            ["ANSI", "ISEA"],
            ["EN", "388 / 397"],
            ["BSCI", "AUDITED"],
          ].map(([code, sub]) => (
            <li className={motionStyles.certSeal} key={code}>
              <strong>{code}</strong>
              <span>{sub}</span>
            </li>
          ))}
        </ul>
        <dl className={`${quality.metrics} ${motionStyles.gaugeMetrics}`} data-motion-reveal="true">
          {[
            { value: "20+", unit: "yr", label: "Experience", gauge: 0.84 },
            { value: "50+", unit: "", label: "Countries", gauge: 0.76 },
            { value: "1M+", unit: "", label: "Units / Year", gauge: 0.96 },
            { value: "100+", unit: "", label: "Technicians", gauge: 0.72 },
          ].map(({ value, unit, label, gauge }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                {value}
                {unit ? <em>{unit}</em> : null}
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
  return (
    <DeferredBackgroundSection className={`${styles.facilitySection} ${quality.facility}`}>
      <div className={industrial.container}>
        <header className={`${quality.heading} ${motionStyles.headingReveal}`} data-motion-reveal="true">
          <p className={quality.kicker}>{"\u2014"} Inside our facility</p>
          <div className={quality.headingRow}>
            <h2>See the <em>production floor</em> yourself.</h2>
            <Link className={quality.tourLink} href="/about">
              Virtual Factory Tour <MoveRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </header>
        <div className={quality.contactSheet}>
          {facilityImages.map((item, index) => (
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
  const testimonialStats = [
    ["500+", "Global Clients"],
    ["98%", "Satisfaction Rate"],
    ["4.9/5", "Average Rating"],
    ["85%", "Repeat Orders"],
  ]

  return (
    <section className={`${industrial.container} ${industrial.partners}`}>
      <div className={industrial.partnersHeader}>
        <div className={industrial.partnersTitle}>
          <SectionHeader dark eyebrow={`${"\u2014"} Trusted by global partners`} title="Trusted by industry leaders." />
        </div>
        <div className={industrial.partnersPhoto}>
          <Image src="/company/f1.webp" alt="" fill sizes="(max-width: 760px) 100vw, 38vw" aria-hidden="true" />
        </div>
      </div>
      <div className={industrial.partnerGrid}>
        {testimonials.map((testimonial) => (
          <article key={testimonial.name}>
            <blockquote><p>{testimonial.quote}</p></blockquote>
            <footer>
              <span>
                <strong>{testimonial.name}</strong>
                <small>{testimonial.role}</small>
              </span>
              <b>
                {testimonial.logo}
                <small>{testimonial.logo === "BUILDCORP" ? "INTL" : testimonial.logo === "SAFETYFIRST" ? "DISTRIBUTION" : "ENERGY"}</small>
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
  return (
    <section
      className={`${industrial.quoteBand} ${motionStyles.quoteBandMotion}`}
      data-motion-continuous="true"
      aria-labelledby="home-quote-title"
    >
      <span className={motionStyles.quoteBandBelt} aria-hidden="true" />
      <div className={`${industrial.container} ${industrial.quoteBandInner}`}>
        <h2 id="home-quote-title">Bulk orders &amp; OEM inquiries</h2>
        <div className={industrial.quoteBandActions}>
          <a
            className={`${industrial.action} ${industrial.quoteBandPrimary} ${motionStyles.actionSheen}`}
            href="#home-quote-form"
          >
            Request a Quote <MoveRight aria-hidden="true" size={18} />
          </a>
          <Link
            className={`${industrial.action} ${industrial.quoteBandSecondary} ${motionStyles.actionSheen}`}
            href="https://shop.laifappe.com/LAIFA_PPE_catalog.pdf"
            rel="noopener noreferrer"
            target="_blank"
          >
            <ArrowDown aria-hidden="true" size={18} /> Download Catalog
          </Link>
        </div>
      </div>
    </section>
  )
}

function QuoteSection() {
  return (
    <section className={`${industrial.container} ${industrial.quoteDossier}`} aria-labelledby="home-quote-details">
      <div className={industrial.quoteDetails}>
        <div className={`${industrial.quoteDetailsCopy} ${motionStyles.headingReveal}`} data-motion-reveal="true">
          <p className={industrial.editorialLabel}>{"\u2014"} Request a quote</p>
          <h2 id="home-quote-details">Ready to source <em>quality PPE?</em></h2>
          <p>
            Email our team for product inquiries, custom orders, or a detailed quotation. We help you find the right
            protection solutions.
          </p>
          <div className={industrial.quotePromises}>
            {[
              ["\u2014 01", "Itemized quotation", "Unit price, packaging, shipping and duties all line-itemed."],
              ["\u2014 02", "Free product samples", "Verified buyers receive free samples within 5 business days."],
              ["\u2014 03", "Dedicated account manager", "One point of contact from quote through to delivery."],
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
            alt="Request a PPE quotation"
            fill
            sizes="(max-width: 850px) 100vw, 46vw"
          />
        </div>
      </div>
      <div id="home-quote-form" className={industrial.quoteFormTarget} tabIndex={-1}>
        <QuoteRequestForm
          className={industrial.footerQuoteForm}
          eyebrow="- GET A QUOTE"
          source="Quote section form"
        />
      </div>
    </section>
  )
}

function OemOdmSection() {
  const capabilities = [
    {
      number: "01",
      label: "MATERIAL OPTIONS",
      title: "Material & performance selection",
      description: "Choose fabric weight, coating, leather, outsole, shell, lens, and reflective tape around your target market.",
    },
    {
      number: "02",
      label: "PRODUCT SPEC",
      title: "Fit, function, and standard matching",
      description: "Refine size grading, grip, protection level, color, comfort, and compliance requirements before mass production.",
    },
    {
      number: "03",
      label: "PRIVATE LABEL",
      title: "Branding & packaging development",
      description: "Support logo application, hang tags, barcode labels, color boxes, polybags, instructions, and export cartons.",
    },
    {
      number: "04",
      label: "SAMPLE APPROVAL",
      title: "Prototype review before bulk order",
      description: "Confirm samples for material, workmanship, color, packaging, and documentation before scaling production.",
    },
  ]

  return (
    <section className={`${industrial.container} ${manufacturing.section}`} aria-labelledby="home-oem-capabilities">
      <header className={`${manufacturing.heading} ${motionStyles.headingReveal}`} data-motion-reveal="true">
        <p className={manufacturing.kicker}>{"\u2014"} OEM / ODM Capabilities</p>
        <h2 id="home-oem-capabilities">Custom PPE programs, built around <em>your market.</em></h2>
        <p className={manufacturing.intro}>
          From product specification to branded packaging, our team supports distributors, contractors, and importers
          with practical customization options for repeat PPE programs.
        </p>
      </header>
      <div className={manufacturing.oemPanel}>
        <div className={manufacturing.oemImage}>
          <ViewportImage
            src="/homepage/custom-ppe-workwear-workflow-hd.webp"
            alt="Custom workwear program: material options, product specification, private label packaging, and sample approval"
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
        <li>Branding samples available</li>
        <li>Packaging mockups supported</li>
        <li>Pilot orders accepted</li>
        <li>Repeat programs managed</li>
      </ul>
    </section>
  )
}

const FOOTER_BRAND_NAME = "粤来发劳保"

export function NewHomeFooter() {
  return (
    <footer className={footer.root}>
      <div className={footer.wrap}>
        <div className={footer.masthead}>
          <div className={footer.brand}>
            <Link className={footer.brandLink} href="/" aria-label={`LAIFAPPE · ${FOOTER_BRAND_NAME}首页`}>
              <Image src="/favicon.ico" alt="" width={52} height={52} className={footer.logo} />
              <span>
                <strong>LAIFAPPE</strong>
                <small><span lang="zh-CN">{FOOTER_BRAND_NAME}</span> · EST. 2003</small>
              </span>
            </Link>
            <p>Since 2003, <span lang="zh-CN">{FOOTER_BRAND_NAME}</span> has manufactured certified personal protective equipment for global buyers.</p>
            <ul className={footer.badges}>
              {["CE EN", "ISO 9001", "ANSI", "BSCI"].map((badge) => (
                <li key={badge}>{badge}</li>
              ))}
            </ul>
          </div>
          <div className={footer.inquiry}>
            <p className={footer.eyebrow}>Bulk orders &amp; OEM / ODM</p>
            <h2>Sourcing PPE in bulk?</h2>
            <Link className={footer.quote} href="/quote">
              Request a Quote <MoveRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className={footer.directory}>
          <nav className={footer.group} aria-label="Footer products">
            <h3>Products</h3>
            <Link href="/categories/head-protection">Head Protection</Link>
            <Link href="/categories/hand-protection">Hand Protection</Link>
            <Link href="/categories/foot-protection">Foot Protection</Link>
            <Link href="/categories/body-protection">Workwear</Link>
            <Link href="/categories/eye-protection">Eye Protection</Link>
            <Link href="/categories/fall-protection">Fall Protection</Link>
          </nav>
          <nav className={footer.group} aria-label="Footer industry guides">
            <h3>Industry Guides</h3>
            <Link href="/blog#industry-solutions">All Industry Guides</Link>
            <Link href="/solutions/construction-site-ppe-solution">Construction</Link>
            <Link href="/solutions/ppe-for-metal-fabrication-and-welding-workshops">Metal Fabrication</Link>
            <Link href="/solutions/fall-protection-construction">Fall Protection</Link>
            <Link href="/solutions/ppe-safety-equipment-for-warehouse-logistics">Logistics</Link>
            <Link href="/solutions/ppe-safety-equipment-for-mining-quarrying">Mining</Link>
            <Link href="/solutions/ppe-for-scaffolding-and-elevated-platforms">Scaffolding</Link>
          </nav>
          <nav className={footer.group} aria-label="Footer company">
            <h3>Company</h3>
            <Link href="/about">About Us</Link>
            <Link href="/about#factory">Our Factory</Link>
            <Link href="/about#certifications">Certifications</Link>
            <Link href="/about#oem-odm">OEM / ODM</Link>
            <Link href="/cases">Procurement Cases</Link>
            <Link href="/blog">News & Blog</Link>
          </nav>
          <div className={footer.group}>
            <h3>Contact Us</h3>
            <ul className={footer.contact}>
              <li>
                <a href="tel:+8618029309938">
                  <Phone size={15} aria-hidden="true" /> +86 180 2930 9938
                </a>
              </li>
              <li>
                <a href="mailto:sales@laifappe.com">
                  <Mail size={15} aria-hidden="true" /> sales@laifappe.com
                </a>
              </li>
              <li>
                <a href="https://www.laifappe.com" rel="noopener noreferrer" target="_blank">
                  <Globe size={15} aria-hidden="true" /> www.laifappe.com
                </a>
              </li>
              <li><MapPin size={15} aria-hidden="true" /> Foshan, Guangdong, China</li>
            </ul>
          </div>
        </div>
        <div className={footer.bottom}>
          <span>&copy; 2026 <span lang="zh-CN">{FOOTER_BRAND_NAME}</span>. All Rights Reserved.</span>
          <nav aria-label="Footer legal">
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms of Use</Link>
            <a href="/sitemap.xml">Sitemap</a>
          </nav>
        </div>
      </div>
    </footer>
  )
}
