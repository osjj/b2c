import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata } from '@/i18n/metadata'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import styles from '../../customer-pages.module.css'

export const generateMetadata = createPageMetadata('/cart', async locale => {
  const t = await getTranslations({ locale, namespace: 'Commerce' })
  const title = t('cartMetaTitle')
  const description = t('cartMetaDescription')
  return {
    title, description,
    openGraph: { title, description, type: 'website' },
    twitter: { title, description, card: 'summary_large_image' },
    robots: { index: false, follow: true },
  }
})

export default async function CartLayout({ children, params }: LocalePageProps & { children: React.ReactNode }) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)

  return <div className={styles.page}>{children}</div>
}
