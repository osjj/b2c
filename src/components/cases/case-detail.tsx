import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import Image from 'next/image'
import { StorefrontLink as Link } from '@/i18n/StorefrontLink'
import { ArrowUpRight, ChevronDown, FileText, MapPin } from 'lucide-react'
import type { CaseView } from '@/lib/cases/types'
import { caseImagesAt, caseSectionPlacement, caseUnplacedImages } from '@/lib/cases/layout'
import { isCasePrivateImage } from '@/lib/cases/private-image-path'
import { caseInquiryHref, caseInquirySource } from '@/lib/cases/inquiry'
import { caseNumber, formatCaseDate } from './case-format'
import { caseTextSegments } from './case-text'
import { CaseInquiry } from './case-listing'
import { CaseContents } from './case-contents'
import styles from './cases.module.css'

export function CaseDetail({ caseStudy, preview = false }: { caseStudy: CaseView; preview?: boolean }) {
  const locale = useLocale()
  const t = useTranslations('Content')
  const c = caseStudy
  const openingIndex = c.coverImage ? c.gallery.findIndex((image) => image.url === c.coverImage) : -1
  const openingImage = c.gallery[openingIndex]
  const titleSeparator = c.title.indexOf(': ')
  const imagesAt = (placement: string) => caseImagesAt(c, placement).filter(({ index }) => index !== openingIndex)
  const remainingImages = caseUnplacedImages(c).filter(({ index }) => index !== openingIndex)
  const narrative = c.sections.map((section, index) => ({ section, placement: caseSectionPlacement(section, index) }))
  const hasFacts = Boolean(c.country || c.industry || c.cooperationDate || c.procurement.length)
  const hasOrderOverview = Boolean(c.buyerProfile.trim() || c.procurement.length || c.customization.trim())
  const chapters = [
    ...(hasOrderOverview ? [{ placement: 'order-overview', title: t('orderOverview') }] : []),
    ...narrative.map(({ section, placement }) => ({ placement, title: section.title })),
    ...(c.timeline.length ? [{ placement: 'project-timeline', title: t('projectMilestones') }] : []),
    ...(remainingImages.length ? [{ placement: 'additional-records', title: t('additionalRecords') }] : []),
  ]
  const chapterNumber = (placement: string) => caseNumber(chapters.findIndex((chapter) => chapter.placement === placement))
  const narrativeChapter = ({ section, placement }: (typeof narrative)[number]) => (
    <Chapter key={placement} placement={placement} number={chapterNumber(placement)} label={t('cASENOTES')} title={section.title}>
      <PlainText value={section.body} />
      <InlineRecords entries={imagesAt(placement)} />
    </Chapter>
  )

  return (
    <div className={`${styles.theme} ${styles.page} ${styles.detailPage}`} data-case-page data-case-preview={preview}>
      {preview && (
        <div className={styles.previewBanner}>
          <FileText size={16} aria-hidden="true" />
          <span>{t('internalPreviewThisViewDoesNotPublishThe')}</span>
        </div>
      )}
      <header className={styles.detailHero}>
        <div className={styles.wrap}>
          <nav aria-label={t('breadcrumb')} className={styles.breadcrumb}>
            <Link href="/">{t('home')}</Link><span aria-hidden="true">/</span>
            <Link href="/cases">{t('procurementCasesMore')}</Link><span aria-hidden="true">/</span>
            <span aria-current="page">{c.country || t('caseFile')}</span>
          </nav>
          <div className={c.coverImage ? styles.detailHeading : `${styles.detailHeading} ${styles.detailHeadingText}`}>
            <div className={styles.detailLead}>
              <div className={`${styles.eyebrow} ${styles.caseKicker}`}>{t('cASEFILE')} {c.industry || t('pROJECTRECORD')}</div>
              <h1>
                {titleSeparator > 0 ? <>{c.title.slice(0, titleSeparator + 1)} <span className={styles.detailSubtitle}>{c.title.slice(titleSeparator + 2)}</span></> : c.title}
              </h1>
              <div className={styles.detailSynopsis}>
                <p className={styles.detailSummary}>{c.summary}</p>
                <div className={styles.detailActions}>
                  <Link href={caseInquiryHref(c.slug)} data-source={caseInquirySource(c.slug)} className={styles.caseQuoteLink}>{t('discussASimilarPPEOrder')} <ArrowUpRight size={17} aria-hidden="true" /></Link>
                  {chapters.length > 0 && <a href={`#${chapters[0].placement}`} className={styles.storyStart}>{c.procurement.length ? t('viewProductsQuantities') : t('exploreTheCase')} <ArrowUpRight size={17} aria-hidden="true" /></a>}
                </div>
              </div>
            </div>
            {c.coverImage && (
              <figure data-case-placement="opening-record" data-case-image-index={openingIndex >= 0 ? openingIndex : undefined} className={styles.openingRecord}>
                <div className={styles.openingImage}>
                  <Image src={c.coverImage} alt={openingImage?.alt || c.coverAlt} fill priority unoptimized={isCasePrivateImage(c.coverImage)} sizes="(max-width: 700px) calc(100vw - 36px), (max-width: 1440px) 48vw, 660px" className={styles.detailImage} />
                </div>
                <figcaption className={styles.openingCaption}>
                  <div>
                    {openingIndex >= 0 && <span className={styles.recordCaptionMark} aria-hidden="true">{caseNumber(openingIndex)}</span>}
                    <span>{openingImage?.caption || t('projectPhotograph')}</span>
                  </div>
                  <OriginalImageLink url={c.coverImage} alt={openingImage?.alt || c.coverAlt} />
                </figcaption>
              </figure>
            )}
          </div>
          {hasFacts && (
            <div className={styles.factsPanel} aria-label={t('projectAtAGlance')}>
              <dl className={styles.projectFacts}>
                {c.country && <div><dt>{t('destination')}</dt><dd><MapPin size={14} aria-hidden="true" />{c.country}</dd></div>}
                {c.industry && <div><dt>{t('industry')}</dt><dd>{c.industry}</dd></div>}
                {c.cooperationDate && <div><dt>{t('cooperationDate')}</dt><dd><time dateTime={c.cooperationDate}>{formatCaseDate(c.cooperationDate, locale)}</time></dd></div>}
                {c.procurement.length > 0 && <div><dt>{t('procurementScope')}</dt><dd>{c.procurement.length} product {c.procurement.length === 1 ? 'line' : 'lines'}</dd></div>}
              </dl>
            </div>
          )}
          <div className={styles.storyDivider}><span>{t('tHEPROCUREMENTRECORD')}</span><span>{c.country || t('cASEFILEMore')}</span></div>
        </div>
      </header>
      <div className={`${styles.wrap} ${styles.detailLayout}`}>
        <CaseContents chapters={chapters} />
        <article className={styles.article} aria-label={t('procurementCaseDetails')}>
          {hasOrderOverview && (
            <Chapter placement="order-overview" number={chapterNumber('order-overview')} label={t('oRDERDETAILS')} title={t('orderOverview')}>
              {c.procurement.length > 0 && (
                <div id="procurement-scope" data-case-placement="procurement-scope" className={styles.orderBlock}>
                  <div className={styles.tableWrap}>
                    <table className={styles.procurementTable}>
                      <caption className={styles.srOnly}>{t('productsAndQuantitiesForThisProcurementCase')}</caption>
                      <thead><tr><th scope="col">{t('product')}</th><th scope="col">{t('quantity')}</th><th scope="col">{t('unit')}</th></tr></thead>
                      <tbody>{c.procurement.map((item, index) => <tr key={`${item.name}-${index}`}><th scope="row"><span className={styles.rowIndex}>{caseNumber(index)}</span><span>{item.href ? <Link href={item.href} prefetch={false} className={styles.procurementLink}>{item.name}<ArrowUpRight size={13} aria-hidden="true" /></Link> : item.name}{item.note && <small>{item.note}</small>}</span></th><td>{item.quantity.toLocaleString(locale === 'en' ? 'en-GB' : locale)}</td><td>{item.unit}</td></tr>)}</tbody>
                    </table>
                  </div>
                  <div className={styles.orderActions}>
                    <p className={styles.tableNote}>{t('quantitiesAndUnitsAreSpecificToThisProcurement')}</p>
                    <Link href={caseInquiryHref(c.slug)} data-source={caseInquirySource(c.slug)} className={styles.textLink}>{t('discussYourProductList')} <ArrowUpRight size={16} aria-hidden="true" /></Link>
                  </div>
                  <InlineRecords entries={imagesAt('procurement-scope')} />
                </div>
              )}
              {c.buyerProfile.trim() && (
                <div id="buyer-context" data-case-placement="buyer-context" className={styles.orderBlock}>
                  <h3 className={styles.orderSubheading}>{t('theProcurementBrief')}</h3>
                  <PlainText value={c.buyerProfile} />
                  <InlineRecords entries={imagesAt('buyer-context')} />
                </div>
              )}
              {c.customization.trim() && (
                <div id="customization" data-case-placement="customization" className={styles.orderBlock}>
                  <h3 className={styles.orderSubheading}>{t('customizationRequirements')}</h3>
                  <div className={styles.customizationNote}><PlainText value={c.customization} /></div>
                  <InlineRecords entries={imagesAt('customization')} />
                </div>
              )}
            </Chapter>
          )}
          {narrative.map(narrativeChapter)}
          {c.timeline.length > 0 && (
            <Chapter placement="project-timeline" number={chapterNumber('project-timeline')} label={t('dOCUMENTEDMILESTONES')} title={t('projectMilestones')}>
              <ol className={styles.timeline}>{c.timeline.map((item, index) => <li key={`milestone-${index}`}><div className={styles.timelineDate}>{item.date ? <time dateTime={item.date}>{formatCaseDate(item.date, locale)}</time> : <span>{t('step')} {caseNumber(index)}</span>}</div><div className={styles.timelineContent}><h3>{item.label}</h3>{item.description && <PlainText value={item.description} />}</div></li>)}</ol>
              <InlineRecords entries={imagesAt('project-timeline')} />
            </Chapter>
          )}
          {remainingImages.length > 0 && (
            <Chapter placement="additional-records" number={chapterNumber('additional-records')} label={t('sUPPORTINGMATERIAL')} title={t('additionalRecords')}>
              <InlineRecords entries={remainingImages} />
            </Chapter>
          )}
          {c.relatedLinks.length > 0 && (
            <section className={styles.articleSection} aria-labelledby="related-case-links">
              <div className={styles.resourceHeading}><span className={styles.eyebrow}>{t('cONTINUEEXPLORING')}</span><h2 id="related-case-links">{t('relatedProductsResources')}</h2></div>
              <ul className={styles.relatedLinks}>{c.relatedLinks.map((item, index) => <li key={`${item.href}-${index}`}><Link href={item.href} prefetch={false}>{item.label}<ArrowUpRight size={18} aria-hidden="true" /></Link></li>)}</ul>
            </section>
          )}
          <div className={styles.articleEnd}><span>{t('eNDOFCASEFILE')}</span><Link href="/cases">{t('backToTheArchive')} <ArrowUpRight size={17} aria-hidden="true" /></Link></div>
        </article>
      </div>
      <CaseInquiry caseSlug={c.slug} />
    </div>
  )
}

function Chapter({ placement, number, label, title, children }: { placement: string; number: string; label: string; title: string; children: ReactNode }) {
  return (
    <section id={placement} data-case-placement={placement} className={styles.articleSection}>
      <div className={styles.articleHeading}>
        <span className={styles.chapterNumber} aria-hidden="true">{number}</span>
        <div><span className={styles.eyebrow}>{label}</span><h2>{title}</h2></div>
      </div>
      {children}
    </section>
  )
}

function InlineRecords({ entries }: { entries: ReturnType<typeof caseImagesAt> }) {
  const t = useTranslations('Content')
  if (!entries.length) return null
  const photos = entries.filter(({ image }) => image.kind !== 'document')
  const documents = entries.filter(({ image }) => image.kind === 'document')
  return (
    <div className={styles.recordGroups} data-inline-records>
      {photos.length > 0 && (
        <div className={styles.inlineRecords} data-record-count={photos.length}>
          {photos.map((entry) => <RecordFigure key={`image-${entry.index}`} entry={entry} sizes={photos.length === 1 ? '(max-width: 700px) calc(100vw - 36px), (max-width: 1000px) 67vw, 640px' : '(max-width: 420px) calc(100vw - 36px), (max-width: 700px) calc((100vw - 52px) / 2), (max-width: 1000px) 34vw, 465px'} />)}
        </div>
      )}
      {documents.length > 0 && (
        <details className={styles.documentRecords} data-supporting-documents>
          <summary><span><FileText size={17} aria-hidden="true" /> {t('supportingDocuments')} <span className={styles.documentCount}>{documents.length}</span></span><ChevronDown size={17} aria-hidden="true" /></summary>
          <div className={styles.documentGrid}>
            {documents.map((entry) => <RecordFigure key={`image-${entry.index}`} entry={entry} sizes="(max-width: 700px) calc(100vw - 76px), (max-width: 1000px) calc((100vw - 327px) / 2), 290px" />)}
          </div>
        </details>
      )}
    </div>
  )
}

function RecordFigure({ entry: { image, index }, sizes }: { entry: ReturnType<typeof caseImagesAt>[number]; sizes: string }) {
  const t = useTranslations('Content')
  return (
    <figure data-case-image-index={index} className={`${styles.inlineRecord} ${image.kind === 'document' ? styles.documentRecord : ''}`}>
      <div className={styles.recordTopline}>
        <span>{image.kind === 'document' ? t('dOCUMENT') : t('rECORD')} / {caseNumber(index)}</span>
        <OriginalImageLink url={image.url} alt={image.alt} />
      </div>
      <div className={styles.inlineRecordImage}>
        <Image src={image.url} alt={image.alt} fill unoptimized={isCasePrivateImage(image.url)} sizes={sizes} className={styles.detailImage} />
      </div>
      {image.caption && <figcaption><span className={styles.recordCaptionMark} aria-hidden="true">{caseNumber(index)}</span><span>{image.caption}</span></figcaption>}
    </figure>
  )
}

function OriginalImageLink({ url, alt }: { url: string; alt: string }) {
  const t = useTranslations('Content')
  return <a href={url} target="_blank" rel="noopener noreferrer" className={styles.originalLink}>{t('viewFullImage')} <ArrowUpRight size={14} aria-hidden="true" /><span className={styles.srOnly}>: {alt} {t('opensInANewTab')}</span></a>
}

function PlainText({ value }: { value: string }) {
  const t = useTranslations('Content')
  return (
    <div className={styles.prose}>
      {value.split(/\n\s*\n/).filter(Boolean).map((paragraph, index) => (
        <p key={index}>
          {caseTextSegments(paragraph).map((segment, segmentIndex) => segment.href ? (
            <a key={segmentIndex} href={segment.href} target="_blank" rel="noopener noreferrer">
              {segment.text}<span className={styles.srOnly}> {t('opensInANewTab')}</span>
            </a>
          ) : segment.text)}
        </p>
      ))}
    </div>
  )
}
