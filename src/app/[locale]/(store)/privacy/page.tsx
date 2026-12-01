import { getTranslations } from 'next-intl/server'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import styles from '../information.module.css'

export const generateMetadata = createPageMetadata('/privacy', async locale => {
  const t = await getTranslations({ locale, namespace: 'Static' })
  return {
    title: t('privacyMetaTitle'),
    description: t('privacyMetaDescription'),
    robots: { index: false, follow: true },
  }
})

export default async function PrivacyPage({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)
  const t = await getTranslations('Static')

  return (
    <div className={styles.page}>
      <div className={styles.reading}>
        <header className={styles.heading}>
          <h1>{t('privacyPolicy')}</h1>
          <p>{t('lastUpdatedFebruary82026')}</p>
        </header>

        <div className={styles.document}>
          <section>
            <h2>{t('informationWeCollect')}</h2>
            <p>{t('weCollectContactInformationOrderDetailsShippingInformationAndCommunications')}</p>
          </section>
          <section>
            <h2>{t('howWeUseInformation')}</h2>
            <p>{t('dataIsUsedForOrderFulfillmentCustomerServiceProductRecommendations')}</p>
          </section>
          <section>
            <h2>{t('dataSharing')}</h2>
            <p>{t('weOnlyShareDataWithServiceProvidersRequiredToDeliver')}</p>
          </section>
          <section>
            <h2>{t('yourRights')}</h2>
            <p>{t('youCanRequestAccessCorrectionOrDeletionOfYourPersonal')}</p>
          </section>
        </div>

        <div className={styles.footer}>
          <Link href="/contact">{t('contactUsForPrivacyRelatedRequests')}</Link>
        </div>
      </div>
    </div>
  )
}
