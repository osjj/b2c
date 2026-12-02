import { getTranslations } from 'next-intl/server'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'
import { AboutNewPage } from "@/modules/about-new"
import { buildPageTitle } from "@/lib/seo-title"

// Refresh the shared company identity along with this otherwise static page.
export const revalidate = 3600

export const generateMetadata = createPageMetadata('/about', async locale => {
  const t = await getTranslations({ locale, namespace: 'Static' })
  return {
    title: {
      absolute: buildPageTitle(t('aboutMetaTitle'), { locale }),
    },
    description:
      t('aboutMetaDescription'),
  }
})

export default async function AboutPage({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)

  return <AboutNewPage />
}
