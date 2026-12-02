import { getTranslations } from 'next-intl/server'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { setRequestLocale } from 'next-intl/server'
import type { Metadata } from 'next'
import Image from 'next/image'
import { Link } from '@/i18n/navigation'
import { buildPageTitle } from '@/lib/seo-title'
import styles from '../customer-pages.module.css'

export async function generateMetadata({ params }: LocalePageProps): Promise<Metadata> {
  const { locale } = await getLocaleParams(params)
  const t = await getTranslations({ locale, namespace: 'Static' })
  return {
    title: { default: buildPageTitle(t('accountAccess'), { locale }), template: '%s | Laifappe' },
    description: t('accountAccessDescription'),
    robots: { index: false, follow: true },
  }
}

export default async function AuthLayout({ children, params }: LocalePageProps & { children: React.ReactNode }) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)
  const t = await getTranslations('Static')


  return (
    <main className={`${styles.page} ${styles.auth}`}>
      <div className={styles.authInner}>
        <Link href="/" className={styles.brand} aria-label={t('laifappeHomepage')}>
          <Image src="/favicon.ico" alt="" width={38} height={38} />
          LAIFAPPE
        </Link>
        {children}
      </div>
    </main>
  )
}
