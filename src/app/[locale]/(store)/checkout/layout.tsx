import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { createPageMetadata } from '@/i18n/metadata'
import styles from '../../customer-pages.module.css'

export const generateMetadata = createPageMetadata('/checkout', async locale => {
  const t = await getTranslations({ locale, namespace: 'Commerce' })
  const title = t('checkoutMetaTitle')
  const description = t('checkoutMetaDescription')
  return {
    title, description,
    openGraph: { title, description, type: 'website' },
    twitter: { title, description, card: 'summary_large_image' },
    robots: { index: false, follow: true },
  }
})

export default async function CheckoutLayout({ children, params }: LocalePageProps & { children: React.ReactNode }) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)

  return (
    <div className={styles.page}>
      {children}
    </div>
  )
}
