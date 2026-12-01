import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'
import styles from '../../customer-pages.module.css'

const pageTitle = 'Shopping Cart | Laifappe'
const pageDescription = 'Review the products in your cart before requesting a quote or checkout.'

export const generateMetadata = createPageMetadata('/cart', {
  title: pageTitle,
  description: pageDescription,
  robots: {
    index: false,
    follow: true,
  },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: pageTitle,
    description: pageDescription,
  },
})

export default async function CartLayout({ children, params }: LocalePageProps & { children: React.ReactNode }) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)

  return <div className={styles.page}>{children}</div>
}
