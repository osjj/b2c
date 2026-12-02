import { getTranslations } from 'next-intl/server'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'

export const generateMetadata = createPageMetadata('/login', async locale => {
  const t = await getTranslations({ locale, namespace: 'Static' })
  return {
    title: { absolute: t('loginMetaTitle') },
    description: t('loginMetaDescription'),
    openGraph: {
      title: t('loginMetaTitle'),
      description: t('loginMetaDescription'),
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: t('loginMetaTitle'),
      description: t('loginMetaDescription'),
    },
  }
})

export default async function LoginLayout({ children, params }: LocalePageProps & { children: React.ReactNode }) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)

  return children
}
