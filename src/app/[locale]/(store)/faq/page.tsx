import { getTranslations } from 'next-intl/server'
import type { CopyTranslator } from '@/i18n/messages'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import styles from '../information.module.css'

export const generateMetadata = createPageMetadata('/faq', async locale => {
  const t = await getTranslations({ locale, namespace: 'Static' })
  return {
    title: t('faqMetaTitle'),
    description: t('faqMetaDescription'),
  }
})

const getFaqs = (t: CopyTranslator<'Static'>) => ([
  {
    question: t('howDoIRequestAQuotation'),
    answer:
      t('youCanAddProductsToTheQuoteListAndSubmit'),
  },
  {
    question: t('whatIsTheMinimumOrderQuantity'),
    answer:
      t('moqDependsOnProductTypeAndCustomizationLevelStandardProducts'),
  },
  {
    question: t('doYouSupportInternationalShipping'),
    answer:
      t('yesWeSupportInternationalShipmentsAndProvideShippingOptionsBased'),
  },
  {
    question: t('howLongDoesProductionAndDeliveryTake'),
    answer:
      t('leadTimeVariesByProductAndOrderSizeInStock'),
  },
  {
    question: t('canICustomizeLogoAndPackaging'),
    answer:
      t('yesWeProvideOemOdmServicesIncludingLogoPrintingPackaging'),
  },
  {
    question: t('howCanITrackMyOrder'),
    answer:
      t('useTheOrderLookupPageOrSignInToYour'),
  },
])

export default async function FAQPage({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)
  const t = await getTranslations('Static')

  return (
    <div className={styles.page}>
      <div className={styles.reading}>
        <header className={styles.heading}>
          <h1>{t('frequentlyAskedQuestions')}</h1>
          <p>{t('commonQuestionsFromWholesaleAndProjectProcurementCustomers')}</p>
        </header>

        <div className={styles.questions}>
          {getFaqs(t).map((item) => (
            <details key={item.question}>
              <summary>
                {item.question}
                <span className={styles.questionMark} aria-hidden="true" />
              </summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>

        <div className={styles.footer}>
          <p>{t('stillNeedHelp')}{' '}
            <Link href="/contact">{t('contactOurTeam')}</Link>.
          </p>
        </div>
      </div>
    </div>
  )
}
