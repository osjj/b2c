import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { setRequestLocale } from 'next-intl/server'
import type { Metadata } from 'next'
import styles from '../../customer-pages.module.css'

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: true,
  },
}

export default async function CheckoutLayout({ children, params }: LocalePageProps & { children: React.ReactNode }) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)

  return (
    <div className={styles.page}>
      {children}
    </div>
  )
}
