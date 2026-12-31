import { setRequestLocale } from 'next-intl/server'
import { createPageMetadata } from '@/i18n/metadata'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { CommercialPage, getCommercialMetadata } from '@/modules/commercial-pages'

const slug = 'quality-certifications'

export const revalidate = 3600

export const generateMetadata = createPageMetadata(`/${slug}`, locale => getCommercialMetadata(slug, locale))

export default async function Page({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)
  return <CommercialPage slug={slug} locale={locale} />
}
