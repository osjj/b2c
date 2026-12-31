import { useTranslations } from 'next-intl'
import type { CopyTranslator } from '@/i18n/messages'
import Image from "next/image"
import { Link } from '@/i18n/navigation'
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Factory,
  Globe2,
  PackageCheck,
  ShieldCheck,
  Truck,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { FactoryTourDialog } from "@/modules/home-new/components/FactoryTourDialog"
import { QuoteDrawer, QuoteRequestForm } from "@/modules/home-new/components/QuoteRequestForm"
import { COMPANY_NAME } from "@/lib/company"
import {
  getAuditPills,
  aboutImageUrls,
  getBuyerProof,
  getBusinessScope,
  getCompanyHighlights,
  getCompanyIntroImages,
  getCompanyIntroParagraphs,
  getCertifications,
  getDeliverySteps,
  getFactorySteps,
  getHeroStats,
  getOemCapabilities,
  getPresencePhotos,
  getSupplierFacts,
} from "./data"
import styles from "./about-new.module.css"

const getTrustCards = (t: CopyTranslator<'About'>): Array<{
  icon: LucideIcon
  title: string
  description: string
}> => ([
  {
    icon: Building2,
    title: t('visibleSupplierIdentity'),
    description: t('realFoshanOperationPublicContactChannelsAndShowroomReadyProduct'),
  },
  {
    icon: Factory,
    title: t('inspectableProduction'),
    description: t('factoryFloorPackingAreaWarehouseAndQcProcessCanBe'),
  },
  {
    icon: ShieldCheck,
    title: t('standardsLedSourcing'),
    description: t('ceEnAnsiIsoAndProductSpecificCertificateDocumentsCan'),
  },
  {
    icon: Truck,
    title: t('exportExecution'),
    description: t('packingPhotosCartonDetailsLogisticsRoutingAndShipmentOptionsAre'),
  },
])

const getSupplierSections = (t: CopyTranslator<'About'>) => ([
  { id: "factory", label: t('factoryQc') },
  { id: "certifications", label: t('certifications'), detail: t('qualityChecks') },
  { id: "oem-odm", label: t('oemOdm'), detail: t('sampleApproval') },
  { id: "delivery", label: t('packingExport') },
] as const)

export function AboutNewPage() {
  const t = useTranslations('About')

  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        <nav className={styles.breadcrumb} aria-label={t('breadcrumb')}>
          <Link href="/">{t('home')}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{t('about')}</span>
        </nav>
        <HeroSection />
        <SupplierProfile />
        <nav className={styles.sectionNav} aria-label={t('supplierInformation')}>
          <p className={styles.kicker} id="supplier-workflow-title">{t('fromSampleToShipment')}</p>
          <ol>
            {getSupplierSections(t).map((section, index) => (
              <li key={section.id}>
                <a href={`#${section.id}`}>
                  <span aria-hidden="true">0{index + 1}</span>
                  <div>
                    {section.label}
                    {"detail" in section && <small>{section.detail}</small>}
                  </div>
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <AuditStrip />
        <CompanyIntroductionSection />
        <FactorySection />
        <QualitySection />
        <OemSection />
        <DeliverySection />
        <BuyerProofSection />
        <QuoteSection />
      </div>
    </div>
  )
}

function HeroSection() {
  const t = useTranslations('About')

  return (
    <section className={styles.hero} aria-labelledby="about-title">
      <div className={styles.heroCopy}>
        <p className={styles.eyebrow}>
          <span>{t('foshanChinaEst2003')}<small>{t('ppeSupplierProfileForGlobalBuyers')}</small>
          </span>
        </p>
        <h1 id="about-title">{t('about')}{' '}<span>Laifappe</span>
        </h1>
        <p className={styles.heroSubtitle}>{t('ppeManufacturingInFoshan')}</p>
        <p className={styles.description}>
          <strong>{t('inspectTheFactoryBehindYourPpeProgram')}</strong>{" "}{t('laifappeHelpsDistributorsContractorsAndProcurementTeamsSourceCertifiedPpe')}</p>
        <div className={styles.heroActions}>
          <QuoteDrawer
            source="About hero supplier inquiry"
            trigger={
              <button className={styles.button} type="button">{t('requestSupplierInfo')}<ArrowRight aria-hidden="true" size={17} />
              </button>
            }
          />
          <a
            className={`${styles.button} ${styles.buttonGhost}`}
            href="https://shop.laifappe.com/LAIFA_PPE_catalog.pdf"
            rel="noopener noreferrer"
            target="_blank"
          >{t('downloadCatalog')}</a>
        </div>
      </div>

      <figure className={styles.heroFigure}>
        <div className={styles.heroPhoto}>
          <div>
            <Image
              src={aboutImageUrls.productionFloor}
              alt={t('laifappePpeProductionFloorInFoshan')}
              fill
              priority
              sizes="(min-width: 1440px) 945px, (min-width: 861px) 66vw, 100vw"
            />
          </div>
        </div>
        <figcaption>{t('productionFloorAtOurFoshanFacilityGuangdongChina')}</figcaption>
      </figure>
    </section>
  )
}

function SupplierProfile() {
  const t = useTranslations('About')

  return (
    <section className={styles.supplierProfile} aria-labelledby="supplier-profile-title">
      <div className={styles.supplierIdentity}>
        <p className={styles.kicker}>{t('supplierProfile')}</p>
        <h2 id="supplier-profile-title">{COMPANY_NAME}</h2>
      </div>
      <dl className={styles.supplierStats}>
        {getHeroStats(t).map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <dl className={styles.supplierFacts}>
        {getSupplierFacts(t).filter(({ label }) => label !== "Business" && label !== "Founded").map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function AuditStrip() {
  const t = useTranslations('About')

  return (
    <section className={styles.auditStrip} aria-label={t('supplierTrustChecks')}>
      {getAuditPills(t).map((item) => (
        <span key={item}>
          <CheckCircle2 aria-hidden="true" size={16} strokeWidth={1.8} />
          {item}
        </span>
      ))}
    </section>
  )
}

function CompanyIntroductionSection() {
  const t = useTranslations('About')

  return (
    <section className={styles.section}>
      <p className={styles.sectionLabel}>{t('companyIntroduction')}</p>
      <div className={styles.companyIntroGrid}>
        <div>
          <p className={styles.kicker}>{t('aboutYuelaifaLaifappe')}</p>
          <h2>{t.rich('foundedIn2003BuiltFromBroadLaborProtectionSupplyInto', { em: chunks => <em>{chunks}</em> })}</h2>
          <div className={styles.companyIntroText}>
            {getCompanyIntroParagraphs(t).map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <div className={styles.companyScope}>
            {getBusinessScope(t).map((item) => (
              <span key={item}>
                <CheckCircle2 aria-hidden="true" size={18} strokeWidth={1.8} />
                {item}
              </span>
            ))}
          </div>
          <div className={styles.companyHighlights}>
            {getCompanyHighlights(t).map((item) => (
              <div key={item.label}>
                <strong>{item.value}</strong>
                <small>{item.label}</small>
              </div>
            ))}
          </div>
        </div>
        <div className={styles.companyIntroMedia}>
          {getCompanyIntroImages(t).map((image, index) => (
            <figure
              className={`${styles.companyIntroImage} ${
                index === 0 ? styles.companyIntroImageWide : ""
              }`}
              key={image.title}
            >
              <div className={styles.companyIntroPhoto}>
                <Image src={image.image} alt={image.title} fill sizes="(max-width: 900px) 100vw, 54vw" />
              </div>
              <figcaption className={styles.companyIntroCaption}>
                <span>{image.title}</span>
                <small>{image.description}</small>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
      <div className={styles.presenceSection}>
        <div className={styles.presenceHeader}>
          <div className={styles.sectionIntro}>
            <p className={styles.kicker}>{t('realLocalPresence')}</p>
            <h2>{t.rich('aClearViewOfOurFactoryShowroomOfficeAndBuyer', { em: chunks => <em>{chunks}</em> })}</h2>
          </div>
          <p>{t('reviewTheSpacesBehindTheSourcingProcessProductionPlantShowroom')}</p>
        </div>
        <div className={styles.presenceGrid}>
          {getPresencePhotos(t).map((photo) => (
            <article key={photo.title}>
              <div>
                <Image src={photo.image} alt={photo.title} fill sizes="(max-width: 900px) 100vw, 25vw" />
                <span>{photo.label}</span>
              </div>
              <h3>{photo.title}</h3>
              <p>{photo.description}</p>
            </article>
          ))}
        </div>
      </div>
      <div className={styles.profileTrustGrid}>
        {getTrustCards(t).map(({ icon: Icon, title, description }) => (
          <article key={title}>
            <Icon aria-hidden="true" size={22} strokeWidth={1.7} />
            <h3>{title}</h3>
            <p>{description}</p>
          </article>
        ))}
      </div>
    </section>
  )
}

function FactorySection() {
  const t = useTranslations('About')

  return (
    <section className={styles.factory} id="factory" aria-labelledby="factory-title">
      <figure className={styles.factoryPhoto}>
        <Image
          src={aboutImageUrls.hero02}
          alt={t('laifappeBrightPpeProductionWorkshop')}
          fill
          sizes="(min-width: 1440px) 800px, (min-width: 861px) 57vw, 100vw"
        />
      </figure>
      <div className={styles.factoryCopy}>
        <p className={styles.kicker}>{t('insideTheFactory')}</p>
        <h2 className={`${styles.heading} ${styles.markedHeading}`} id="factory-title">{t('factoryQualityControl')}</h2>
        <p className={styles.description}>
          <strong>{t('aPracticalProductionProcessFromSpecificationToShipment')}</strong>{" "}{t('fromInquiryToShippingMaterialsAreCheckedSamplesAreApproved')}</p>
        <ol className={styles.process}>
          {getFactorySteps(t).map(({ number, title, description }) => (
            <li key={number}>
              <span className={styles.stepNumber} aria-hidden="true">{number}</span>
              <div>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className={styles.factoryTour}>
          <FactoryTourDialog />
        </div>
      </div>
    </section>
  )
}

function QualitySection() {
  const t = useTranslations('About')

  return (
    <section className={styles.section} id="certifications">
      <div className={styles.qualityDossier}>
        <div className={styles.qualityNarrative}>
          <p className={styles.kicker}>{t('qualityAndDocuments')}</p>
          <h2>{t.rich('complianceDocumentsPreparedForBuyerReview', { em: chunks => <em>{chunks}</em> })}</h2>
          <p>{t('forPpeSourcingProjectsOurTeamCanPrepareBusinessDocuments')}</p>

          <div className={styles.documentPanel}>
            {[t('businessLicense'), t('certificateFiles'), t('testReports'), t('packingRecords'), t('samplePhotos')].map(
              (item) => (
                <span key={item}>
                  <CheckCircle2 aria-hidden="true" size={17} strokeWidth={1.8} />
                  {item}
                </span>
              ),
            )}
          </div>

          <div className={styles.certGrid}>
            {getCertifications(t).map((cert) => (
              <span key={cert.mark}>
                <strong>{cert.mark}</strong>
                <small>{cert.label}</small>
              </span>
            ))}
          </div>
          <Link className={`${styles.button} ${styles.buttonGhost} mt-4`} href="/quality-certifications">
            {t('compareStandards')} <ArrowRight aria-hidden="true" size={17} />
          </Link>
        </div>

        <figure className={styles.qualityCertificate}>
          <div className={styles.qualityCertificateFrame}>
            <Image
              src={aboutImageUrls.zhengshu}
              alt={t('laifappeBusinessLicenseAndPpeCertificateDocuments')}
              fill
              sizes="(max-width: 900px) 100vw, 58vw"
            />
          </div>
          <figcaption>
            <ClipboardCheck aria-hidden="true" size={18} strokeWidth={1.8} />{t('certificateAndReportExamplesShownForBuyerReview')}</figcaption>
        </figure>
      </div>
    </section>
  )
}

function OemSection() {
  const t = useTranslations('About')

  return (
    <section className={styles.section} id="oem-odm">
      <div className={styles.oemHeader}>
        <div className={styles.sectionIntro}>
          <p className={styles.kicker}>{t('oemOdmCapability')}</p>
          <h2>{t.rich('customPpeProgramsBuiltAroundYourMarket', { em: chunks => <em>{chunks}</em> })}</h2>
        </div>
        <p>{t('oemOrderPlanning')}</p>
      </div>
      <div className={styles.oemMedia}>
        <Image
          src={aboutImageUrls.oemOdmCapabilities}
          alt={t('customWorkwearProgramMaterialOptionsProductSpecificationPrivateLabelPackaging')}
          fill
          quality={90}
          sizes="100vw"
        />
      </div>
      <div className={styles.oemCards}>
        {getOemCapabilities(t).map((item, index) => (
          <article key={item.title}>
            <small>{String(index + 1).padStart(2, "0")}</small>
            <h3>{item.title}</h3>
            <p>{item.description}</p>
          </article>
        ))}
      </div>
      <Link className={`${styles.button} ${styles.buttonGhost} mt-4`} href="/oem-custom-ppe">
        {t('reviewOemOptions')} <ArrowRight aria-hidden="true" size={17} />
      </Link>
    </section>
  )
}

function DeliverySection() {
  const t = useTranslations('About')

  return (
    <section className={styles.section} id="delivery">
      <div className={styles.deliveryGrid}>
        <div>
          <div className={styles.sectionIntro}>
            <p className={styles.kicker}>{t('warehouseAndDelivery')}</p>
            <h2>{t.rich('clearOrderStagesFromQuoteToDelivery', { em: chunks => <em>{chunks}</em> })}</h2>
            <p>{t('forB2bPpeTrustIsBuiltThroughClearOrderStages')}</p>
          </div>
          <div className={styles.deliverySteps}>
            {getDeliverySteps(t).map((step, index) => (
              <article key={step.title}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.detail}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
        <div className={styles.deliveryMedia}>
          <figure className={styles.deliveryImageWide}>
            <Image
              src={aboutImageUrls.baozhuang}
              alt={t('laifappePpePackingAndQualityInspectionArea')}
              fill
              sizes="(max-width: 900px) 100vw, 44vw"
            />
          </figure>
          <figure>
            <Image
              src={aboutImageUrls.canku02}
              alt={t('laifappePpeWarehouseInventory')}
              fill
              sizes="(max-width: 900px) 50vw, 22vw"
            />
          </figure>
          <figure>
            <Image
              src={aboutImageUrls.wuliu}
              alt={t('globalLogisticsMapForPpeExport')}
              fill
              sizes="(max-width: 900px) 50vw, 22vw"
            />
          </figure>
        </div>
      </div>
    </section>
  )
}

function BuyerProofSection() {
  const t = useTranslations('About')

  return (
    <section className={styles.section}>
      <div className={styles.buyerHeader}>
        <div className={styles.sectionIntro}>
          <p className={styles.kicker}>{t('buyerTouchpoints')}</p>
          <h2>{t.rich('buyerMeetingsAndSampleReviewsFromRealTradeTouchpoints', { em: chunks => <em>{chunks}</em> })}</h2>
        </div>
        <p>{t('tradeShowAndSampleReviewPhotosShowHowBuyersCompare')}</p>
      </div>
      <div className={styles.buyerGrid}>
        {getBuyerProof(t).map((item) => (
          <article key={item.title}>
            <div>
              <Image src={item.image} alt={item.title} fill sizes="(max-width: 900px) 100vw, 50vw" />
            </div>
            <h3>{item.title}</h3>
            <p>{item.description}</p>
          </article>
        ))}
      </div>
    </section>
  )
}

function QuoteSection() {
  const t = useTranslations('About')

  return (
    <section className={styles.section} id="supplier-documents" aria-labelledby="supplier-documents-title">
      <div className={styles.quote}>
        <h2 id="supplier-documents-title">{t('requestSupplierDocuments')}</h2>
        <p>{t('getCatalogsTestReportsAndFactoryInformationForYourEvaluation')}</p>
        <a className={styles.button} href="#supplier-inquiry-form">{t('contactOurTeam')}<ArrowRight aria-hidden="true" size={17} />
        </a>
      </div>
      <div className={styles.quoteSection} id="supplier-inquiry-form" tabIndex={-1}>
        <div className={styles.quoteImage}>
          <Image
            src={aboutImageUrls.email}
            alt={t('requestLaifappeSupplierDocumentsAndQuote')}
            fill
            sizes="(max-width: 860px) 100vw, 48vw"
          />
          <div>
            <p className={styles.kicker}>{t('requestSupplierInformation')}</p>
            <h3>{t('askForCatalogCertificatesSamplesOrABulkQuote')}</h3>
            <p>{t('sendProductTypeQuantityTargetStandardPackagingNeedsAndDestination')}</p>
            <div className={styles.quoteMiniStats}>
              <span><Award aria-hidden="true" size={18} strokeWidth={1.8} />{' '}{t('certificateSupport')}</span>
              <span><PackageCheck aria-hidden="true" size={18} strokeWidth={1.8} />{' '}{t('packingPhotos')}</span>
              <span><Globe2 aria-hidden="true" size={18} strokeWidth={1.8} />{' '}{t('exportLogistics')}</span>
            </div>
          </div>
        </div>
        <QuoteRequestForm
          className={styles.quoteFormPanel}
          eyebrow={t('supplierInquiry')}
          source="About new supplier inquiry form"
        />
      </div>
    </section>
  )
}
