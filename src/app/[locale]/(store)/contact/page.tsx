import { getTranslations } from 'next-intl/server'
import type { CopyTranslator } from '@/i18n/messages'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { Mail, MessageCircle, Clock, MapPin, ArrowRight, FileText } from 'lucide-react'
import { RequestQuoteButton } from '@/components/store/request-quote-button'
import styles from './contact-page.module.css'

export const generateMetadata = createPageMetadata('/contact', async locale => {
  const t = await getTranslations({ locale, namespace: 'Static' })
  return {
    title: t('contactMetaTitle'),
    description: t('contactMetaDescription'),
  }
})

const getContacts = (t: CopyTranslator<'Static'>) => ([
  {
    title: t('emailSales'),
    value: 'sales@laifappe.com',
    href: 'mailto:sales@laifappe.com',
    icon: Mail,
    note: t('preferredChannelForQuotationsCatalogsOemOdmProjectsAndPurchase'),
    featured: true,
  },
  {
    title: t('whatsappWechat'),
    value: '+86 180 2930 9938',
    href: 'https://wa.me/8618029309938',
    icon: MessageCircle,
    note: t('fastResponseForUrgentRequests'),
  },
  {
    title: t('serviceHours'),
    value: t('monSat09001800Utc8'),
    href: '',
    icon: Clock,
    note: t('typicalResponseWithin24Hours'),
  },
])

export default async function ContactPage({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)
  const t = await getTranslations('Static')

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.hero}>
          <header className={styles.intro}>
            <p className={styles.kicker}>{t('contact')}</p>
            <h1>{t('talkToOurPpeTeam')}</h1>
            <p className={styles.summary}>{t('emailYourProductRequirementsTargetQuantityAndDeliveryTimelineOur')}</p>
            <div className={styles.actions}>
              <a className={`${styles.action} ${styles.primary}`} href="mailto:sales@laifappe.com">
                <Mail size={18} aria-hidden="true" />{t('emailSales')}</a>
              <RequestQuoteButton className={styles.action} variant="outline">
                <FileText size={18} aria-hidden="true" />{t('requestQuote')}</RequestQuoteButton>
              <Link className={styles.action} href="/products">{t('browseProducts')}<ArrowRight size={18} aria-hidden="true" />
              </Link>
            </div>
          </header>
          <aside className={styles.office} aria-labelledby="contact-office-title">
            <MapPin size={24} aria-hidden="true" />
            <h2 id="contact-office-title">{t('officeFactory')}</h2>
            <p className={styles.officeLocation}>{t('foshanGuangdongChina')}</p>
            <p>{t('oemOdmProjectsAndBulkProcurementAreSupported')}</p>
          </aside>
        </div>

        <ul className={styles.contacts}>
          {getContacts(t).map((item) => {
            const Icon = item.icon
            const content = (
              <>
                <div className={styles.methodTop}>
                  <Icon size={22} aria-hidden="true" />
                  {item.featured && <span className={styles.preferred}>{t('preferred')}</span>}
                </div>
                <h2>{item.title}</h2>
                <p className={styles.value}>{item.value}</p>
                <p className={styles.note}>{item.note}</p>
              </>
            )

            return (
              <li key={item.title} className={item.featured ? styles.featured : undefined}>
                {item.href ? (
                  <a
                    className={styles.method}
                    href={item.href}
                    target={item.href.startsWith('http') ? '_blank' : undefined}
                    rel={item.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  >
                    {content}
                  </a>
                ) : (
                  <div className={styles.method}>{content}</div>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
