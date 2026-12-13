import { getTranslations } from 'next-intl/server'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { Mail, Phone, Clock, MapPin, ArrowRight, FileText } from 'lucide-react'
import { RequestQuoteButton } from '@/components/store/request-quote-button'
import { StorefrontPhoneList } from '@/components/store/storefront-phone-list'
import { salesEmail, storefrontEmails } from '@/lib/storefront-contacts'
import styles from './contact-page.module.css'

export const generateMetadata = createPageMetadata('/contact', async locale => {
  const t = await getTranslations({ locale, namespace: 'Static' })
  return {
    title: t('contactMetaTitle'),
    description: t('contactMetaDescription'),
  }
})

export default async function ContactPage({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)
  const [t, home] = await Promise.all([getTranslations('Static'), getTranslations('Home')])

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.hero}>
          <header className={styles.intro}>
            <p className={styles.kicker}>{t('contact')}</p>
            <h1>{t('talkToOurPpeTeam')}</h1>
            <p className={styles.summary}>{t('emailYourProductRequirementsTargetQuantityAndDeliveryTimelineOur')}</p>
            <div className={styles.actions}>
              <a className={`${styles.action} ${styles.primary}`} href={`mailto:${salesEmail}`}>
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
          <li className={`${styles.method} ${styles.featured}`}>
            <div className={styles.methodTop}>
              <Mail size={22} aria-hidden="true" />
              <span className={styles.preferred}>{t('preferred')}</span>
            </div>
            <h2>{t('email')}</h2>
            <div className={styles.links}>
              {storefrontEmails.map(email => (
                <a key={email} className={styles.value} href={`mailto:${email}`}>{email}</a>
              ))}
            </div>
            <p className={styles.note}>{t('preferredChannelForQuotationsCatalogsOemOdmProjectsAndPurchase')}</p>
          </li>
          <li className={styles.method}>
            <div className={styles.methodTop}>
              <Phone size={22} aria-hidden="true" />
            </div>
            <h2>{home('phoneAndWhatsApp')}</h2>
            <StorefrontPhoneList showWeChat />
            <p className={styles.note}>{t('fastResponseForUrgentRequests')}</p>
          </li>
          <li className={styles.method}>
            <div className={styles.methodTop}>
              <Clock size={22} aria-hidden="true" />
            </div>
            <h2>{t('serviceHours')}</h2>
            <p className={styles.value}>{t('monSat09001800Utc8')}</p>
            <p className={styles.note}>{t('typicalResponseWithin24Hours')}</p>
          </li>
        </ul>
      </div>
    </div>
  )
}
