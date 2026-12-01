import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import styles from '../information.module.css'

const pageTitle = 'Cookie Policy | Laifappe'
const pageDescription = 'Cookie policy for Laifappe B2B PPE store.'

export const generateMetadata = createPageMetadata('/cookies', {
  title: pageTitle,
  description: pageDescription,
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
  robots: { index: false, follow: true },
})

export default async function CookiesPage({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)

  return (
    <div className={styles.page}>
      <div className={styles.reading}>
        <header className={styles.heading}>
          <h1>Cookie Policy</h1>
          <p>Last updated: February 8, 2026</p>
        </header>

        <div className={styles.document}>
          <section>
            <h2>What Cookies We Use</h2>
            <p>
              We use essential cookies for login and shopping flow, preference cookies for basic settings, and analytics
              cookies to understand site performance.
            </p>
          </section>
          <section>
            <h2>Why We Use Cookies</h2>
            <p>
              Cookies help keep your cart and account session stable, improve page loading, and support customer service and
              operational analysis.
            </p>
          </section>
          <section>
            <h2>Managing Cookies</h2>
            <p>
              You can control or delete cookies in your browser settings. Disabling essential cookies may affect core
              features like checkout and account access.
            </p>
          </section>
        </div>

        <div className={styles.footer}>
          <Link href="/privacy">
            Read our full Privacy Policy
          </Link>
        </div>
      </div>
    </div>
  )
}
