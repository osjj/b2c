import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'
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
import styles from './quote-page.module.css'

export const generateMetadata = createPageMetadata('/quote', {
  title: 'Request a PPE Quote | Laifappe',
  description:
    'Tell Laifappe what PPE you need and get a construction PPE quote within 24 hours.',
})

type QuotePageProps = {
  params: LocalePageProps['params']
  searchParams: Promise<{ source?: string | string[]; case?: string | string[]; tool?: string | string[]; draft?: string | string[]; request?: string | string[] }>
}

export default async function QuotePage({ params: routeParams, searchParams }: QuotePageProps) {
  const { locale } = await getLocaleParams(routeParams)
  setRequestLocale(locale)
  const params = await searchParams
  const context = await resolveCaseInquiryContext(params.case, (slug) => getPublishedCase(slug, locale))
  const source = context?.source ?? (params.request === 'bulk-ppe-document-request'
    ? 'bulk-ppe-document-request'
    : quotePageSource(params.source))
  let initialMessage = context?.initialMessage ?? getProcurementInquiryMessage(source)
  if (!context && !params.tool && source === FRP_HELMET_INQUIRY_SOURCE) {
    initialMessage = FRP_HELMET_INQUIRY_MESSAGE
  }
  if (!context && !params.tool && source === DEMOLITION_KIT_SOURCE) {
    initialMessage = await getDemolitionKitMessage()
  }
  if (!context && !params.tool && source === 'bulk-ppe-document-request') {
    initialMessage = 'Please quote model 9009V (white, FFP2 NR) at 500, 2,000 and 10,000 units. Please confirm MOQ, availability, delivery terms and freight to [destination], and provide the complete EU type-examination certificate with annex and the EU declaration of conformity for the offered model.'
  }

  return (
    <div className={styles.page} data-quote-page>
      <div className={styles.container}>
        <header className={styles.heading}>
          <h1>Request a PPE quote</h1>
        </header>

        <div className={styles.layout}>
          <div className={styles.formArea} data-quote-theme="industrial">
            {context && (
              <aside aria-label="Your procurement case reference" className={styles.caseReference}>
                <p>Discuss a similar project</p>
                <Link href={context.caseHref}>
                  <span>{context.title}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <p>Edit the message below to describe your own PPE requirements.</p>
              </aside>
            )}
            {!context && params.tool === 'footwear-size-allocation' ? (
              <FootwearAllocationInquiry key={typeof params.draft === 'string' ? params.draft : 'missing-draft'} draftId={typeof params.draft === 'string' ? params.draft : ''} />
            ) : !context && params.tool === 'glove-marking-decoder' ? (
              <GloveMarkingInquiry key={typeof params.draft === 'string' ? params.draft : 'missing-glove-draft'} draftId={typeof params.draft === 'string' ? params.draft : ''} />
            ) : (
              <QuoteRequestForm key={context?.slug ?? source} source={source} initialMessage={initialMessage} />
            )}
          </div>

          <aside className={styles.details} aria-labelledby="quote-details-title">
            <h2 id="quote-details-title">
              <FileText size={20} aria-hidden="true" />
              Optional details that help us quote faster
            </h2>
            <ul className={styles.checklist}>
              {[
                'Product type or jobsite use: high-vis clothing, respirators, gloves, helmets, footwear, or mixed PPE kits.',
                'Estimated quantity, size range, standards, or delivery country if you already know them.',
                'You can start with a short message. We will ask for missing details during follow-up.',
              ].map((item) => (
                <li key={item}>
                  <CheckCircle2 size={17} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className={styles.actions}>
              <Link href="/downloads/construction-ppe-rfq-template" data-source="quote-page">
                RFQ template
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <a href="mailto:sales@laifappe.com">
                <Mail size={16} aria-hidden="true" />
                Email sales
              </a>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
