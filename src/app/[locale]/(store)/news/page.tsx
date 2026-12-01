import { setRequestLocale } from 'next-intl/server'
import { createPageMetadata } from '@/i18n/metadata'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import NewsList from './news-list'

export const generateMetadata = createPageMetadata('/news', {})

export default async function NewsPage({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)
  return <NewsList />
}
