import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import type { Metadata } from 'next'
import { getPageAlternates, localizedOpenGraph } from '@/i18n/metadata'
import { auth } from '@/lib/auth'
import styles from '../../customer-pages.module.css'

export async function generateMetadata({params}: LocalePageProps): Promise<Metadata> {
  const {locale} = await getLocaleParams(params)
  const t = await getTranslations({locale, namespace: 'Commerce'})
  const alternates = getPageAlternates('/account', locale)
  return { alternates, openGraph: { ...localizedOpenGraph(locale, alternates.languages), url: alternates.canonical }, title: t('profile') }
}

export default async function AccountPage({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)
  const t = await getTranslations('Commerce')

  const session = await auth()

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">{t('myProfile')}</h1>

      <div className={`p-6 ${styles.panel}`}>
        <div className="space-y-4">
          <div>
            <p className="text-sm text-muted-foreground">{t('name')}</p>
            <p className="font-medium">{session?.user?.name || t('notSet')}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{t('email')}</p>
            <p className="font-medium">{session?.user?.email}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
