import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { Link, getPathname, redirect } from '@/i18n/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import type { Metadata } from 'next'
import { auth } from '@/lib/auth'
import { buildPageTitle } from '@/lib/seo-title'
import { User, Package, MapPin, Settings } from 'lucide-react'
import styles from '../../customer-pages.module.css'

const accountLinks = [
  { href: '/account', label: 'profile' as const, icon: User },
  { href: '/account/orders', label: 'orders' as const, icon: Package },
  { href: '/account/addresses', label: 'addresses' as const, icon: MapPin },
  { href: '/account/settings', label: 'settings' as const, icon: Settings },
]

export async function generateMetadata({params}: LocalePageProps): Promise<Metadata> {
  const {locale} = await getLocaleParams(params)
  const t = await getTranslations({locale, namespace: 'Commerce'})
  return {
    title: {default: buildPageTitle(t('accountMetaTitle'), { locale }), template: t('accountMetaTemplate')},
    description: t('accountMetaDescription'),
    robots: {index: false, follow: true},
  }
}

export default async function AccountLayout({ children, params }: LocalePageProps & { children: React.ReactNode }) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)
  const t = await getTranslations('Commerce')

  const session = await auth()

  if (!session?.user) {
    redirect({ href: { pathname: '/login', query: { callbackUrl: getPathname({ href: '/account', locale }) } }, locale })
  }

  return (
    <div className={styles.page}>
      <div className={`container ${styles.accountBody}`}>
        <aside>
          <nav aria-label={t('accountNavigation')} className={styles.accountNav}>
            {accountLinks.map((link) => {
              const Icon = link.icon
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={styles.accountLink}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {t(link.label)}
                </Link>
              )
            })}
          </nav>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  )
}
