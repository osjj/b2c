import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata } from '@/i18n/metadata'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { ArrowRight, CheckCircle2, FileText, Mail } from 'lucide-react'
import { QuoteRequestForm } from '@/modules/home-new/components'
import { getPublishedCase } from '@/lib/cases/data'
import { quotePageSource, resolveCaseInquiryContext } from '@/lib/cases/inquiry'
import { DEMOLITION_KIT_SOURCE, getDemolitionKitMessage } from '@/lib/demolition-kit'
import { FRP_HELMET_INQUIRY_MESSAGE, FRP_HELMET_INQUIRY_SOURCE } from '@/lib/frp-helmet-procurement'
import { getProcurementInquiryMessage } from '@/lib/procurement-brief'
import { FootwearAllocationInquiry } from '@/components/store/footwear-allocation-inquiry'
import { GloveMarkingInquiry } from '@/components/store/glove-marking-inquiry'
import { PpeLogoPreviewInquiry } from '@/components/store/ppe-logo-preview-inquiry'
import { ToolResultInquiry } from './tool-result-inquiry'
import styles from './quote-page.module.css'

export const generateMetadata = createPageMetadata('/quote', async locale => {
  const t = await getTranslations({ locale, namespace: 'Commerce' })
  const title = t('quoteMetaTitle')
  const description = t('quoteMetaDescription')
  return {
    title, description,
    openGraph: { title, description, type: 'website' },
    twitter: { title, description, card: 'summary_large_image' },
  }
})

type QuotePageProps = {
  params: LocalePageProps['params']
  searchParams: Promise<{ source?: string | string[]; case?: string | string[]; tool?: string | string[]; draft?: string | string[]; request?: string | string[] }>
}

export default async function QuotePage({ params: routeParams, searchParams }: QuotePageProps) {
  const { locale } = await getLocaleParams(routeParams)
  setRequestLocale(locale)
  const t = await getTranslations('Commerce')

  const params = await searchParams
  const context = await resolveCaseInquiryContext(params.case, (slug) => getPublishedCase(slug, locale))
  const source = context?.source ?? (params.request === 'bulk-ppe-document-request'
    ? 'bulk-ppe-document-request'
    : quotePageSource(params.source))
  let initialMessage = context ? t('caseInquiry', {title: context.title}) : getProcurementInquiryMessage(source, locale)
  if (!context && !params.tool && source === FRP_HELMET_INQUIRY_SOURCE) {
    initialMessage = locale === 'fr' ? t('frpInquiry') : FRP_HELMET_INQUIRY_MESSAGE
  }
  if (!context && !params.tool && source === DEMOLITION_KIT_SOURCE) {
    initialMessage = await getDemolitionKitMessage(locale)
  }
  if (!context && !params.tool && source === 'bulk-ppe-document-request') {
    initialMessage = t('respiratorInquiry')
  }

  return (
    <div className={styles.page} data-quote-page>
      <div className={styles.container}>
        <header className={styles.heading}>
          <h1>{t('requestAPpeQuote')}</h1>
        </header>

        <div className={styles.layout}>
          <div className={styles.formArea} data-quote-theme="industrial">
            {context && (
              <aside aria-label={t('yourProcurementCaseReference')} className={styles.caseReference}>
                <p>{t('discussASimilarProject')}</p>
                <Link href={context.caseHref}>
                  <span>{context.title}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <p>{t('editTheMessageBelowToDescribeYourOwn')}</p>
              </aside>
            )}
            {!context && params.tool === 'footwear-size-allocation' ? (
              <FootwearAllocationInquiry key={typeof params.draft === 'string' ? params.draft : 'missing-draft'} draftId={typeof params.draft === 'string' ? params.draft : ''} />
            ) : !context && params.tool === 'glove-marking-decoder' ? (
              <GloveMarkingInquiry key={typeof params.draft === 'string' ? params.draft : 'missing-glove-draft'} draftId={typeof params.draft === 'string' ? params.draft : ''} />
            ) : !context && params.tool === 'ppe-logo-preview' ? (
              <PpeLogoPreviewInquiry key={typeof params.draft === 'string' ? params.draft : 'missing-logo-draft'} draftId={typeof params.draft === 'string' ? params.draft : ''} />
            ) : !context && (params.tool === 'ppe-calculator' || params.tool === 'compliance-checker') ? (
              <ToolResultInquiry tool={params.tool} draftId={typeof params.draft === 'string' ? params.draft : ''} />
            ) : (
              <QuoteRequestForm key={context?.slug ?? source} source={source} initialMessage={initialMessage} />
            )}
          </div>

          <aside className={styles.details} aria-labelledby="quote-details-title">
            <h2 id="quote-details-title">
              <FileText size={20} aria-hidden="true" /> {t('optionalDetailsThatHelpUsQuoteFaster')} </h2>
            <ul className={styles.checklist}>
              {[
                t('productChecklist'),
                t('quantityChecklist'),
                t('detailsChecklist'),
              ].map((item) => (
                <li key={item}>
                  <CheckCircle2 size={17} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className={styles.actions}>
              <Link href="/downloads/construction-ppe-rfq-template" data-source="quote-page"> {t('rfqTemplate')} <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <a href="mailto:sales@laifappe.com">
                <Mail size={16} aria-hidden="true" /> {t('emailSales')} </a>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
