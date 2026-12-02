import { getTranslations } from 'next-intl/server'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import styles from '../information.module.css'

export const generateMetadata = createPageMetadata('/terms', async locale => {
  const t = await getTranslations({ locale, namespace: 'Static' })
  return {
    title: t('termsMetaTitle'),
    description: t('termsMetaDescription'),
    robots: { index: false, follow: true },
  }
})

export default async function TermsPage({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)
  const t = await getTranslations('Static')

  return (
    <div className={styles.page}>
      <div className={styles.reading}>
        <header className={styles.heading}>
          <h1>{t('termsOfService')}</h1>
          <p>{t('lastUpdatedFebruary82026')}</p>
        </header>

        <div className={styles.document}>
          <section>
            <h2>{t('ordersAndPayment')}</h2>
            <p>{t('ordersAreSubjectToStockAvailabilityAndConfirmationPricingShipping')}</p>
          </section>
          <section>
            <h2>{t('productInformation')}</h2>
            <p>{t('weMakeReasonableEffortsToEnsureProductInformationIsAccurate')}</p>
          </section>
          <section>
            <h2>{t('returnsAndSupport')}</h2>
            <p>{t('forReturnRequestsOrOrderIssuesContactSupportWithOrder')}</p>
          </section>
          <section>
            <h2>{t('liability')}</h2>
            <p>{t('ourLiabilityIsLimitedToTheAmountPaidForThe')}</p>
          </section>
        </div>

        <div className={styles.footer}>
          <Link href="/contact">{t('contactUsForContractAndLegalQuestions')}</Link>
        </div>
      </div>
    </div>
  )
}
