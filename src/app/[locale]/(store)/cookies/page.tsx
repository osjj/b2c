import { getTranslations } from 'next-intl/server'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import styles from '../information.module.css'

export const generateMetadata = createPageMetadata('/cookies', async locale => {
  const t = await getTranslations({ locale, namespace: 'Static' })
  return {
    title: t('cookiesMetaTitle'),
    description: t('cookiesMetaDescription'),
    openGraph: {
      title: t('cookiesMetaTitle'),
      description: t('cookiesMetaDescription'),
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: t('cookiesMetaTitle'),
      description: t('cookiesMetaDescription'),
    },
    robots: { index: false, follow: true },
  }
})

export default async function CookiesPage({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)
  const t = await getTranslations('Static')

  return (
    <div className={styles.page}>
      <div className={styles.reading}>
        <header className={styles.heading}>
          <h1>{t('cookiePolicy')}</h1>
          <p>{t('lastUpdatedFebruary82026')}</p>
        </header>

        <div className={styles.document}>
          <section>
            <h2>{t('whatCookiesWeUse')}</h2>
            <p>{t('weUseEssentialCookiesForLoginAndShoppingFlowPreference')}</p>
          </section>
          <section>
            <h2>{t('whyWeUseCookies')}</h2>
            <p>{t('cookiesHelpKeepYourCartAndAccountSessionStableImprove')}</p>
          </section>
          <section>
            <h2>{t('managingCookies')}</h2>
            <p>{t('youCanControlOrDeleteCookiesInYourBrowserSettings')}</p>
          </section>
        </div>

        <div className={styles.footer}>
          <Link href="/privacy">{t('readOurFullPrivacyPolicy')}</Link>
        </div>
      </div>
    </div>
  )
}
