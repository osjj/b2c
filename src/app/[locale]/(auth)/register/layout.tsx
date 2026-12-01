import { getTranslations } from 'next-intl/server'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'

export const generateMetadata = createPageMetadata('/register', async locale => {
  const t = await getTranslations({ locale, namespace: 'Static' })
  return {
    title: { absolute: t('registerMetaTitle') },
    description: t('registerMetaDescription'),
    openGraph: {
      title: t('registerMetaTitle'),
      description: t('registerMetaDescription'),
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: t('registerMetaTitle'),
      description: t('registerMetaDescription'),
    },
  }
})

export default async function RegisterLayout({ children, params }: LocalePageProps & { children: React.ReactNode }) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)

  return children
}
