import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'
import { buildPageTitle } from '@/lib/seo-title'
import styles from '../../customer-pages.module.css'

const ordersTitle = buildPageTitle('Order Lookup & History')
const ordersDescription =
  'Look up an order number, review recent purchases, and access post-checkout order details on Laifappe.'

export const generateMetadata = createPageMetadata('/orders', {
  title: {
    absolute: ordersTitle,
  },
  description: ordersDescription,
  openGraph: {
    title: ordersTitle,
    description: ordersDescription,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: ordersTitle,
    description: ordersDescription,
  },
  robots: { index: false, follow: true },
})

export default async function OrdersLayout({ children, params }: LocalePageProps & { children: React.ReactNode }) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)

  return <div className={styles.page}>{children}</div>
}
