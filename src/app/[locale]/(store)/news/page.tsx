import { getTranslations, setRequestLocale } from 'next-intl/server'
import { createPageMetadata } from '@/i18n/metadata'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import NewsList from './news-list'

export const generateMetadata = createPageMetadata('/news', async locale => {
  if (locale === 'en') return {}
  const t = await getTranslations({ locale, namespace: 'Static' })
  return { title: t('newsInsights') + ' | Laifappe', description: t('stayInformedWithIndustryTrendsAndLatestUpdates') }
})

export default async function NewsPage({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)
  return <NewsList />
}
