import type { AppLocale } from '@/i18n/routing'
import { JsonLd } from '@/components/seo/json-ld'
import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import type { CopyTranslator } from '@/i18n/messages'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata, getStorefrontBaseUrl } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import {
  ArrowRight,
  BadgeCheck,
  ClipboardCheck,
  Download,
  FileCheck2,
  FileText,
  HardHat,
  PackageCheck,
  Ruler,
  ShieldCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BreadcrumbJsonLd, FaqJsonLd } from '@/components/seo'
import { getSiteUrl } from '@/lib/site-url'
import styles from './rfq-template.module.css'

const PAGE_PATH = '/downloads/construction-ppe-rfq-template'
const PDF_PATH = '/downloads/construction-ppe-rfq-template.pdf'
const PDF_HREF = PDF_PATH
const QUOTE_HREF = '/quote'
const AI_QUOTE_HREF = '/tools/ai-quote'
const CALCULATOR_HREF = '/tools/ppe-calculator'
const ATTRIBUTION_SOURCE = 'construction-ppe-rfq-template'

const getFieldGroups = (t: CopyTranslator<'Static'>) => ([
  {
    label: t('projectScope'),
    items: [t('siteName'), t('deliveryCountry'), t('workerRoles'), t('orderDeadline')],
  },
  {
    label: t('ppeRequirements'),
    items: [t('ppeCategories'), t('standards'), t('quantities'), t('sizeRanges')],
  },
  {
    label: t('supplierResponse'),
    items: [t('moq'), t('leadTime'), t('samples'), t('quoteValidity')],
  },
  {
    label: t('complianceProof'),
    items: [t('certificates'), t('testReports'), t('labelPhotos'), t('userInstructions')],
  },
])

const getRfqFields = (t: CopyTranslator<'Static'>) => ([
  {
    field: t('projectAndDeliveryDetails'),
    buyerInput: t('projectTypeDeliveryCountryTargetMarketQuoteDeadlineAndExpected'),
    reason: t('keepsTheSupplierResponseTiedToTheRealJobsiteAnd'),
  },
  {
    field: t('ppeCategoryScope'),
    buyerInput: t('headEyeHandFootHiVisRespiratoryHearingFallProtection'),
    reason: t('preventsAGenericPpeBundleFromReplacingAHazardBased'),
  },
  {
    field: t('standardsAndMarkings'),
    buyerInput: t('ansiAstmNioshOshaCeEnUkcaOrBuyerSpecific'),
    reason: t('makesSupplierQuotesComparableBeforePriceNegotiationStarts'),
  },
  {
    field: t('quantitiesAndSizes'),
    buyerInput: t('workerCountInitialQuantityReplacementStockSizeCurveAndReorder'),
    reason: t('reducesUnderbuyingOversizingAndFitProblemsAfterShipment'),
  },
  {
    field: t('documentsAndSamples'),
    buyerInput: t('certificatesTestReportsDataSheetsLabelPhotosPackagingPhotosAnd'),
    reason: t('filtersSuppliersBeforeTheOrderReachesApprovalOrInspection'),
  },
  {
    field: t('packagingAndDelivery'),
    buyerInput: t('cartonLabelingWorkerKitsTradePacksPrivateLabelIncotermsAnd'),
    reason: t('makesBulkOrdersEasierToIssueTrackAndReplenishOn'),
  },
])

const getCategoryRows = (t: CopyTranslator<'Static'>) => ([
  [t('headProtection'), 'ANSI/ISEA Z89.1, EN 397', t('typeClassSuspensionChinStrapAccessoryCompatibility')],
  [t('eyeAndFaceProtection'), 'ANSI Z87.1, EN 166', t('safetyGlassesGogglesFaceShieldsAntiFogSplashOrDust')],
  [t('handProtection'), 'ANSI/ISEA 105, EN 388, EN 374', t('cutImpactGripCoatingChemicalHeatAndSizeRange')],
  [t('safetyFootwear'), t('astmF2413EnIso20345'), t('toeCapPunctureSlipEhWaterproofMetatarsalSizeCurve')],
  [t('highVisibilityClothing'), 'ANSI/ISEA 107, EN ISO 20471', t('classColorReflectiveLayoutRainwearReplacementTiming')],
  [t('respiratoryProtection'), t('nioshEn149En140'), t('filterTypeCartridgeSizeFitTestingReplacementParts')],
  [t('hearingProtection'), t('nrrSnrEn352'), t('earplugEarmuffHelmetMountedOptionHygieneAndRefillStock')],
  [t('fallProtection'), 'ANSI Z359, EN 361 family', t('harnessSizeLanyardSrlAnchorInspectionAndRescuePlanning')],
])

const getToolSteps = (t: CopyTranslator<'Static'>) => ([
  {
    href: CALCULATOR_HREF,
    title: t('estimateQuantitiesFirst'),
    description: t('useThePpeCalculatorToTurnWorkerCountAndReplacement'),
    icon: PackageCheck,
  },
  {
    href: AI_QUOTE_HREF,
    title: t('draftTheRfqWording'),
    description: t('useTheAiQuoteToolWhenYouNeedHelpTurning'),
    icon: FileText,
  },
  {
    href: '/tools/size-guide',
    title: t('checkFootwearSizing'),
    description: t('useTheSizeGuideBeforeLockingSafetyBootSizesWidth'),
    icon: Ruler,
  },
  {
    href: '/tools/hard-hat-class-decoder',
    title: t('decodeHardHatClasses'),
    description: t('useTheHardHatDecoderBeforeSpecifyingTypeIIi'),
    icon: HardHat,
  },
])

const getFaqItems = (t: CopyTranslator<'Static'>) => ([
  {
    question: t('whatIsAConstructionPpeRfq'),
    answer:
      t('aConstructionPpeRfqIsARequestForQuoteThat'),
  },
  {
    question: t('whatShouldBeIncludedInAPpeRfqTemplate'),
    answer:
      t('aPpeRfqTemplateShouldIncludeWorkerRolesPpeCategories'),
  },
  {
    question: t('isThisDifferentFromAConstructionRfi'),
    answer:
      t('yesAnRfiUsuallyAsksForInformationOrClarificationDuring'),
  },
  {
    question: t('canIUseThisTemplateForContractorPpeKits'),
    answer:
      t('yesUseTheTemplateToDefineKitTypeTradeOr'),
  },
  {
    question: t('canISendThisTemplateToLaifappeForAQuote'),
    answer:
      t('yesDownloadTheTemplateFillInTheFieldsYouAlready'),
  },
])

export const generateMetadata = createPageMetadata('/downloads/construction-ppe-rfq-template', async locale => {
  const t = await getTranslations({ locale, namespace: 'Static' })
  return {
    title: t('constructionPpeRfqTemplateMetaTitle'),
    description:
      t('constructionPpeRfqTemplateMetaDescription'),
  }
})

export default async function ConstructionPpeRfqTemplatePage({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)
  const t = await getTranslations('Static')


  const baseUrl = getStorefrontBaseUrl(locale)
  const pageUrl = `${baseUrl}${PAGE_PATH}`
  const breadcrumbItems = [
    { name: t('home'), url: baseUrl },
    { name: t('constructionPpeRfqTemplate'), url: pageUrl },
  ]

  return (
    <div className={styles.page}>
      <BreadcrumbJsonLd locale={locale} items={breadcrumbItems} />
      <FaqJsonLd locale={locale} items={getFaqItems(t)} />
      <WebPageJsonLd locale={locale} url={pageUrl} />

      <section className={styles.hero}>
        <div className="container mx-auto grid gap-10 px-4 py-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(360px,0.95fr)] lg:px-6 lg:py-16">
          <div className="flex min-w-0 flex-col justify-center">
            <nav className="mb-7 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <Link href="/" className="hover:text-foreground">{t('home')}</Link>
              <span>/</span>
              <span className="text-foreground">{t('rfqTemplate')}</span>
            </nav>
            <div className={styles.kicker}>
              <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />{t('constructionPpeProcurementAsset')}</div>
            <h1 className="max-w-4xl text-4xl leading-[1.08] text-foreground sm:text-5xl lg:text-6xl">{t('constructionPpeRfqTemplateForBulkOrders')}</h1>
            <p className="mt-6 max-w-3xl text-base leading-7 text-muted-foreground sm:text-lg">{t('useThisConstructionPpeRfqTemplateToRequestComparableQuotes')}</p>
            <p className="mt-4 max-w-3xl text-sm leading-6 text-muted-foreground sm:text-base">{t('theTemplateHelpsBuyersDefineQuantitiesStandardsSizeRangesSupplier')}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="min-h-11">
                <a
                  href={PDF_HREF}
                  download
                  data-download-asset="construction-ppe-rfq-template"
                  data-download-source="construction-ppe-rfq-template"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />{t('downloadRfqTemplate')}{locale === 'fr' && ' (EN)'}
                </a>
              </Button>
              <Button asChild size="lg" variant="outline" className="min-h-11">
                <Link href={QUOTE_HREF} data-source={ATTRIBUTION_SOURCE}>{t('requestABulkPpeQuote')}<ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
            <div className="mt-7 flex flex-wrap gap-2 text-xs font-semibold text-muted-foreground">
              {[t('standards'), t('quantities'), t('sizes'), t('supplierDocuments'), t('delivery')].map((item) => (
                <span key={item} className={styles.tag}>
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className={`${styles.fieldMap} p-5 sm:p-6`}>
            <div className="flex items-start justify-between gap-4 border-b pb-5">
              <div>
                <p className="text-sm font-semibold text-primary">{t('rfqFieldMap')}</p>
                <h2 className="mt-2 text-2xl font-semibold text-foreground">{t('whatTheTemplateHelpsYouCapture')}</h2>
              </div>
              <span className={`${styles.icon} flex h-11 w-11 shrink-0 items-center justify-center`}>
                <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-5 divide-y border bg-background">
              {getFieldGroups(t).map((group) => (
                <section key={group.label} className="p-4">
                  <h3 className="text-sm font-semibold text-foreground">{group.label}</h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {group.items.map((item) => (
                      <span
                        key={item}
                        className="border bg-muted/40 px-2.5 py-1 text-xs font-medium text-muted-foreground"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-12 lg:px-6">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold text-primary">{t('templateScope')}</p>
          <h2 className="mt-3 font-serif text-3xl leading-tight text-foreground sm:text-4xl">{t('whatThisConstructionPpeRfqTemplateIncludes')}</h2>
          <p className="mt-4 text-sm leading-6 text-muted-foreground sm:text-base">{t('useTheseFieldsBeforeAskingSuppliersForPriceSamplesDocuments')}</p>
        </div>

        <div className="mt-8 min-w-0 overflow-hidden border bg-background">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-muted/60 text-xs font-semibold uppercase text-muted-foreground">
                <tr>
                  <th className="px-5 py-4">{t('rfqField')}</th>
                  <th className="px-5 py-4">{t('buyerInput')}</th>
                  <th className="px-5 py-4">{t('whyItMatters')}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {getRfqFields(t).map((row) => (
                  <tr key={row.field} className="align-top">
                    <td className="px-5 py-4 font-semibold text-foreground">{row.field}</td>
                    <td className="px-5 py-4 leading-6 text-muted-foreground">{row.buyerInput}</td>
                    <td className="px-5 py-4 leading-6 text-muted-foreground">{row.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className={styles.sectionBand}>
        <div className="container mx-auto grid gap-8 px-4 py-12 lg:grid-cols-[0.8fr_1.2fr] lg:px-6">
          <div>
            <p className="text-sm font-semibold text-primary">{t('categoryMatrix')}</p>
            <h2 className="mt-3 font-serif text-3xl leading-tight text-foreground">{t('ppeCategoriesCovered')}</h2>
            <p className="mt-4 text-sm leading-6 text-muted-foreground">{t('keepThePageFocusedOnRfqExecutionForDeeperBuying')}</p>
            <div className="mt-6 flex flex-col gap-3">
              <Link
                href="/blog/bulk-construction-ppe-procurement"
                className="inline-flex min-h-11 items-center gap-2 border px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
              >{t('bulkProcurementGuide')}<ArrowRight className="h-4 w-4 text-primary" aria-hidden="true" />
              </Link>
              <Link
                href="/blog/construction-ppe-checklist"
                className="inline-flex min-h-11 items-center gap-2 border px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
              >{t('constructionPpeChecklist')}<ArrowRight className="h-4 w-4 text-primary" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {getCategoryRows(t).map(([category, standard, notes]) => (
              <article key={category} className="border bg-card p-4">
                <div className="flex items-start gap-3">
                  <span className={`${styles.icon} mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center`}>
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-foreground">{category}</h3>
                    <p className="mt-1 text-xs font-semibold text-primary">{standard}</p>
                    <p className="mt-2 text-sm leading-5 text-muted-foreground">{notes}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-12 lg:px-6">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(320px,0.75fr)]">
          <div className="border bg-card p-5 sm:p-6">
            <p className="text-sm font-semibold text-primary">{t('copyPasteEmail')}</p>
            <h2 className="mt-3 font-serif text-3xl leading-tight text-foreground">{t('shortRfqEmailToSendWithTheTemplate')}</h2>
            <div className="mt-6 border bg-muted/30 p-4 text-sm leading-6 text-muted-foreground">
              <p className="font-semibold text-foreground">{t('subjectConstructionPpeRfqRequest')}</p>
              <p className="mt-4">{t('helloPleaseQuoteTheAttachedConstructionPpeScopeWeNeed')}</p>
              <p className="mt-4">{t('pleaseAlsoNoteAnySubstitutionsDocumentGapsOrSizeLimitations')}</p>
            </div>
          </div>

          <aside className="border bg-background p-5 sm:p-6">
            <p className="text-sm font-semibold text-primary">{t('useItWithTools')}</p>
            <div className="mt-4 divide-y border">
              {getToolSteps(t).map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    data-source={ATTRIBUTION_SOURCE}
                    className="group block bg-card p-4 transition-colors hover:bg-primary/5"
                  >
                    <div className="flex items-start gap-3">
                      <span className={`${styles.icon} flex h-9 w-9 shrink-0 items-center justify-center`}>
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-foreground group-hover:text-primary">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-sm leading-5 text-muted-foreground">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          </aside>
        </div>
      </section>

      <section className="border-y bg-muted/30">
        <div className="container mx-auto px-4 py-12 lg:px-6">
          <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="text-sm font-semibold text-primary">{t('faq')}</p>
              <h2 className="mt-3 font-serif text-3xl leading-tight text-foreground">{t('rfqTemplateQuestions')}</h2>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">{t('quickAnswersBeforeDownloadingTheTemplateOrSendingABulk')}</p>
            </div>
            <div className="grid gap-3">
              {getFaqItems(t).map((item) => (
                <article key={item.question} className="border bg-background p-5">
                  <h3 className="text-base font-semibold text-foreground">{item.question}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.answer}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-12 lg:px-6">
        <div className={`${styles.closing} p-5 sm:p-7`}>
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-3xl">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-primary">
                <BadgeCheck className="h-4 w-4" aria-hidden="true" />{t('readyToCompareSupplierResponses')}</div>
              <h2 className="font-serif text-3xl leading-tight text-foreground">{t('downloadTheRfqTemplateThenSendTheFilledScopeFor')}</h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">{t('youCanSendACompleteTemplateOrStartWithA')}</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
              <Button asChild size="lg" className="min-h-11">
                <a
                  href={PDF_HREF}
                  download
                  data-download-asset="construction-ppe-rfq-template"
                  data-download-source="construction-ppe-rfq-template-bottom"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />{t('downloadTemplate')}{locale === 'fr' && ' (EN)'}
                </a>
              </Button>
              <Button asChild size="lg" variant="outline" className="min-h-11 bg-background">
                <Link href={QUOTE_HREF} data-source={ATTRIBUTION_SOURCE}>{t('requestQuote')}<ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

function WebPageJsonLd({ url, locale }: { url: string; locale: AppLocale }) {
  const t = useTranslations('Static')

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    inLanguage: locale,
    name: t('constructionPpeRfqTemplateForBulkOrders'),
    description:
      t('downloadAConstructionPpeRfqTemplateForBulkOrdersCovering'),
    url,
    mainEntity: {
      '@type': 'DigitalDocument',
      inLanguage: 'en',
      name: t('constructionPpeRfqTemplate'),
      url: `${getSiteUrl()}${PDF_PATH}`,
      fileFormat: 'application/pdf',
    },
  }

  return <JsonLd data={jsonLd} />
}
