import { useLocale, useTranslations } from 'next-intl'
import Image from 'next/image'
import { StorefrontLink as Link } from '@/i18n/StorefrontLink'
import { ArrowDown, ArrowUpRight, FileText, FolderOpen } from 'lucide-react'
import type { CaseCard } from '@/lib/cases/data'
import { isCasePrivateImage } from '@/lib/cases/private-image-path'
import { caseInquiryHref, caseInquirySource } from '@/lib/cases/inquiry'
import { caseNumber, formatCaseDate } from './case-format'
import styles from './case-listing.module.css'
import sharedStyles from './cases.module.css'

const CENTRAL_ASIA_WORKWEAR_CASE_SLUG = 'central-asia-oil-company-workwear-ppe-procurement-case-study'

export function CaseListing({ cases, preview = false }: { cases: CaseCard[]; preview?: boolean }) {
  const locale = useLocale()
  const t = useTranslations('Content')
  const [lead, ...archive] = cases
  const caseHref = (caseStudy: CaseCard) => preview ? `/admin/cases/${caseStudy.id}/preview` : `/cases/${caseStudy.slug}`
  return (
    <div className={`${sharedStyles.theme} ${styles.page}`} data-case-preview={preview}>
      {preview && <div className={sharedStyles.previewBanner}><FileText size={16} aria-hidden="true" /><span>{t('internalListingPreviewUnpublishedContentIsNotVisible')}</span></div>}
      <section className={styles.indexHero} aria-labelledby="case-index-title">
        <div className={sharedStyles.wrap}>
          <nav className={sharedStyles.breadcrumb} aria-label={t('breadcrumb')}>
            <Link href="/">{t('home')}</Link><span aria-hidden="true">/</span><span aria-current="page">{t('procurementCasesMore')}</span>
          </nav>
          <div className={styles.heroCopy}>
            <div className={sharedStyles.eyebrow}>{t('lAIFAPPEPROCUREMENTARCHIVE')}</div>
            <h1 id="case-index-title" className={styles.indexTitle}>{t('realOrdersTheFullStory')}</h1>
            <p className={styles.heroDescription}>{t('aCloserLookAtPPEProcurementWhatBuyers')}</p>
          </div>
          <div className={styles.archiveNav}>
            <a href="#case-archive" className={styles.textLink}>{t('exploreProcurementCases')} <ArrowDown size={17} aria-hidden="true" /></a>
            <div className={styles.archivePrinciples}>
              <span><b>01</b> {t('buyerContext')}</span><span><b>02</b> {t('procurementDetails')}</span><span><b>03</b> {t('projectProcess')}</span>
            </div>
          </div>
        </div>
      </section>
      <section className={`${sharedStyles.wrap} ${styles.archiveSection}`} id="case-archive" aria-labelledby="case-archive-title">
        <div className={styles.sectionHeading}><div><span className={sharedStyles.eyebrow}>{t('tHECASEFILES')}</span><h2 id="case-archive-title">{t('procurementCases')}</h2></div><p>{t('documentedProjectsSpecificDetailsNotBlanketPromises')}</p></div>
        {lead ? (
          <>
            <Link href={caseHref(lead)} prefetch={false} className={styles.featuredCase}>
              <div className={styles.featuredMedia}>
                {lead.coverImage ? (
                  <Image
                    src={lead.coverImage}
                    alt={lead.coverAlt}
                    fill
                    priority
                    unoptimized={isCasePrivateImage(lead.coverImage)}
                    sizes="(max-width: 720px) 100vw, (max-width: 1440px) 50vw, 660px"
                    className={styles.caseImage}
                    data-cover-backdrop={lead.slug === CENTRAL_ASIA_WORKWEAR_CASE_SLUG ? 'white' : undefined}
                  />
                ) : <DossierCover caseStudy={lead} />}
              </div>
              <div className={styles.featuredContent}>
                <span className={styles.featuredLabel}>{lead.featured ? t('featuredCase') : t('caseFile01')}</span>
                <CaseMeta caseStudy={lead} /><h3>{lead.title}</h3><p>{lead.summary}</p>
                {lead.procurement.length > 0 && <ul className={styles.scopeChips}>{lead.procurement.slice(0, 4).map((item, index) => <li key={`${item.name}-${index}`}>{item.name}</li>)}</ul>}
                <div className={styles.caseCardFooter}><span className={styles.readCase}>{t('readTheCase')} <ArrowUpRight size={18} aria-hidden="true" /></span><span>{lead.cooperationDate ? formatCaseDate(lead.cooperationDate, locale) : t('procurementRecord')}</span></div>
              </div>
            </Link>
            {archive.length > 0 && (
              <section className={styles.caseArchive} aria-labelledby="case-list-title">
                <h3 id="case-list-title">{t('caseArchive')}</h3>
                <div className={styles.caseGrid}>{archive.map((caseStudy, index) => (
                  <Link href={caseHref(caseStudy)} prefetch={false} key={caseStudy.id} className={styles.caseCard}>
                    <div className={styles.cardMedia}>
                      {caseStudy.coverImage ? (
                        <Image
                          src={caseStudy.coverImage}
                          alt={caseStudy.coverAlt}
                          fill
                          unoptimized={isCasePrivateImage(caseStudy.coverImage)}
                          sizes="(max-width: 720px) 100vw, (max-width: 1440px) 27vw, 352px"
                          className={styles.caseImage}
                          data-cover-backdrop={caseStudy.slug === CENTRAL_ASIA_WORKWEAR_CASE_SLUG ? 'white' : undefined}
                        />
                      ) : <DossierCover caseStudy={caseStudy} />}
                      <span className={styles.mediaLabel}>{t('cASEFILEMore')} {caseNumber(index + 1)}</span>
                    </div>
                    <div className={styles.cardContent}>
                      <CaseMeta caseStudy={caseStudy} />
                      <h4>{caseStudy.title}</h4>
                      <p>{caseStudy.summary}</p>
                      <div className={styles.caseCardFooter}><span>{caseStudy.cooperationDate ? formatCaseDate(caseStudy.cooperationDate, locale) : t('procurementRecord')}</span></div>
                    </div>
                    <span className={`${styles.readCase} ${styles.archiveAction}`}>{t('readTheCase')} <ArrowUpRight size={18} aria-hidden="true" /></span>
                  </Link>
                ))}</div>
              </section>
            )}
          </>
        ) : (
          <div className={styles.emptyArchive}>
            <div className={styles.emptyMark} aria-hidden="true"><FolderOpen size={48} strokeWidth={1} /><span>{t('cASEARCHIVE')}</span></div>
            <div className={styles.emptyContent}><span className={sharedStyles.eyebrow}>{t('aNOTEFROMOURTEAM')}</span><h3>{t('goodCaseStories')}<br />{t('startWithTheFacts')}</h3><p>{t('noProcurementCasesHaveBeenPublishedYetWe')}</p><Link href="/quote" data-source="cases-empty" className={styles.textLink}>{t('discussYourProcurementRequirements')} <ArrowUpRight size={18} aria-hidden="true" /></Link></div>
          </div>
        )}
      </section>
      <CaseInquiry />
    </div>
  )
}

function CaseMeta({ caseStudy }: { caseStudy: CaseCard }) {
  const { country, industry } = caseStudy
  if (!country && !industry) return null
  return <div className={styles.caseMeta}>{country && <span>{country}</span>}{industry && <span>{industry}</span>}</div>
}

function DossierCover({ caseStudy }: { caseStudy: CaseCard }) {
  const t = useTranslations('Content')
  return <div className={styles.dossierCover}><span className={styles.dossierLabel}>{t('lAIFAPPEPROCUREMENTRECORD')}</span><div><span>{caseStudy.country}</span><strong>{caseStudy.industry}</strong></div><div className={styles.dossierBottom}><span>{t('oRDERSCOPE')}<br />{caseStudy.procurement.length} product {caseStudy.procurement.length === 1 ? 'line' : 'lines'}</span><FileText size={32} strokeWidth={1} aria-hidden="true" /></div></div>
}

export function CaseInquiry({ caseSlug }: { caseSlug?: string }) {
  const t = useTranslations('Content')
  return <section className={sharedStyles.inquiry}><div className={sharedStyles.wrap}><div><span className={sharedStyles.eyebrow}>{t('yOURPROCUREMENTBRIEF')}</span><h2>{t('letSStartWith')}<br /><em>{t('whatYouNeed')}</em></h2></div><div className={sharedStyles.inquiryAside}><p>{t('shareYourProductListQuantitiesDestinationAndCustomization')}</p><Link href={caseSlug ? caseInquiryHref(caseSlug) : '/quote'} data-source={caseSlug ? caseInquirySource(caseSlug) : 'procurement-cases'} className={sharedStyles.primaryLink}>{t('discussAPPEOrder')} <ArrowUpRight size={19} aria-hidden="true" /></Link></div></div></section>
}
